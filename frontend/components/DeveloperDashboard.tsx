import { Feedback, Notification, Task, User } from '@/types'
import ProfileCard from './ProfileCard'
import TaskTable from './TaskTable'
import FeedbackSection from './FeedbackSection'

type Props = {
  profile: User | null
  tasks: Task[]
  feedbackList: Feedback[]
  notifications: Notification[]
}

export default function DeveloperDashboard({
  profile,
  tasks,
  feedbackList,
  notifications
}: Props) {
  const completedTasks = tasks.filter((task) => task.status === 'COMPLETED').length
  const progress =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  if (!profile) {
    return <p>Profile not found</p>
  }

  return (
    <div className="space-y-6">
      <ProfileCard user={profile} />

      <div className="rounded-xl bg-white p-6 shadow">
        <h2 className="mb-3 text-xl font-bold">Training Progress</h2>
        <div className="h-4 w-full rounded bg-gray-200">
          <div
            className="h-4 rounded bg-green-600"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-gray-600">{progress}% completed</p>
      </div>

      <TaskTable tasks={tasks} />

      <FeedbackSection feedbackList={feedbackList} userRole={profile.role} />

      <div className="rounded-xl bg-white p-6 shadow">
        <h2 className="mb-3 text-xl font-bold">Notifications</h2>
        {notifications.length === 0 ? (
          <p>No notifications</p>
        ) : (
          notifications.map((item) => (
            <div key={item.id} className="mb-2 rounded border p-3">
              <p>{item.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}