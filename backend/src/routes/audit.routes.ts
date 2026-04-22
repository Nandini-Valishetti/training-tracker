import { Router } from 'express'
import { prisma } from '../prisma.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { requireRole } from '../middleware/rbac.middleware.js'

const router = Router()

router.get('/', authenticate, requireRole('HR', 'TEAM_LEAD'), async (_req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        actor: {
          select: { id: true, name: true, role: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return res.json(logs)
     } catch {
    return res.status(500).json({ message: 'Could not fetch audit logs' })
  }
})

export default router