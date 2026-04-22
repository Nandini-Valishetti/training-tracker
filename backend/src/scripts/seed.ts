import 'dotenv/config'
import bcrypt from 'bcrypt'
import { Role } from '@prisma/client'
import { prisma } from '../prisma.js'

const seedHrUser = async () => {
  const name = process.env.SEED_HR_NAME
  const email = process.env.SEED_HR_EMAIL
  const password = process.env.SEED_HR_PASSWORD
  const department = process.env.SEED_HR_DEPARTMENT || 'HR'
  const role = (process.env.SEED_HR_ROLE as Role | undefined) || Role.HR

  if (!name || !email || !password) {
    console.log('Seed skipped: SEED_HR_NAME, SEED_HR_EMAIL, or SEED_HR_PASSWORD missing')
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const existingUser = await prisma.user.findUnique({
    where: { email }
  })

  if (existingUser) {
    await prisma.user.update({
      where: { email },
      data: {
        name,
        role,
        department,
        passwordHash,
        inviteAcceptedAt: existingUser.inviteAcceptedAt ?? new Date()
      }
    })
    console.log(`Seed updated existing HR user: ${email}`)
    return
  }

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      department,
      inviteAcceptedAt: new Date(),
      skills: []
    }
  })

  console.log(`Seed created HR user: ${email}`)
}

seedHrUser()
  .catch((error) => {
    console.error('Seed failed', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
