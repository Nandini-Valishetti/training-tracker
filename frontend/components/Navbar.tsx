'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { clearTabAuthToken } from '@/lib/auth'
import { Notification, Role } from '@/types'

export default function Navbar() {
  const router = useRouter()
  const [role, setRole] = useState<Role | null>(null)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifications, setShowNotifications] = useState(false)

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await api.get('/auth/me')
        setRole(response.data.user.role)
        const notificationsResponse = await api.get('/notifications')
        setNotifications(notificationsResponse.data)
      } catch {
        setRole(null)
        setNotifications([])
      }
    }

    void loadUser()
  }, [])

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      clearTabAuthToken()
      router.push('/login')
      router.refresh()
    }
  }

  const unreadCount = notifications.filter((item) => !item.isRead).length

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      try {
        await api.patch(`/notifications/${notification.id}/read`)
        setNotifications((items) =>
          items.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item
          )
        )
      } catch {
        return
      }
    }
  }

  return (
    <nav className="bg-slate-950 px-6 py-4 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Mail</h1>
          <p className="text-sm text-slate-300">
            {role ? `Signed in as ${role.replace('_', ' ')}` : 'Role-based training workflow with authenticator MFA'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-lg font-medium">
          <Link href="/dashboard" className="text-white hover:text-blue-300">
            Dashboard
          </Link>
          <Link href="/tasks" className="text-white hover:text-blue-300">
            Tasks
          </Link>
          <Link href="/profiles" className="text-white hover:text-blue-300">
            Profiles
          </Link>
          {(role === 'HR' || role === 'TEAM_LEAD') && (
            <Link href="/audit-logs" className="text-white hover:text-blue-300">
              Audit Logs
            </Link>
          )}
          <div className="relative">
            <button
              onClick={() => setShowNotifications((currentValue) => !currentValue)}
              className="relative rounded-full border border-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800"
            >
              Bell
              {unreadCount > 0 ? (
                <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-blue-500 px-2 py-0.5 text-xs font-bold">
                  {unreadCount}
                </span>
              ) : null}
            </button>

            {showNotifications ? (
              <div className="absolute right-0 z-20 mt-3 w-80 rounded-2xl border border-slate-800 bg-white p-3 text-slate-900 shadow-2xl">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold">Notifications</p>
                  <button
                    className="text-xs text-slate-500"
                    onClick={() => setShowNotifications(false)}
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-auto">
                  {notifications.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((notification) => (
                      <button
                        key={notification.id}
                        onClick={() => void handleNotificationClick(notification)}
                        className={`w-full rounded-xl border px-3 py-3 text-left text-sm ${
                          notification.isRead
                            ? 'border-slate-200 bg-slate-50 text-slate-600'
                            : 'border-blue-100 bg-blue-50 text-slate-900'
                        }`}
                      >
                        <p className="font-medium">{notification.message}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(notification.createdAt).toLocaleString()}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
          <button
            onClick={handleLogout}
            className="rounded border border-slate-700 px-3 py-1 text-sm text-white hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}
