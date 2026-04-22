type Props = {
  currentRole: string
  allowedRoles: string[]
  children: React.ReactNode
}

export default function RoleGuard({ currentRole, allowedRoles, children }: Props) {
  if (!allowedRoles.includes(currentRole)) return null
  return <>{children}</>
}