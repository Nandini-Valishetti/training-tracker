'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { api } from '@/lib/api'
import { isUnauthorizedError } from '@/lib/auth'
import { AuditLog } from '@/types'

export default function AuditLogsPage() {
  const router = useRouter()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const response = await api.get('/audit-logs')
        setLogs(response.data as AuditLog[])
      } catch (error) {
        if (isUnauthorizedError(error)) {
          router.replace('/login')
          return
        }
        setMessage('Audit logs are available only for HR and Team Leads.')
      } finally {
        setLoading(false)
      }
    }

    void loadLogs()
  }, [router])

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">Audit Logs</h1>
        <p className="mb-6 text-sm text-gray-600">
          Review every important change across profiles, tasks, and feedback.
        </p>

        {message && <p className="mb-4 text-sm font-medium text-blue-700">{message}</p>}

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            Loading audit logs...
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl bg-white shadow">
            <table className="w-full border-collapse">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3 text-left">When</th>
                  <th className="p-3 text-left">Action</th>
                  <th className="p-3 text-left">Entity</th>
                  <th className="p-3 text-left">Actor</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-t">
                    <td className="p-3 text-sm">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3 text-sm font-medium">{log.action}</td>
                    <td className="p-3 text-sm">
                      {log.entityType} ({log.entityId.slice(0, 8)})
                    </td>
                    <td className="p-3 text-sm">
                      {log.actor.name} ({log.actor.role})
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td className="p-6 text-sm text-gray-500" colSpan={4}>
                      No audit logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
