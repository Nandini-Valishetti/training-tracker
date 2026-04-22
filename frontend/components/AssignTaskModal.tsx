'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/auth'
import { User } from '@/types'

type Props = {
  developerId?: string
  developers?: Pick<User, 'id' | 'name' | 'role'>[]
  onSuccess?: () => void
}

export default function AssignTaskModal({ developerId, developers = [], onSuccess }: Props) {
  const [selectedDeveloperId, setSelectedDeveloperId] = useState(developerId || developers[0]?.id || '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [dueDate, setDueDate] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')
  const [message, setMessage] = useState('')

  const handleAssign = async () => {
    try {
      if (!selectedDeveloperId) {
        setMessage('Select a developer before assigning the task.')
        return
      }

      const response = await api.post('/tasks/assign', {
        title,
        description,
        assignedToId: selectedDeveloperId,
        priority,
        dueDate,
        attachmentUrl
      })

      setTitle('')
      setDescription('')
      setPriority('MEDIUM')
      setDueDate('')
      setAttachmentUrl('')
      const emailNotification = response.data.emailNotification as
        | { sent: boolean; recipients?: string[]; error?: string }
        | undefined
      setMessage(
        emailNotification?.sent
          ? `Task assigned successfully. Email sent to ${emailNotification.recipients?.join(', ')}.`
          : `Task assigned successfully, but email was not sent${
              emailNotification?.error ? `: ${emailNotification.error}` : '.'
            }`
      )
      onSuccess?.()
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Task assignment failed'))
    }
  }

  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-bold">Assign Task</h3>

      <div className="space-y-4">
        <select
          className="w-full rounded border p-3"
          value={selectedDeveloperId}
          onChange={(e) => setSelectedDeveloperId(e.target.value)}
        >
          <option value="">Select developer or team lead</option>
          {developers.map((developer) => (
            <option key={developer.id} value={developer.id}>
              {developer.name} ({developer.role.replace('_', ' ')})
            </option>
          ))}
        </select>
        <input
          className="w-full rounded border p-3"
          placeholder="Task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full rounded border p-3"
          rows={4}
          placeholder="Task description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <select
          className="w-full rounded border p-3"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="CRITICAL">CRITICAL</option>
        </select>
<input
          type="date"
          className="w-full rounded border p-3"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <input
          className="w-full rounded border p-3"
          placeholder="Attachment URL (policy, document, ticket, or reference link)"
          value={attachmentUrl}
          onChange={(e) => setAttachmentUrl(e.target.value)}
        />

        <button
          onClick={handleAssign}
          className="rounded bg-green-600 px-4 py-2 text-white"
        >
          Assign Task
        </button>

        {message && <p className="text-sm text-blue-600">{message}</p>}
      </div>
    </div>
  )
}
