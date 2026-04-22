'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/auth'
import { User } from '@/types'

type Props = {
  developerId?: string
  developers?: Pick<User, 'id' | 'name' | 'role'>[]
  allowInternal: boolean
  onSuccess?: () => void
}

export default function FeedbackForm({
  developerId,
  developers = [],
  allowInternal,
  onSuccess
}: Props) {
  const [selectedDeveloperId, setSelectedDeveloperId] = useState(developerId || developers[0]?.id || '')
  const [content, setContent] = useState('')
  const [type, setType] = useState('EXTERNAL')
  const [message, setMessage] = useState('')
  const selectedDeveloper = developers.find((developer) => developer.id === selectedDeveloperId)
  const canAddInternalForSelected =
    allowInternal && selectedDeveloper?.role !== 'JUNIOR_DEV'
  const selectedType = canAddInternalForSelected ? type : 'EXTERNAL'

  const handleSubmit = async () => {
    try {
      if (!selectedDeveloperId) {
        setMessage('Select a developer before adding feedback.')
        return
      }

      await api.post('/feedback', {
        developerId: selectedDeveloperId,
        content,
        type: selectedType
      })

      setContent('')
      setMessage('Feedback added successfully')
      onSuccess?.()
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Could not add feedback'))
    }
  }
  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-bold">Add Feedback</h3>

      <select
        className="mb-4 w-full rounded border p-3"
        value={selectedDeveloperId}
        onChange={(e) => setSelectedDeveloperId(e.target.value)}
      >
        <option value="">Select developer</option>
        {developers.map((developer) => (
          <option key={developer.id} value={developer.id}>
            {developer.name} ({developer.role.replace('_', ' ')})
          </option>
        ))}
      </select>

      <select
        className="mb-4 w-full rounded border p-3"
        value={selectedType}
        onChange={(e) => setType(e.target.value)}
      >
        <option value="EXTERNAL">External</option>
        {canAddInternalForSelected && <option value="INTERNAL">Internal</option>}
      </select>
      {selectedDeveloper?.role === 'JUNIOR_DEV' ? (
        <p className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Internal feedback is restricted for Junior Developer profiles.
        </p>
      ) : null}

      <textarea
        className="mb-4 w-full rounded border p-3"
        rows={5}
        placeholder="Write feedback"
        value={content}
        onChange={(e) => setContent(e.target.value)}
         />

      <button
        onClick={handleSubmit}
        className="rounded bg-indigo-600 px-4 py-2 text-white"
      >
        Submit Feedback
      </button>

      {message && <p className="mt-3 text-sm text-blue-600">{message}</p>}
    </div>
  )
}
