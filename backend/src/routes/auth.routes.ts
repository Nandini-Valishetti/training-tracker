import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { Role } from '@prisma/client'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { requireRole } from '../middleware/rbac.middleware.js'
import { createAuditLog } from '../utils/audit.js'
import { generateTotpSecret, getTotpAuthUrl, verifyTotp } from '../utils/totp.js'

const router = Router()
const MFA_ISSUER = 'Training Tracker'

const sanitizeUser = (user: {
  id: string
  name: string
  email: string
  role: string
  removedAt?: Date | null
  department: string | null
  trainingStatus: string
}) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  trainingStatus: user.trainingStatus
})

router.post('/register', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Name, email, password, and role are required' })
    }

    if (!Object.values(Role).includes(role as Role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: role as Role,
        department,
        skills: [],
        inviteAcceptedAt: new Date()
      }
    })

    await createAuditLog({
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      actorId: user.id,
      newValue: JSON.stringify(sanitizeUser(user))
    })

    return res.status(201).json({
      message: 'User created successfully',
      user: sanitizeUser(user)
    })
  } catch (error) {
    console.error('Register failed', error)
    return res.status(500).json({ message: 'Registration failed' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await prisma.user.findUnique({
      where: { email }
    })
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (user.removedAt) {
      return res.status(403).json({ message: 'This employee profile has been removed' })
    }

    if (!user.inviteAcceptedAt) {
      return res.status(403).json({ message: 'Complete your invite setup before logging in' })
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    let mfaSecret = user.mfaSecret

    if (!mfaSecret) {
      mfaSecret = generateTotpSecret()

      await prisma.user.update({
        where: { id: user.id },
        data: {
          mfaSecret,
          mfaEnabled: false
        }
      })
    }

    return res.json({
      message: user.mfaEnabled
        ? 'Password verified. Enter your authenticator code.'
        : 'Password verified. Set up Google Authenticator to finish sign in.',
      requiresTotp: true,
      mfaSetupRequired: !user.mfaEnabled,
      email: user.email,
      setupKey: user.mfaEnabled ? undefined : mfaSecret,
      otpauthUrl: user.mfaEnabled
        ? undefined
        : getTotpAuthUrl({
            issuer: MFA_ISSUER,
            account: user.email,
            secret: mfaSecret
          })
    })
  } catch (error) {
    console.error('Login failed', error)
    return res.status(500).json({ message: 'Login failed' })
  }
})

router.post('/verify-totp', async (req, res) => {
  try {
    const { email, code } = req.body as { email?: string; code?: string }

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and authenticator code are required' })
    }

    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (user.removedAt) {
      return res.status(403).json({ message: 'This employee profile has been removed' })
    }

    if (!user.mfaSecret) {
      return res.status(400).json({ message: 'Authenticator setup is missing. Please sign in again.' })
    }

    if (!verifyTotp(user.mfaSecret, code)) {
      return res.status(401).json({ message: 'Invalid authenticator code' })
    }

    if (!user.mfaEnabled) {
      await prisma.user.update({
        where: { id: user.id },
        data: { mfaEnabled: true }
      })

      await createAuditLog({
        action: 'MFA_ENABLED',
        entityType: 'User',
        entityId: user.id,
        actorId: user.id,
        newValue: 'Google Authenticator enabled'
      })
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: '1d' }
    )

    res.cookie('token', token, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    })

    return res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user)
    })
  } catch (error) {
    console.error('Authenticator verification failed', error)
    return res.status(500).json({ message: 'Authenticator verification failed' })
  }
})

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id }
    })

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (user.removedAt) {
      res.clearCookie('token')
      return res.status(403).json({ message: 'This employee profile has been removed' })
    }

    return res.json({ user: sanitizeUser(user) })
  } catch {
    return res.status(500).json({ message: 'Could not fetch current user' })
  }
})

router.patch('/users/:id/role', authenticate, requireRole('HR'), async (req, res) => {
  try {
    const userId = req.params.id as string
    const { role } = req.body as { role?: string }

    if (!role) {
      return res.status(400).json({ message: 'Role is required' })
    }

    if (!Object.values(Role).includes(role as Role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    const oldUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!oldUser) {
      return res.status(404).json({ message: 'User not found' })
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role: role as Role }
    })

    await createAuditLog({
      action: 'USER_ROLE_UPDATED',
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.id,
      oldValue: oldUser.role,
      newValue: updatedUser.role
    })

    return res.json({
      message: 'Role updated successfully',
      user: sanitizeUser(updatedUser)
    })
  } catch {
    return res.status(500).json({ message: 'Role update failed' })
  }
})

router.post('/logout', (_req, res) => {
  res.clearCookie('token')
  return res.json({ message: 'Logged out successfully' })
})

export default router
