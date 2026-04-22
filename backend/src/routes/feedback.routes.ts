import { Router } from 'express'
import { FeedbackType } from '@prisma/client'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createAuditLog } from '../utils/audit.js'

const router = Router()

router.post('/', authenticate, async (req, res) => {
  try {
    const { content, type, developerId } = req.body
    const role = req.user!.role

    if (!content || !type || !developerId) {
      return res.status(400).json({ message: 'Content, type, and developerId are required' })
    }

    if (!Object.values(FeedbackType).includes(type as FeedbackType)) {
      return res.status(400).json({ message: 'Invalid feedback type' })
    }

    const canAddExternal = ['SENIOR_DEV', 'TEAM_LEAD', 'HR'].includes(role)
    const canAddInternal = ['TEAM_LEAD', 'HR'].includes(role)

    if (type === 'EXTERNAL' && !canAddExternal) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    if (type === 'INTERNAL' && !canAddInternal) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    const developer = await prisma.user.findUnique({
      where: { id: developerId },
      select: { id: true, role: true, removedAt: true }
    })

    if (!developer) {
      return res.status(404).json({ message: 'Developer profile not found' })
    }

    if (developer.removedAt) {
      return res.status(400).json({ message: 'Removed profiles cannot receive feedback' })
    }

    const isDeveloperRole =
      developer.role === 'JUNIOR_DEV' || developer.role === 'SENIOR_DEV'

    if (!isDeveloperRole) {
      return res.status(400).json({ message: 'Feedback can only be added for developer profiles' })
    }

    if (type === 'INTERNAL' && developer.role === 'JUNIOR_DEV') {
      return res.status(400).json({
        message: 'Internal feedback is restricted for Junior Developer profiles'
      })
    }

    const feedback = await prisma.feedback.create({
      data: {
        content,
        type,
        developerId,
        authorId: req.user!.id
      }
    })

    if (type === 'EXTERNAL') {
      await prisma.notification.create({
        data: {
          userId: developerId,
            message: 'New external feedback added to your profile'
        }
      })
    }

    await createAuditLog({
      action: 'FEEDBACK_ADDED',
      entityType: 'Feedback',
      entityId: feedback.id,
      actorId: req.user!.id,
      newValue: JSON.stringify(feedback)
    })

    return res.status(201).json(feedback)
  } catch {
    return res.status(500).json({ message: 'Feedback creation failed' })
  }
})
router.get('/:developerId', authenticate, async (req, res) => {
  try {
    const developerId = req.params.developerId as string
    const requesterId = req.user!.id

    if (!developerId) {
      return res.status(400).json({ message: 'Developer ID is required' })
    }

    const requester = await prisma.user.findUnique({
      where: { id: requesterId },
      select: { id: true, role: true, removedAt: true }
    })

    if (!requester || requester.removedAt) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const canViewInternal = requester.role === 'HR' || requester.role === 'TEAM_LEAD'
    const canView = requesterId === developerId || canViewInternal

    if (!canView) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    const whereClause =
      canViewInternal
        ? { developerId }
        : { developerId, type: 'EXTERNAL' as const }

    const feedback = await prisma.feedback.findMany({
      where: whereClause,
      include: {
        author: {
          select: { id: true, name: true, role: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return res.json(
      canViewInternal
        ? feedback
        : feedback.filter((item) => item.type === 'EXTERNAL')
    )
  } catch {
    return res.status(500).json({ message: 'Could not fetch feedback' })
  }
})

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const feedbackId = req.params.id as string
    const { content } = req.body

    if (!content) {
      return res.status(400).json({ message: 'Content is required' })
    }

    const feedback = await prisma.feedback.findUnique({ where: { id: feedbackId } })

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' })
    }
if (feedback.authorId !== req.user!.id) {
      return res.status(403).json({ message: 'Only the author can edit feedback' })
    }

    const updatedFeedback = await prisma.feedback.update({
      where: { id: feedbackId },
      data: { content }
    })

    await createAuditLog({
      action: 'FEEDBACK_UPDATED',
      entityType: 'Feedback',
      entityId: feedbackId,
      actorId: req.user!.id,
      oldValue: feedback.content,
      newValue: content
    })
    return res.json(updatedFeedback)
  } catch {
    return res.status(500).json({ message: 'Feedback update failed' })
  }
})

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const feedbackId = req.params.id as string

    const feedback = await prisma.feedback.findUnique({ where: { id: feedbackId } })

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' })
    }

    const isAuthor = feedback.authorId === req.user!.id
    const isHr = req.user!.role === 'HR'

    if (!isAuthor && !isHr) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    await prisma.feedback.delete({ where: { id: feedbackId } })

    await createAuditLog({
      action: 'FEEDBACK_DELETED',
      entityType: 'Feedback',
      entityId: feedbackId,
      actorId: req.user!.id,
      oldValue: JSON.stringify(feedback)
    })
     return res.json({ message: 'Feedback deleted successfully' })
  } catch {
    return res.status(500).json({ message: 'Feedback deletion failed' })
  }
})

export default router
