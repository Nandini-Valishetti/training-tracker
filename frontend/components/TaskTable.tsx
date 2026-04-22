import { Task, TaskStatus } from '@/types'

type Props = {
  tasks: Task[]
  currentUserRole?: string
  onStatusChange?: (taskId: string, status: TaskStatus) => void
  onDelete?: (taskId: string) => void
}

const developerOptions: TaskStatus[] = ['IN_PROGRESS', 'SUBMITTED', 'COMPLETED']
const managerOptions: TaskStatus[] = [
  'ASSIGNED',
  'IN_PROGRESS',
  'SUBMITTED',
  'REVIEWED',
  'NEEDS_REVISION',
  'COMPLETED'
]

const formatDateTime = (value?: string) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : '-'

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : 'No due date'

const formatRole = (role?: string) => role?.replace('_', ' ') ?? ''

export default function TaskTable({ tasks, currentUserRole, onStatusChange, onDelete }: Props) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl bg-white p-6 shadow">
        <h2 className="mb-2 text-xl font-bold">Tasks</h2>
        <p className="text-gray-600">No tasks found yet.</p>
      </div>
    )
  }

  const canManageAllStatuses = currentUserRole === 'HR' || currentUserRole === 'TEAM_LEAD'
  const canUpdate = Boolean(currentUserRole && onStatusChange)
  const canDelete = Boolean(canManageAllStatuses && onDelete)

  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow">
      <table className="min-w-[1400px] w-full border-collapse">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3 text-left text-xs uppercase tracking-[0.16em] text-slate-600">Task ID</th>
            <th className="p-3 text-left">Title</th>
            <th className="p-3 text-left">Description</th>
            <th className="p-3 text-left">Assigned To</th>
            <th className="p-3 text-left">Assigned By</th>
            <th className="p-3 text-left">Priority</th>
            <th className="p-3 text-left">Due Date</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Attachment</th>
            <th className="p-3 text-left">Created At</th>
            <th className="p-3 text-left">Updated At</th>
            {canUpdate && <th className="p-3 text-left">Update</th>}
            {canDelete && <th className="p-3 text-left">Action</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} className="border-t">
              <td className="p-3 font-mono text-xs text-slate-600">{task.id.slice(0, 8)}</td>
              <td className="p-3 font-semibold text-slate-900">{task.title}</td>
              <td className="max-w-xs p-3 text-sm leading-6 text-slate-700">{task.description}</td>
              <td className="p-3">
                <p className="font-medium">{task.assignedTo?.name ?? 'You'}</p>
                {task.assignedTo?.role ? (
                  <p className="text-xs uppercase tracking-[0.14em] text-slate-400">
                    {formatRole(task.assignedTo.role)}
                  </p>
                ) : null}
              </td>
              <td className="p-3">
                <p className="font-medium">{task.assignedBy?.name ?? '-'}</p>
                {task.assignedBy?.role ? (
                  <p className="text-xs uppercase tracking-[0.14em] text-slate-400">
                    {formatRole(task.assignedBy.role)}
                  </p>
                ) : null}
              </td>
              <td className="p-3">{task.priority}</td>
              <td className="p-3">{formatDate(task.dueDate)}</td>
              <td className="p-3">
                <span className="inline-flex rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan-800">
                  {task.status.replace('_', ' ')}
                </span>
              </td>
              <td className="p-3">
                {task.attachmentUrl ? (
                  <a
                    href={task.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-700 hover:underline"
                  >
                    Open link
                  </a>
                ) : (
                  'None'
                )}
              </td>
              <td className="p-3 text-sm text-slate-600">{formatDateTime(task.createdAt)}</td>
              <td className="p-3 text-sm text-slate-600">{formatDateTime(task.updatedAt)}</td>
              {canUpdate && (
                <td className="p-3">
                  <select
                    className="rounded border px-2 py-1 text-sm"
                    value={task.status}
                    onChange={(event) =>
                      onStatusChange?.(task.id, event.target.value as TaskStatus)
                    }
                  >
                    {[task.status, ...(canManageAllStatuses ? managerOptions : developerOptions)]
                      .filter((status, index, array) => array.indexOf(status) === index)
                      .map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                  </select>
                </td>
              )}
              {canDelete && (
                <td className="p-3">
                  <button
                    onClick={() => onDelete?.(task.id)}
                    className="rounded border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
