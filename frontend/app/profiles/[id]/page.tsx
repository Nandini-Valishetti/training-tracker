'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import FeedbackSection from '@/components/FeedbackSection'
import Navbar from '@/components/Navbar'
import ProfileCard from '@/components/ProfileCard'
import TaskTable from '@/components/TaskTable'
import { api } from '@/lib/api'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/auth'
import { Feedback, Role, Task, TaskStatus, User } from '@/types'

type CurrentUser = {
  id: string
  role: Role
}

export default function ProfileDetailsPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const profileId = params.id
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [profile, setProfile] = useState<User | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const meResponse = await api.get('/auth/me')
        const user = meResponse.data.user as CurrentUser
        setCurrentUser(user)

        const profileResponse = await api.get(`/profile/${profileId}`)
        const selectedProfile = profileResponse.data as User
        setProfile(selectedProfile)

        if (
          selectedProfile.role === 'JUNIOR_DEV' ||
          selectedProfile.role === 'SENIOR_DEV' ||
          selectedProfile.role === 'TEAM_LEAD'
        ) {
          const taskResponse = await api.get(`/tasks/${profileId}`)
          setTasks(taskResponse.data as Task[])

          if (selectedProfile.role === 'JUNIOR_DEV' || selectedProfile.role === 'SENIOR_DEV') {
            const feedbackResponse = await api.get(`/feedback/${profileId}`)
            setFeedbackList(feedbackResponse.data as Feedback[])
          } else {
            setFeedbackList([])
          }
        } else {
          setTasks([])
          setFeedbackList([])
        }
      } catch (error) {
        if (isUnauthorizedError(error)) {
          router.replace('/login')
          return
        }

        setMessage(getApiErrorMessage(error, 'Could not open this profile.'))
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [profileId, router])

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      const response = await api.patch(`/tasks/${taskId}/status`, { status })
      const updatedTask = response.data as Task

      setTasks((items) =>
        items.map((task) => (task.id === taskId ? { ...task, ...updatedTask } : task))
      )
      if (status === 'COMPLETED') {
        setMessage(
          updatedTask.emailNotification?.sent
            ? `Task completed. Email sent to ${updatedTask.emailNotification.recipients.join(', ')}.`
            : `Task completed, but email was not sent${
                updatedTask.emailNotification?.error ? `: ${updatedTask.emailNotification.error}` : '.'
              }`
        )
      } else {
        setMessage('Task status updated.')
      }
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Task status update failed.'))
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      await api.delete(`/tasks/${taskId}`)
      setTasks((items) => items.filter((task) => task.id !== taskId))
      setMessage('Task deleted successfully.')
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Task deletion failed.'))
    }
  }

  const canManageTasks = currentUser?.role === 'HR' || currentUser?.role === 'TEAM_LEAD'

  return (
    <main className="min-h-screen bg-slate-100 text-gray-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
              Employee Profile
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950">
              {profile?.name ?? 'Profile'}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Direct profile view for HR and Team Lead access.
            </p>
          </div>

          <Link
            href={`/profiles?selected=${profileId}#selected-profile`}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Manage profile
          </Link>
        </div>

        {message ? (
          <div className="mb-5 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm font-medium text-sky-900 shadow-sm">
            {message}
          </div>
        ) : null}

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Loading profile...
          </div>
        ) : profile ? (
          <div className="space-y-6">
            <ProfileCard user={profile} />

            {profile.role === 'JUNIOR_DEV' ||
            profile.role === 'SENIOR_DEV' ||
            profile.role === 'TEAM_LEAD' ? (
              <>
                <section>
                  <h2 className="mb-3 text-2xl font-black text-slate-950">Tasks</h2>
                  <TaskTable
                    tasks={tasks}
                    currentUserRole={currentUser?.role}
                    onStatusChange={canManageTasks ? handleStatusChange : undefined}
                    onDelete={canManageTasks ? handleDeleteTask : undefined}
                  />
                </section>

                {profile.role === 'JUNIOR_DEV' || profile.role === 'SENIOR_DEV' ? (
                  <section>
                    <h2 className="mb-3 text-2xl font-black text-slate-950">Feedback</h2>
                    <FeedbackSection feedbackList={feedbackList} userRole={currentUser?.role ?? ''} />
                  </section>
                ) : null}
              </>
            ) : (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-2xl font-black text-slate-950">Team Lead Profile</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  Team Lead profiles are visible to HR here. Training tasks and feedback are only
                  assigned to Junior and Senior Developer profiles.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Profile not found.
          </div>
        )}
      </div>
    </main>
  )
}
