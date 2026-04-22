import { Router } from 'express'
import bcrypt from 'bcrypt'
import crypto from 'crypto'
import { Role, TrainingStatus } from '@prisma/client'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { requireRole } from '../middleware/rbac.middleware.js'
import { createAuditLog } from '../utils/audit.js'
import { isMailConfigured, sendInviteEmail } from '../utils/mailer.js'

const router = Router()

const generateInviteToken = () => crypto.randomBytes(24).toString('hex')

router.post('/setup', authenticate, async (req, res) => {
  try {
    const { githubUrl, linkedinUrl, skills, photoUrl } = req.body

    const updatedUser = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        githubUrl,
        linkedinUrl,
        photoUrl,
        skills: Array.isArray(skills) ? skills : []
      }
      })

    await createAuditLog({
      action: 'PROFILE_SETUP',
      entityType: 'User',
      entityId: updatedUser.id,
      actorId: req.user!.id,
      newValue: JSON.stringify({ githubUrl, linkedinUrl, photoUrl, skills })
    })

    return res.json(updatedUser)
  } catch {
    return res.status(500).json({ message: 'Profile setup failed' })
  }
})

router.get('/invite/:token', async (req, res) => {
  try {
    const token = req.params.token as string

    const inviteToken = await prisma.inviteToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!inviteToken || inviteToken.consumedAt || inviteToken.expiresAt < new Date()) {
      return res.status(404).json({ message: 'Invite link is invalid or expired' })
    }

    return res.json({
      name: inviteToken.user.name,
      email: inviteToken.user.email,
      role: inviteToken.user.role
    })
  } catch (error) {
    console.error('Invite lookup failed', error)
    return res.status(500).json({ message: 'Could not load invite details' })
  }
})

router.post('/complete-invite', async (req, res) => {
  try {
    const { token, password, githubUrl, linkedinUrl, skills, photoUrl } = req.body as {
      token?: string
      password?: string
      githubUrl?: string
      linkedinUrl?: string
      skills?: string[]
      photoUrl?: string
    }

    if (!token || !password) {
      return res.status(400).json({ message: 'Invite token and password are required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' })
    }

    const inviteToken = await prisma.inviteToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!inviteToken || inviteToken.consumedAt || inviteToken.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invite link is invalid or expired' })
    }

    if (inviteToken.user.removedAt) {
      return res.status(400).json({ message: 'Removed profiles cannot complete invites' })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const updateData: {
      passwordHash: string
      githubUrl?: string | null
      linkedinUrl?: string | null
      photoUrl?: string | null
      skills: string[]
      inviteAcceptedAt: Date
    } = {
      passwordHash,
      skills: Array.isArray(skills) ? skills : [],
      inviteAcceptedAt: new Date()
    }

    if (githubUrl !== undefined) {
      updateData.githubUrl = githubUrl
    }

    if (linkedinUrl !== undefined) {
      updateData.linkedinUrl = linkedinUrl
    }

    if (photoUrl !== undefined) {
      updateData.photoUrl = photoUrl
    }

    const updatedUser = await prisma.user.update({
      where: { id: inviteToken.userId },
      data: updateData
    })

    await prisma.inviteToken.update({
      where: { id: inviteToken.id },
      data: { consumedAt: new Date() }
    })

    await createAuditLog({
      action: 'PROFILE_INVITE_COMPLETED',
      entityType: 'User',
      entityId: updatedUser.id,
      actorId: updatedUser.id,
      newValue: JSON.stringify({ githubUrl, linkedinUrl, photoUrl, skills })
    })

    return res.json({ message: 'Profile setup completed successfully' })
  } catch (error) {
    console.error('Invite completion failed', error)
    return res.status(500).json({ message: 'Could not complete profile setup' })
  }
})
router.post('/invite', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const { name, email, role, department } = req.body as {
      name?: string
      email?: string
      role?: string
      department?: string
    }

    if (!name || !email || !role) {
      return res.status(400).json({ message: 'Name, email, and role are required' })
    }

    if (!Object.values(Role).includes(role as Role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return res.status(400).json({ message: 'A profile with this email already exists' })
    }

    const passwordHash = await bcrypt.hash(generateInviteToken(), 10)
    const inviteToken = generateInviteToken()
    const requestOrigin = req.get('origin')
    const setupOrigin = requestOrigin || process.env.FRONTEND_URL || 'http://localhost:3000'
    const setupLink = `${setupOrigin}/setup-profile?token=${inviteToken}`

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role: role as Role,
        department: department ?? null,
        passwordHash,
        inviteAcceptedAt: null,
        skills: []
      }
    })

    await prisma.inviteToken.create({
      data: {
        token: inviteToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        userId: user.id
      }
    })

    if (isMailConfigured()) {
      await sendInviteEmail({
        email,
        name,
        role,
        setupLink
      })
    }

    await createAuditLog({
      action: 'PROFILE_INVITED',
      entityType: 'User',
      entityId: user.id,
      actorId: req.user!.id,
      newValue: JSON.stringify({
        email,
        role,
        department
      })
    })

    return res.status(201).json({
      message: isMailConfigured()
        ? 'Invite sent successfully'
        : 'Profile created. Mail is not configured, so no invite email was sent.',
      setupLink,
      user
    })
  } catch (error) {
    console.error('Profile invite failed', error)
    return res.status(500).json({ message: 'Could not invite employee' })
  }
})

