'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import DeveloperDashboard from '@/components/DeveloperDashboard'
import ManagerDashboard from '@/components/ManagerDashboard'
import { api } from '@/lib/api'
import { isUnauthorizedError } from '@/lib/auth'
import { Feedback, Notification, Task, User } from '@/types'

type CurrentUser = {
  id: string
  name: string
  email: string
  role: 'JUNIOR_DEV' | 'SENIOR_DEV' | 'TEAM_LEAD' | 'HR'
}

export default function DashboardPage() {
  const router = useRouter()
  const [me, setMe] = useState<CurrentUser | null>(null)
  const [profile, setProfile] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [allTasks, setAllTasks] = useState<Task[]>([])
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const meRes = await api.get('/auth/me')
        const currentUser = meRes.data.user
        setMe(currentUser)

        try {
          const notificationRes = await api.get('/notifications')
          setNotifications(notificationRes.data)
        } catch (error) {
          console.error('Notifications API failed:', error)
          setNotifications([])
        }

        if (currentUser.role === 'HR' || currentUser.role === 'TEAM_LEAD') {
          try {
            const usersRes = await api.get('/profile/profiles')
            const visibleProfiles = (usersRes.data as User[]).filter(
              (user) =>
                user.role === 'JUNIOR_DEV' ||
                user.role === 'SENIOR_DEV' ||
                user.role === 'TEAM_LEAD'
            )
            setUsers(visibleProfiles)

            const tasksRes = await api.get('/tasks')
            setAllTasks(tasksRes.data)
          } catch (error) {
            console.error('Manager dashboard API failed:', error)
            setUsers([])
            setAllTasks([])
          }
        } else {
          try {
            const profileRes = await api.get(`/profile/${currentUser.id}`)
            setProfile(profileRes.data)
          } catch (error) {
            console.error('Profile API failed:', error)
            setProfile(null)
          }

          try {
            const tasksRes = await api.get(`/tasks/${currentUser.id}`)
            setTasks(tasksRes.data)
          } catch (error) {
            console.error('Tasks API failed:', error)
            setTasks([])
          }

          try {
            const feedbackRes = await api.get(`/feedback/${currentUser.id}`)
            setFeedbackList(feedbackRes.data)
          } catch (error) {
            console.error('Feedback API failed:', error)
            setFeedbackList([])
          }
        }
      } catch (error) {
        if (isUnauthorizedError(error)) {
          router.replace('/login')
          return
        }
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [router])

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mb-6 text-sm text-gray-600">
          Welcome to your training tracker dashboard.
        </p>

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-gray-700">Loading dashboard...</p>
          </div>
        ) : me?.role === 'HR' || me?.role === 'TEAM_LEAD' ? (
          <div className="text-gray-900">
            <ManagerDashboard
              users={users}
              notifications={notifications}
              allTasks={allTasks}
            />
          </div>
        ) : (
          <div className="text-gray-900">
            <DeveloperDashboard
              profile={profile}
              tasks={tasks}
              feedbackList={feedbackList}
              notifications={notifications}
            />
          </div>
        )}
      </div>
    </main>
  )
}
