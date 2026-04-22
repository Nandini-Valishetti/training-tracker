type Props = {
  status: string
}

export default function TrainingStatusBadge({ status }: Props) {
  const badgeClasses: Record<string, string> = {
    NOT_STARTED: 'bg-slate-100 text-slate-700',
    IN_PROGRESS: 'bg-amber-100 text-amber-800',
    ON_HOLD: 'bg-orange-100 text-orange-800',
    COMPLETED: 'bg-emerald-100 text-emerald-800',
    FAILED: 'bg-rose-100 text-rose-800'
  }

  return (
    <span
      className={`rounded-full px-3 py-1 text-sm font-semibold ${
        badgeClasses[status] ?? 'bg-blue-100 text-blue-800'
      }`}
    >
      {status}
    </span>
  )
}
