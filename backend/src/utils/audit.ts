import { prisma } from '../prisma.js'

type AuditInput = {
  action: string
  entityType: string
  entityId: string
  actorId: string
  oldValue?: string
  newValue?: string
}

export const createAuditLog = async (input: AuditInput) => {
  await prisma.auditLog.create({
    data: input
  })
}