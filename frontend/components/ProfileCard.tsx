import { User } from '@/types'
import TrainingStatusBadge from './TrainingStatusBadge'

type Props = {
  user: User
}

export default function ProfileCard({ user }: Props) {
  return (
    <div className="rounded-xl border bg-white p-6 shadow">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">{user.name}</h2>
          <p className="text-gray-600">{user.email}</p>
        </div>
        <TrainingStatusBadge status={user.trainingStatus} />
      </div>

      <div className="mt-4 space-y-2 text-sm text-gray-700">
        <p>Role: {user.role}</p>
        <p>Department: {user.department || 'Not assigned'}</p>
        <p>
          Skills:{' '}
          {user.skills.length > 0 ? user.skills.join(', ') : 'No skills added yet'}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {user.githubUrl && (
          <a className="text-blue-600 hover:underline" href={user.githubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        )}
        {user.linkedinUrl && (
          <a className="text-blue-600 hover:underline" href={user.linkedinUrl} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        )}
      </div>
    </div>
  )
}
