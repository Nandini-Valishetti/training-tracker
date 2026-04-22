import { Feedback } from '@/types'

type Props = {
  feedbackList: Feedback[]
  userRole: string
}

export default function FeedbackSection({ feedbackList, userRole }: Props) {
  const canViewInternal = userRole === 'HR' || userRole === 'TEAM_LEAD'
  const externalFeedback = feedbackList.filter((feedback) => feedback.type === 'EXTERNAL')
  const internalFeedback = canViewInternal
    ? feedbackList.filter((feedback) => feedback.type === 'INTERNAL')
    : []

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-xl font-bold">External Feedback</h3>
        <div className="space-y-3">
          {externalFeedback.length === 0 ? (
            <div className="rounded border border-dashed bg-white p-4 text-gray-500">
              No external feedback yet.
            </div>
          ) : (
            externalFeedback.map((feedback) => (
              <div key={feedback.id} className="rounded border bg-white p-4">
                <p>{feedback.content}</p>
                <p className="mt-2 text-sm text-gray-500">By: {feedback.author?.name || 'Unknown'}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {canViewInternal && (
        <div>
          <h3 className="mb-3 text-xl font-bold">Internal Feedback</h3>
          <div className="space-y-3">
            {internalFeedback.length === 0 ? (
              <div className="rounded border border-dashed bg-yellow-50 p-4 text-gray-600">
                No internal feedback yet.
              </div>
            ) : (
              internalFeedback.map((feedback) => (
                <div key={feedback.id} className="rounded border bg-yellow-50 p-4">
                  <p>{feedback.content}</p>
                  <p className="mt-2 text-sm text-gray-500">By: {feedback.author?.name || 'Unknown'}</p>
                </div>
              ))
            )}
             </div>
        </div>
      )}
    </div>
  )
}
