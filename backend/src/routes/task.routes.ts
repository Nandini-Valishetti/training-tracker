import { Router } from 'express'
import { Priority, Role, TaskStatus } from '@prisma/client'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { requireRole } from '../middleware/rbac.middleware.js'
import { createAuditLog } from '../utils/audit.js'
import {
  isMailConfigured,
  sendTaskAssignedEmail,
  sendTaskCompletedEmail
} from '../utils/mailer.js'

const router = Router()

const developerTransitions: Record<TaskStatus, TaskStatus[]> = {
  ASSIGNED: ['IN_PROGRESS', 'COMPLETED'],
  IN_PROGRESS: ['SUBMITTED', 'COMPLETED'],
  SUBMITTED: ['COMPLETED'],
  REVIEWED: [],
  NEEDS_REVISION: ['IN_PROGRESS', 'COMPLETED'],
  COMPLETED: []
}

const managerStatuses = new Set<TaskStatus>([
  'ASSIGNED',
  'IN_PROGRESS',
  'SUBMITTED',
  'REVIEWED',
  'NEEDS_REVISION',
  'COMPLETED'
])

const normalizeOptionalUrl = (value: unknown) => {
  if (value === undefined || value === null || value === '') {
    return null
  }

  if (typeof value !== 'string') {
    throw new Error('Attachment URL must be a string')
  }

  const trimmedValue = value.trim()

  if (!trimmedValue) {
    return null
  }

  const parsedUrl = new URL(trimmedValue)

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('Attachment URL must start with http:// or https://')
  }

  return parsedUrl.toString()
}

const sendTaskEmailSafely = async (sendEmail: () => Promise<void>, context: string) => {
  if (!isMailConfigured()) {
    const message = `${context}: mail is not configured, skipping email notification`
    console.warn(message)
    return {
      sent: false,
      error: 'Mail configuration is missing. Check SMTP_USER, SMTP_PASS, and SMTP_FROM.'
    }
  }

  try {
    await sendEmail()
    return { sent: true }
  } catch (error) {
    console.error(`${context}: email notification failed`, error)
    return {
      sent: false,
      error: error instanceof Error ? error.message : 'Email notification failed'
    }
  }
}

router.post('/assign', authenticate, requireRole('HR', 'TEAM_LEAD'), async (req, res) => {
  try {
    const { title, description, assignedToId, priority, dueDate, attachmentUrl } = req.body

    if (!title || !description || !assignedToId || !priority) {
      return res.status(400).json({ message: 'Title, description, assignee, and priority are required' })
    }

    if (!Object.values(Priority).includes(priority as Priority)) {
      return res.status(400).json({ message: 'Invalid priority' })
    }

    const assignee = await prisma.user.findUnique({
      where: { id: assignedToId },
      select: { id: true, name: true, email: true, role: true, removedAt: true }
    })

    if (!assignee) {
      return res.status(404).json({ message: 'Assigned user not found' })
    }

    if (assignee.removedAt) {
      return res.status(400).json({ message: 'Removed profiles cannot receive tasks' })
    }

    const canReceiveTasks =
      assignee.role === Role.JUNIOR_DEV ||
      assignee.role === Role.SENIOR_DEV ||
      assignee.role === Role.TEAM_LEAD

    if (!canReceiveTasks) {
      return res.status(400).json({ message: 'Tasks can only be assigned to developers or team leads' })
    }

    let normalizedAttachmentUrl: string | null

    try {
      normalizedAttachmentUrl = normalizeOptionalUrl(attachmentUrl)
    } catch (error) {
      return res.status(400).json({
        message: error instanceof Error ? error.message : 'Invalid attachment URL'
      })
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        assignedToId,
        assignedById: req.user!.id,
        priority,
        attachmentUrl: normalizedAttachmentUrl,
        dueDate: dueDate ? new Date(dueDate) : null
      }
    })

    await prisma.notification.create({
      data: {
        userId: assignedToId,
        message: `A new task was assigned: ${title}`
      }
    })

    const assigner = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { name: true }
    })

    const emailNotification = await sendTaskEmailSafely(
      () =>
        sendTaskAssignedEmail({
          email: assignee.email,
          name: assignee.name,
          assignedByName: assigner?.name ?? 'Your manager',
          title,
          description,
          priority,
          dueDate: task.dueDate,
          attachmentUrl: task.attachmentUrl
        }),
      `Task assignment ${task.id}`
    )

    await createAuditLog({
      action: 'TASK_ASSIGNED',
      entityType: 'Task',
      entityId: task.id,
      actorId: req.user!.id,
      newValue: JSON.stringify(task)
    })
    return res.status(201).json({
      ...task,
      emailNotification: {
        ...emailNotification,
        recipients: [assignee.email]
      }
    })
  } catch {
    return res.status(500).json({ message: 'Task assignment failed' })
  }
})