router.get('/profiles', authenticate, requireRole('HR', 'TEAM_LEAD'), async (req, res) => {
  try {
    const includeRemoved =
      req.query.includeRemoved === 'true' && req.user!.role === 'HR'

    const users = await prisma.user.findMany({
      ...(includeRemoved ? {} : { where: { removedAt: null } }),
      orderBy: { createdAt: 'desc' }
    })

    return res.json(users)
  } catch {
    return res.status(500).json({ message: 'Could not fetch profiles' })
  }
})

router.get('/:id', authenticate, async (req, res) => {
  try {
    const userId = req.params.id as string
    const loggedInUser = req.user!
    const canView =
      loggedInUser.id === userId ||
      loggedInUser.role === 'HR' ||
      loggedInUser.role === 'TEAM_LEAD'

    if (!canView) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (user.removedAt && loggedInUser.role !== 'HR') {
      return res.status(404).json({ message: 'Profile not found' })
    }

    return res.json(user)
  } catch {
    return res.status(500).json({ message: 'Could not fetch profile' })
  }
})

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const userId = req.params.id as string
    const loggedInUser = req.user!

    const canEdit =
      loggedInUser.id === userId ||
      loggedInUser.role === 'HR'

    if (!canEdit) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    const { name, photoUrl, githubUrl, linkedinUrl, skills, department, notes } = req.body

    const oldUser = await prisma.user.findUnique({ where: { id: userId } })

    if (!oldUser) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (oldUser.removedAt) {
      return res.status(400).json({ message: 'Removed profiles cannot be edited' })
    }

    const updateData: {
      name?: string
      photoUrl?: string | null
      githubUrl?: string | null
      linkedinUrl?: string | null
      skills?: string[]
      department?: string | null
      notes?: string | null
    } = {}

    if (name !== undefined) {
      updateData.name = name
    }

    if (photoUrl !== undefined) {
      updateData.photoUrl = photoUrl
    }

    if (githubUrl !== undefined) {
      updateData.githubUrl = githubUrl
    }

    if (linkedinUrl !== undefined) {
      updateData.linkedinUrl = linkedinUrl
    }

    if (skills !== undefined) {
      updateData.skills = Array.isArray(skills) ? skills : []
    }

    if (loggedInUser.role === 'HR') {
      if (department !== undefined) {
        updateData.department = department
      }

      if (notes !== undefined) {
        updateData.notes = notes
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData
    })
    await createAuditLog({
      action: 'PROFILE_UPDATED',
      entityType: 'User',
      entityId: userId,
      actorId: loggedInUser.id,
      oldValue: JSON.stringify(oldUser),
      newValue: JSON.stringify(updatedUser)
    })

    return res.json(updatedUser)
  } catch {
    return res.status(500).json({ message: 'Profile update failed' })
  }
})
router.patch('/:id/status', authenticate, requireRole('HR', 'TEAM_LEAD'), async (req, res) => {
  try {
    const userId = req.params.id as string
    const { trainingStatus, trainingStartDate, trainingEndDate } = req.body as {
      trainingStatus: TrainingStatus
      trainingStartDate?: string
      trainingEndDate?: string
    }

    if (!Object.values(TrainingStatus).includes(trainingStatus)) {
      return res.status(400).json({ message: 'Invalid training status' })
    }

    const oldUser = await prisma.user.findUnique({ where: { id: userId } })

    if (!oldUser) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (oldUser.removedAt) {
      return res.status(400).json({ message: 'Removed profiles cannot be updated' })
    }

    const updateData: {
      trainingStatus: TrainingStatus
      trainingStartDate?: Date | null
      trainingEndDate?: Date | null
    } = {
      trainingStatus
    }

    if (trainingStartDate !== undefined) {
      updateData.trainingStartDate = trainingStartDate ? new Date(trainingStartDate) : null
    }
    if (trainingEndDate !== undefined) {
      updateData.trainingEndDate = trainingEndDate ? new Date(trainingEndDate) : null
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData
    })

    await prisma.notification.create({
      data: {
        userId,
        message: `Your training status was updated to ${trainingStatus}`
      }
    })

    const auditPayload: {
      action: string
      entityType: string
      entityId: string
      actorId: string
      oldValue?: string
      newValue: string
    } = {
      action: 'TRAINING_STATUS_UPDATED',
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.id,
      newValue: trainingStatus
    }

    if (oldUser?.trainingStatus) {
      auditPayload.oldValue = oldUser.trainingStatus
    }

    await createAuditLog(auditPayload)
     return res.json(updatedUser)
  } catch {
    return res.status(500).json({ message: 'Training status update failed' })
  }
})

