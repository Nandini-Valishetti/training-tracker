import { Router } from 'express'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.get('/', authenticate, async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' }
    })

    return res.json(notifications)
  } catch {
    return res.status(500).json({ message: 'Could not fetch notifications' })
  }
})
router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const notificationId = req.params.id as string

    const existingNotification = await prisma.notification.findUnique({
      where: { id: notificationId }
    })

    if (!existingNotification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    if (existingNotification.userId !== req.user!.id) {
      return res.status(403).json({ message: 'Forbidden' })
    }

    const notification = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true }
    })

    return res.json(notification)
  } catch {
    return res.status(500).json({ message: 'Could not update notification' })
  }
})

export default router