router.get('/:developerId', authenticate, async (req, res) => {
  try {
    const developerId = req.params.developerId as string
    const loggedInUser = req.user!

    const canView =
      loggedInUser.id === developerId ||
      loggedInUser.role === 'HR' ||
      loggedInUser.role === 'TEAM_LEAD'

    if (!canView) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    const tasks = await prisma.task.findMany({
      where: { assignedToId: developerId },
      include: {
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return res.json(tasks)
  } catch {
    return res.status(500).json({ message: 'Could not fetch tasks' })
  }
})

router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const taskId = req.params.id as string
    const { status } = req.body as { status: TaskStatus }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      }
    })
    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    const isOwner = task.assignedToId === req.user!.id
    const isManager = req.user!.role === 'HR' || req.user!.role === 'TEAM_LEAD'

    if (!isOwner && !isManager) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    if (!status) {
      return res.status(400).json({ message: 'Status is required' })
    }

    if (!Object.values(TaskStatus).includes(status)) {
      return res.status(400).json({ message: 'Invalid task status' })
    }

    if (isOwner && !isManager && !developerTransitions[task.status].includes(status)) {
      return res.status(400).json({
        message: 'Developers can only move their own tasks through the allowed workflow'
      })
    }

    if (isManager && !managerStatuses.has(status)) {
      return res.status(400).json({ message: 'Invalid task status' })
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status }
    })
    let emailNotification: { sent: boolean; error?: string } = { sent: false }
    let emailRecipients: string[] = []

    if (
      (status === 'NEEDS_REVISION' || status === 'COMPLETED') &&
      task.status !== status
    ) {
      await prisma.notification.create({
        data: {
          userId: task.assignedToId,
          message: `Task ${task.title} changed to ${status}`
        }
      })
    }

    if (status === 'COMPLETED' && task.status !== 'COMPLETED') {
      const teamLeads = await prisma.user.findMany({
        where: {
          role: Role.TEAM_LEAD,
          removedAt: null
        },
        select: { id: true, name: true, email: true }
      })

      const managerNotificationRecipients = Array.from(
        new Set([
          ...teamLeads.map((lead) => lead.id),
          task.assignedById
        ])
      ).filter((userId) => userId !== task.assignedToId)

      if (managerNotificationRecipients.length > 0) {
        await prisma.notification.createMany({
          data: managerNotificationRecipients.map((userId) => ({
            userId,
            message: `${task.title} was completed by the assigned developer`
          }))
        })
      }

      const hrUsers = await prisma.user.findMany({
        where: {
          role: Role.HR,
          removedAt: null
        },
        select: { id: true, name: true, email: true }
      })

      const completionEmailRecipients = Array.from(
        new Map(
          [
            task.assignedBy,
            ...teamLeads,
            ...hrUsers
          ]
            .filter((user) => user.id !== task.assignedToId)
            .map((user) => [user.email, { email: user.email, name: user.name }])
        ).values()
      )

      emailNotification = await sendTaskEmailSafely(
        () =>
          sendTaskCompletedEmail({
            recipients: completionEmailRecipients,
            completedByName: task.assignedTo.name,
            completedByRole: task.assignedTo.role,
            title: task.title,
            priority: task.priority,
            dueDate: task.dueDate
          }),
        `Task completion ${task.id}`
      )

      emailRecipients = completionEmailRecipients.map((recipient) => recipient.email)
    }

    await createAuditLog({
      action: 'TASK_STATUS_UPDATED',
      entityType: 'Task',
      entityId: taskId,
      actorId: req.user!.id,
      oldValue: task.status,
      newValue: status
    })
    return res.json({
      ...updatedTask,
      emailNotification: {
        ...emailNotification,
        recipients: emailRecipients
      }
    })
  } catch {
    return res.status(500).json({ message: 'Task status update failed' })
  }
})

router.delete('/:id', authenticate, requireRole('HR', 'TEAM_LEAD'), async (req, res) => {
  try {
    const taskId = req.params.id as string
    const oldTask = await prisma.task.findUnique({ where: { id: taskId } })

    if (!oldTask) {
      return res.status(404).json({ message: 'Task not found' })
    }

    await prisma.task.delete({
      where: { id: taskId }
    })
    await createAuditLog({
      action: 'TASK_DELETED',
      entityType: 'Task',
      entityId: taskId,
      actorId: req.user!.id,
      oldValue: JSON.stringify(oldTask)
    })

    return res.json({ message: 'Task deleted successfully' })
  } catch {
    return res.status(500).json({ message: 'Task deletion failed' })
  }
})

router.get('/', authenticate, async (req, res) => {
  try {
    const loggedInUser = req.user!
    const whereClause =
      loggedInUser.role === 'HR' || loggedInUser.role === 'TEAM_LEAD'
        ? {}
        : { assignedToId: loggedInUser.id }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }]
    })

    return res.json(tasks)
  } catch {
    return res.status(500).json({ message: 'Could not fetch tasks' })
  }
})

export default router
