'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Notification, Role, Task, TrainingStatus, User } from '@/types'
import ProfileCard from './ProfileCard'

type Props = {
  users: User[]
  notifications: Notification[]
  allTasks: Task[]
}

export default function ManagerDashboard({
  users,
  notifications,
  allTasks
}: Props) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | TrainingStatus>('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL')

  const rosterProfiles = useMemo(
    () =>
      users.filter(
        (user) =>
          user.role === 'JUNIOR_DEV' ||
          user.role === 'SENIOR_DEV' ||
          user.role === 'TEAM_LEAD'
      ),
    [users]
  )

  const developerProfiles = useMemo(
    () => rosterProfiles.filter((user) => user.role === 'JUNIOR_DEV' || user.role === 'SENIOR_DEV'),
    [rosterProfiles]
  )

  const filteredUsers = useMemo(
    () =>
      rosterProfiles.filter((user) => {
        const matchesStatus =
          statusFilter === 'ALL' || user.trainingStatus === statusFilter
        const matchesDepartment =
          departmentFilter === 'ALL' || (user.department || 'Not assigned') === departmentFilter
        const matchesRole = roleFilter === 'ALL' || user.role === roleFilter

        return matchesStatus && matchesDepartment && matchesRole
      }),
    [departmentFilter, roleFilter, rosterProfiles, statusFilter]
  )

  const departments = Array.from(
    new Set(rosterProfiles.map((user) => user.department || 'Not assigned'))
  )

  const pendingSetupProfiles = users.filter((user) => !user.inviteAcceptedAt).length
  const pendingReviewTasks = allTasks.filter((task) => task.status === 'SUBMITTED')
  const overdueTasks = allTasks.filter((task) => {
    if (!task.dueDate) return false
    return new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED'
  })

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
            Developers
          </p>
          <h3 className="mt-3 text-3xl font-black text-slate-950">{developerProfiles.length}</h3>
        </div>

        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
            Pending Setup
          </p>
          <h3 className="mt-3 text-3xl font-black text-slate-950">{pendingSetupProfiles}</h3>
        </div>

        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
            Pending Review
          </p>
          <h3 className="mt-3 text-3xl font-black text-slate-950">{pendingReviewTasks.length}</h3>
        </div>

        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
            Overdue Tasks
          </p>
          <h3 className="mt-3 text-3xl font-black text-slate-950">{overdueTasks.length}</h3>
        </div>
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-700">
              Training Dashboard
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
              Developer roster
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              Filter the training roster by status, department, or role, then jump into any
              employee profile to manage profile details, tasks, feedback, and training updates.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'ALL' | TrainingStatus)}
          >
            <option value="ALL">All Statuses</option>
            <option value="NOT_STARTED">Not Started</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>
          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="ALL">All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as 'ALL' | Role)}
          >
            <option value="ALL">All Roles</option>
            <option value="JUNIOR_DEV">Junior Dev</option>
            <option value="SENIOR_DEV">Senior Dev</option>
            <option value="TEAM_LEAD">Team Lead</option>
          </select>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-sm text-slate-500">
            No employees match the selected filters.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {filteredUsers.map((user) => (
              <div key={user.id} className="space-y-3">
                <ProfileCard user={user} />
                <Link
                  href={`/profiles/${user.id}`}
                  className="inline-flex rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Open profile
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-black text-slate-950">Pending Review Queue</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tasks waiting for manager review so nothing slips out of the training workflow.
          </p>

          <div className="mt-5 space-y-3">
            {pendingReviewTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                No tasks are waiting for review right now.
              </div>
            ) : (
              pendingReviewTasks.slice(0, 6).map((task) => (
                <div key={task.id} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <p className="font-semibold text-slate-950">{task.title}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Assigned to {task.assignedTo?.name ?? 'Unknown'} with {task.priority} priority
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-400">
                    Status: {task.status.replace('_', ' ')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-black text-slate-950">Recent Notifications</h2>
          <p className="mt-2 text-sm text-slate-600">
            The latest system updates that reached your account.
          </p>

          <div className="mt-5 space-y-3">
            {notifications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 6).map((item) => (
                <div key={item.id} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <p className="text-sm font-medium text-slate-900">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
