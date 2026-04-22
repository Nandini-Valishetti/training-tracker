export type Role = 'JUNIOR_DEV' | 'SENIOR_DEV' | 'TEAM_LEAD' | 'HR'
export type TrainingStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'FAILED'

export type TaskStatus =
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'NEEDS_REVISION'
  | 'COMPLETED'

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type User = {
  id: string
  name: string
  email: string
  role: Role
  removedAt?: string | null
  inviteAcceptedAt?: string | null
  department?: string
  photoUrl?: string
  githubUrl?: string
  linkedinUrl?: string
  skills: string[]
  trainingStatus: TrainingStatus
  notes?: string
  joinDate?: string
  trainingStartDate?: string
  trainingEndDate?: string
}
export type Task = {
  id: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  attachmentUrl?: string | null
  dueDate?: string
  assignedToId?: string
  assignedById?: string
  assignedTo?: Pick<User, 'id' | 'name' | 'email' | 'role'>
  assignedBy?: Pick<User, 'id' | 'name' | 'email' | 'role'>
  createdAt?: string
  updatedAt?: string
  emailNotification?: {
    sent: boolean
    recipients: string[]
    error?: string
  }
}

export type Feedback = {
  id: string
  content: string
  type: 'EXTERNAL' | 'INTERNAL'
  author?: {
    id: string
    name: string
    role: string
  }
}
export type Notification = {
  id: string
  message: string
  isRead: boolean
  createdAt: string
}

export type AuditLog = {
  id: string
  action: string
  entityType: string
  entityId: string
  oldValue?: string | null
  newValue?: string | null
  createdAt: string
  actor: {
    id: string
    name: string
    role: Role
  }
}
