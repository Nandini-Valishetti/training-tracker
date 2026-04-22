'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import TaskTable from '@/components/TaskTable'
import { api } from '@/lib/api'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/auth'
import { Role, Task, TaskStatus } from '@/types'

type CurrentUser = {
  id: string
  role: Role
}

export default function TasksPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const loadTasks = useCallback(async () => {
    try {
      const meResponse = await api.get('/auth/me')
      setCurrentUser(meResponse.data.user as CurrentUser)

      const response = await api.get('/tasks')
      setTasks(response.data as Task[])
    } catch (error) {
      if (isUnauthorizedError(error)) {
        router.replace('/login')
        return
      }
      setMessage('Could not load tasks.')
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTasks()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadTasks])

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
      console.error(error)
      setMessage(getApiErrorMessage(error, 'Task status update failed for this workflow step.'))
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

  const pendingReview = tasks.filter((task) => task.status === 'SUBMITTED').length
  const overdue = tasks.filter((task) => {
    if (!task.dueDate || task.status === 'COMPLETED') {
      return false
    }

    return new Date(task.dueDate) < new Date()
  }).length

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Tasks</h1>
            <p className="text-sm text-gray-600">
              {currentUser?.role === 'HR' || currentUser?.role === 'TEAM_LEAD'
                ? 'Track review queues and developer progress across the team.'
                : 'Update your training tasks through the approved workflow.'}
            </p>
          </div>
          {message && <p className="text-sm font-medium text-blue-700">{message}</p>}
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Total Tasks</p>
            <h2 className="text-2xl font-bold">{tasks.length}</h2>
          </div>
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Pending Review</p>
            <h2 className="text-2xl font-bold">{pendingReview}</h2>
          </div>
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Overdue</p>
            <h2 className="text-2xl font-bold">{overdue}</h2>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            Loading tasks...
          </div>
        ) : (
          <TaskTable
            tasks={tasks}
            currentUserRole={currentUser?.role}
            onStatusChange={handleStatusChange}
            onDelete={
              currentUser?.role === 'HR' || currentUser?.role === 'TEAM_LEAD'
                ? handleDeleteTask
                : undefined
            }
          />
        )}
      </div>
    </main>
  )
}