router.patch('/:id/remove', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const userId = req.params.id as string

    if (req.user!.id === userId) {
      return res.status(400).json({ message: 'You cannot remove your own HR profile' })
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!existingUser) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (existingUser.removedAt) {
      return res.status(400).json({ message: 'Profile is already removed' })
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { removedAt: new Date() }
    })

    await createAuditLog({
      action: 'PROFILE_REMOVED',
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.id,
      oldValue: JSON.stringify(existingUser),
      newValue: JSON.stringify(updatedUser)
    })

    return res.json({ message: 'Profile removed successfully', user: updatedUser })
  } catch (error) {
    console.error('Profile removal failed', error)
    return res.status(500).json({ message: 'Could not remove profile' })
  }
})

router.patch('/:id/restore', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const userId = req.params.id as string

    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!existingUser) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (!existingUser.removedAt) {
      return res.status(400).json({ message: 'Profile is already active' })
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { removedAt: null }
    })

    await createAuditLog({
      action: 'PROFILE_RESTORED',
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.id,
      oldValue: JSON.stringify(existingUser),
      newValue: JSON.stringify(updatedUser)
    })

    return res.json({ message: 'Profile restored successfully', user: updatedUser })
  } catch (error) {
    console.error('Profile restore failed', error)
    return res.status(500).json({ message: 'Could not restore profile' })
  }
})

router.delete('/:id', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const userId = req.params.id as string

    if (req.user!.id === userId) {
      return res.status(400).json({ message: 'You cannot delete your own HR profile' })
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!existingUser) {
      return res.status(404).json({ message: 'Profile not found' })
    }

    if (!existingUser.removedAt) {
      return res.status(400).json({ message: 'Remove the profile before deleting it permanently' })
    }

    await prisma.$transaction([
      prisma.inviteToken.deleteMany({ where: { userId } }),
      prisma.notification.deleteMany({ where: { userId } }),
      prisma.auditLog.deleteMany({ where: { actorId: userId } }),
      prisma.feedback.deleteMany({
        where: {
          OR: [{ authorId: userId }, { developerId: userId }]
        }
      }),
      prisma.task.deleteMany({
        where: {
          OR: [{ assignedToId: userId }, { assignedById: userId }]
        }
      }),
      prisma.user.delete({ where: { id: userId } })
    ])

    await createAuditLog({
      action: 'PROFILE_DELETED',
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.id,
      oldValue: JSON.stringify(existingUser)
    })

    return res.json({ message: 'Profile deleted permanently' })
  } catch (error) {
    console.error('Profile delete failed', error)
    return res.status(500).json({ message: 'Could not delete profile' })
  }
})

export default router
