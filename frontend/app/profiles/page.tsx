'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Navbar from '@/components/Navbar'
import AssignTaskModal from '@/components/AssignTaskModal'
import FeedbackForm from '@/components/FeedbackForm'
import ProfileCard from '@/components/ProfileCard'
import { api } from '@/lib/api'
import { isUnauthorizedError } from '@/lib/auth'
import { Role, TrainingStatus, User } from '@/types'

type CurrentUser = {
  id: string
  role: Role
}

type InviteForm = {
  name: string
  email: string
  role: Role
  department: string
}

type EditForm = {
  name: string
  department: string
  role: Role
  trainingStatus: TrainingStatus
  githubUrl: string
  linkedinUrl: string
  photoUrl: string
  skills: string
  notes: string
}

const trainingStatuses: TrainingStatus[] = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'FAILED'
]

const roles: Role[] = ['JUNIOR_DEV', 'SENIOR_DEV', 'TEAM_LEAD', 'HR']

const defaultInviteForm: InviteForm = {
  name: '',
  email: '',
  role: 'JUNIOR_DEV',
  department: 'Engineering'
}

const toEditForm = (profile: User): EditForm => ({
  name: profile.name,
  department: profile.department || '',
  role: profile.role,
  trainingStatus: profile.trainingStatus,
  githubUrl: profile.githubUrl || '',
  linkedinUrl: profile.linkedinUrl || '',
  photoUrl: profile.photoUrl || '',
  skills: profile.skills.join(', '),
  notes: profile.notes || ''
})

const roleLabel = (role: Role) => role.replace('_', ' ')
const statusLabel = (status: TrainingStatus) => status.replace('_', ' ')

function ProfilesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedProfileId = searchParams.get('selected')
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [profiles, setProfiles] = useState<User[]>([])
  const [selectedProfileId, setSelectedProfileId] = useState('')
  const [inviteForm, setInviteForm] = useState<InviteForm>(defaultInviteForm)
  const [editForm, setEditForm] = useState<EditForm | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [inviteLoading, setInviteLoading] = useState(false)
  const [editLoading, setEditLoading] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState('')

  const isHr = currentUser?.role === 'HR'
  const isTeamLead = currentUser?.role === 'TEAM_LEAD'
  const isDeveloper = currentUser?.role === 'JUNIOR_DEV' || currentUser?.role === 'SENIOR_DEV'

  const selectProfile = (profile: User | null) => {
    setSelectedProfileId(profile?.id || '')
    setEditForm(profile ? toEditForm(profile) : null)
  }

  useEffect(() => {
    const loadProfiles = async () => {
      try {
        const meResponse = await api.get('/auth/me')
        const user = meResponse.data.user as CurrentUser
        setCurrentUser(user)

        if (user.role === 'HR' || user.role === 'TEAM_LEAD') {
          const profileResponse = await api.get(
            `/profile/profiles${user.role === 'HR' ? '?includeRemoved=true' : ''}`
          )
          const profileList = profileResponse.data as User[]
          setProfiles(profileList)

          const initialProfile =
            profileList.find((profile) => profile.id === preselectedProfileId) ??
            profileList.find((profile) => !profile.removedAt) ??
            profileList[0] ??
            null

          selectProfile(initialProfile)
        } else {
          const profileResponse = await api.get(`/profile/${user.id}`)
          const profile = profileResponse.data as User
          setProfiles([profile])
          selectProfile(profile)
        }
      } catch (error) {
        if (isUnauthorizedError(error)) {
          router.replace('/login')
          return
        }
        setMessage('Could not load profiles.')
      } finally {
        setLoading(false)
      }
    }

    void loadProfiles()
  }, [preselectedProfileId, router])

  const activeProfiles = useMemo(
    () => profiles.filter((profile) => !profile.removedAt),
    [profiles]
  )

  const removedProfiles = useMemo(
    () => profiles.filter((profile) => profile.removedAt),
    [profiles]
  )

  const developerProfiles = useMemo(
    () =>
      activeProfiles.filter(
        (profile) => profile.role === 'JUNIOR_DEV' || profile.role === 'SENIOR_DEV'
      ),
    [activeProfiles]
  )

  const taskAssignableProfiles = useMemo(
    () =>
      activeProfiles.filter(
        (profile) =>
          profile.role === 'JUNIOR_DEV' ||
          profile.role === 'SENIOR_DEV' ||
          profile.role === 'TEAM_LEAD'
      ),
    [activeProfiles]
  )


  const selectedProfile =
    profiles.find((profile) => profile.id === selectedProfileId) ??
    activeProfiles[0] ??
    null

  const selectedDeveloper =
    selectedProfile &&
    (selectedProfile.role === 'JUNIOR_DEV' || selectedProfile.role === 'SENIOR_DEV') &&
    !selectedProfile.removedAt
      ? selectedProfile
      : null

  const selectedTaskAssignableProfile =
    selectedProfile &&
    (selectedProfile.role === 'JUNIOR_DEV' ||
      selectedProfile.role === 'SENIOR_DEV' ||
      selectedProfile.role === 'TEAM_LEAD') &&
    !selectedProfile.removedAt
      ? selectedProfile
      : null

  const summary = {
    active: activeProfiles.length,
    pendingInvite: activeProfiles.filter((profile) => !profile.inviteAcceptedAt).length,
    removed: removedProfiles.length,
    developers: developerProfiles.length
  }

  const updateInviteField = <K extends keyof InviteForm>(key: K, value: InviteForm[K]) => {
    setInviteForm((currentValue) => ({ ...currentValue, [key]: value }))
  }

  const updateEditField = <K extends keyof EditForm>(key: K, value: EditForm[K]) => {
    setEditForm((currentValue) => (currentValue ? { ...currentValue, [key]: value } : currentValue))
  }

  const syncProfile = (updatedProfile: User) => {
    setProfiles((items) =>
      items.map((profile) => (profile.id === updatedProfile.id ? { ...profile, ...updatedProfile } : profile))
    )
    setSelectedProfileId(updatedProfile.id)
    setEditForm(toEditForm(updatedProfile))
  }

  const handleInvite = async () => {
    setInviteLoading(true)
    try {
      const response = await api.post('/profile/invite', inviteForm)
      const createdProfile = response.data.user as User
      setProfiles((items) => [createdProfile, ...items])
      selectProfile(createdProfile)
      setInviteForm(defaultInviteForm)

      const setupLink = response.data.setupLink as string | undefined
      setMessage(
        setupLink
          ? `${response.data.message} Share this setup link if needed: ${setupLink}`
          : response.data.message
      )
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Could not create the employee invite.'
      )
    } finally {
      setInviteLoading(false)
    }
  }

  const handleSaveEdit = async () => {
    if (!selectedProfile || !editForm) {
      return
    }

    setEditLoading(true)
    try {
      const profilePayload = {
        name: editForm.name,
        githubUrl: editForm.githubUrl,
        linkedinUrl: editForm.linkedinUrl,
        photoUrl: editForm.photoUrl,
        skills: editForm.skills
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        ...(isHr
          ? {
              department: editForm.department,
              notes: editForm.notes
            }
          : {})
      }

      const profileResponse = await api.patch(`/profile/${selectedProfile.id}`, profilePayload)
      let updatedProfile = profileResponse.data as User

      if (isHr && editForm.role !== selectedProfile.role) {
        const roleResponse = await api.patch(`/auth/users/${selectedProfile.id}/role`, {
          role: editForm.role
        })
        updatedProfile = {
          ...updatedProfile,
          role: roleResponse.data.user.role as Role
        }
      }

      if ((isHr || isTeamLead) && editForm.trainingStatus !== selectedProfile.trainingStatus) {
        const statusResponse = await api.patch(`/profile/${selectedProfile.id}/status`, {
          trainingStatus: editForm.trainingStatus
        })
        updatedProfile = {
          ...updatedProfile,
          trainingStatus: statusResponse.data.trainingStatus as TrainingStatus
        }
      }

      syncProfile(updatedProfile)
      setMessage(isDeveloper ? 'Your profile was updated successfully.' : 'Profile updated successfully.')
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Could not update the profile.'
      )
    } finally {
      setEditLoading(false)
    }
  }

  const handleRemove = async (userId: string) => {
    setActionLoadingId(userId)
    try {
      const response = await api.patch(`/profile/${userId}/remove`)
      const updatedProfile = response.data.user as User
      syncProfile(updatedProfile)
      setMessage('Profile removed from the active roster.')
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Could not remove the profile.'
      )
    } finally {
      setActionLoadingId('')
    }
  }

  const handleRestore = async (userId: string) => {
    setActionLoadingId(userId)
    try {
      const response = await api.patch(`/profile/${userId}/restore`)
      const updatedProfile = response.data.user as User
      syncProfile(updatedProfile)
      setMessage('Profile restored successfully.')
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Could not restore the profile.'
      )
    } finally {
      setActionLoadingId('')
    }
  }

  const handleDelete = async (userId: string) => {
    setActionLoadingId(userId)
    try {
      const nextProfiles = profiles.filter((profile) => profile.id !== userId)
      await api.delete(`/profile/${userId}`)
      setProfiles(nextProfiles)
      selectProfile(nextProfiles.find((profile) => !profile.removedAt) ?? null)
      setMessage('Profile deleted permanently.')
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Could not delete the profile.'
      )
    } finally {
      setActionLoadingId('')
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 text-gray-900">
        <Navbar />
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Loading profile management...
          </div>
        </div>
      </main>
    )
  }

  if (isDeveloper && !selectedProfile) {
    return (
      <main className="min-h-screen bg-slate-100 text-gray-900">
        <Navbar />
        <div className="mx-auto max-w-4xl px-6 py-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            Your profile could not be loaded right now.
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#eef5ff_0%,#f7fafc_45%,#eef8f4_100%)] text-gray-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
              {isHr ? 'HR Control Room' : isTeamLead ? 'Team Lead Workspace' : 'Developer Workspace'}
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950">
              {isDeveloper ? 'My Profile' : 'Profile Management'}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
              {isHr
                ? 'Create employee accounts, send invite links, edit profile details, manage training progress, and archive or permanently delete inactive profiles.'
                : isTeamLead
                  ? 'Review every employee profile, update training status, assign tasks, and add role-aware feedback.'
                  : 'Complete your profile details and keep your public links, skills, and training information up to date.'}
            </p>
          </div>

          {message ? (
            <div className="rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm font-medium text-sky-900 shadow-sm">
              {message}
            </div>
          ) : null}
        </div>

        {!isDeveloper ? (
          <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                Active Profiles
              </p>
              <h2 className="mt-3 text-3xl font-black text-slate-950">{summary.active}</h2>
            </div>
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                Pending Setup
              </p>
              <h2 className="mt-3 text-3xl font-black text-slate-950">{summary.pendingInvite}</h2>
            </div>
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                Developers
              </p>
              <h2 className="mt-3 text-3xl font-black text-slate-950">{summary.developers}</h2>
            </div>
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                Archived
              </p>
              <h2 className="mt-3 text-3xl font-black text-slate-950">{summary.removed}</h2>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-6">
            {isHr ? (
              <div className="rounded-[2rem] border border-slate-200/80 bg-white/90 p-6 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
                <h2 className="text-3xl font-black text-slate-950">Create profile invite</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Step 1 of onboarding starts here. HR creates the account and the system sends a secure setup link.
                </p>

                <div className="mt-6 grid gap-4 md:grid-cols-[1fr_1fr_0.8fr_0.8fr_auto]">
                  <input
                    placeholder="Employee name"
                    value={inviteForm.name}
                    onChange={(event) => updateInviteField('name', event.target.value)}
                  />
                  <input
                    type="email"
                    placeholder="developer@example.com"
                    value={inviteForm.email}
                    onChange={(event) => updateInviteField('email', event.target.value)}
                  />
                  <select
                    value={inviteForm.role}
                    onChange={(event) => updateInviteField('role', event.target.value as Role)}
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Department"
                    value={inviteForm.department}
                    onChange={(event) => updateInviteField('department', event.target.value)}
                  />
                  <button
                    onClick={handleInvite}
                    disabled={inviteLoading}
                    className="rounded-2xl bg-[#1d4ed8] px-6 py-3 font-semibold text-white transition hover:bg-[#1e40af] disabled:opacity-60"
                  >
                    {inviteLoading ? 'Sending...' : 'Send Invite'}
                  </button>
                </div>
              </div>
            ) : null}

            {!isDeveloper ? (
              <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/90 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
                <div className="grid grid-cols-[1.1fr_1.35fr_0.9fr_1fr_1.05fr] gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  <span>Name</span>
                  <span>Email</span>
                  <span>Role</span>
                  <span>Status</span>
                  <span>Action</span>
                </div>

                {activeProfiles.length === 0 ? (
                  <div className="px-6 py-8 text-sm text-slate-500">No active employee profiles yet.</div>
                ) : (
                  activeProfiles.map((profile) => {
                    const statusText = profile.inviteAcceptedAt ? 'Active' : 'Invite pending'

                    return (
                      <div
                        key={profile.id}
                        className={`grid grid-cols-[1.1fr_1.35fr_0.9fr_1fr_1.05fr] gap-4 border-b border-slate-100 px-6 py-5 last:border-b-0 ${
                          selectedProfileId === profile.id ? 'bg-sky-50/70' : 'bg-white'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{profile.name}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-slate-400">
                            {statusLabel(profile.trainingStatus)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-700">{profile.email}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {profile.department || 'No department'}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-slate-700">{roleLabel(profile.role)}</p>
                        <div>
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              profile.inviteAcceptedAt
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            onClick={() => selectProfile(profile)}
                          >
                            {isHr ? 'Manage' : 'Open'}
                          </button>
                          {isHr ? (
                            <button
                              className="rounded-2xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                              disabled={actionLoadingId === profile.id}
                              onClick={() => void handleRemove(profile.id)}
                            >
                              {actionLoadingId === profile.id ? 'Removing...' : 'Remove'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            ) : (
              <ProfileCard user={selectedProfile as User} />
            )}

            {isHr ? (
              <div className="rounded-[2rem] border border-slate-200/80 bg-white/90 p-6 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-slate-950">Archived profiles</h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Removed profiles can be restored or deleted permanently.
                    </p>
                  </div>
                  <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600">
                    {removedProfiles.length} archived
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {removedProfiles.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                      No removed profiles.
                    </div>
                  ) : (
                    removedProfiles.map((profile) => (
                      <div
                        key={profile.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-4"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{profile.name}</p>
                          <p className="text-sm text-slate-500">
                            {profile.email} | {roleLabel(profile.role)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                            disabled={actionLoadingId === profile.id}
                            onClick={() => void handleRestore(profile.id)}
                          >
                            Restore
                          </button>
                          <button
                            className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                            disabled={actionLoadingId === profile.id}
                            onClick={() => void handleDelete(profile.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </section>

          <aside className="space-y-6">
            <div
              id="selected-profile"
              className="scroll-mt-24 rounded-[2rem] border border-slate-200/80 bg-[#10213a] p-6 text-white shadow-[0_24px_60px_rgba(16,33,58,0.24)]"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-200">
                {isDeveloper ? 'Edit your profile' : 'Selected profile'}
              </p>
              {selectedProfile && editForm ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <h2 className="text-3xl font-black">{selectedProfile.name}</h2>
                    <p className="mt-2 text-sm leading-7 text-slate-200">{selectedProfile.email}</p>
                    {!selectedProfile.inviteAcceptedAt ? (
                      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
                        Invite pending setup
                      </p>
                    ) : null}
                  </div>

                  <input
                    value={editForm.name}
                    onChange={(event) => updateEditField('name', event.target.value)}
                    placeholder="Full name"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={isTeamLead}
                  />
                  <input
                    value={editForm.githubUrl}
                    onChange={(event) => updateEditField('githubUrl', event.target.value)}
                    placeholder="GitHub URL"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={isTeamLead}
                  />
                  <input
                    value={editForm.linkedinUrl}
                    onChange={(event) => updateEditField('linkedinUrl', event.target.value)}
                    placeholder="LinkedIn URL"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={isTeamLead}
                  />
                  <input
                    value={editForm.photoUrl}
                    onChange={(event) => updateEditField('photoUrl', event.target.value)}
                    placeholder="Profile photo URL"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={isTeamLead}
                  />
                  <input
                    value={editForm.skills}
                    onChange={(event) => updateEditField('skills', event.target.value)}
                    placeholder="Skills (comma separated)"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={isTeamLead}
                  />
                  <input
                    value={editForm.department}
                    onChange={(event) => updateEditField('department', event.target.value)}
                    placeholder="Department"
                    className="border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                    disabled={!isHr}
                  />
                  {isHr ? (
                    <select
                      value={editForm.role}
                      onChange={(event) => updateEditField('role', event.target.value as Role)}
                      className="border-white/10 bg-white/10 text-white"
                    >
                      {roles.map((role) => (
                        <option key={role} value={role} className="text-slate-900">
                          {roleLabel(role)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium text-slate-100">
                      Role: {roleLabel(editForm.role)}
                    </div>
                  )}
                  {(isHr || isTeamLead) ? (
                    <select
                      value={editForm.trainingStatus}
                      onChange={(event) =>
                        updateEditField('trainingStatus', event.target.value as TrainingStatus)
                      }
                      className="border-white/10 bg-white/10 text-white"
                    >
                      {trainingStatuses.map((status) => (
                        <option key={status} value={status} className="text-slate-900">
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium text-slate-100">
                      Training status: {statusLabel(editForm.trainingStatus)}
                    </div>
                  )}
                  {isHr ? (
                    <textarea
                      value={editForm.notes}
                      onChange={(event) => updateEditField('notes', event.target.value)}
                      placeholder="HR notes"
                      rows={4}
                      className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-slate-300"
                    />
                  ) : null}

                  <button
                    onClick={handleSaveEdit}
                    disabled={editLoading}
                    className="w-full rounded-2xl bg-white px-5 py-3 font-semibold text-slate-950 transition hover:bg-slate-100 disabled:opacity-60"
                  >
                    {editLoading
                      ? 'Saving...'
                      : isDeveloper
                        ? 'Save My Profile'
                        : isHr
                          ? 'Save Profile'
                          : 'Save Training Status'}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-300">
                  Select an employee row to edit their profile details.
                </p>
              )}
            </div>

            <div className="rounded-[2rem] border border-slate-200/80 bg-white/90 p-6 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
              <h2 className="text-2xl font-black text-slate-950">
                {isHr ? 'HR permissions' : isTeamLead ? 'Team Lead permissions' : 'Developer permissions'}
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                {isHr ? (
                  <>
                    <li>Create profiles and send invite emails</li>
                    <li>Edit all employee details, roles, and training status</li>
                    <li>Remove profiles from the active roster</li>
                    <li>Restore or permanently delete archived profiles</li>
                  </>
                ) : isTeamLead ? (
                  <>
                    <li>View all employee profiles</li>
                    <li>Update training status</li>
                    <li>Assign tasks and add feedback for developers</li>
                    <li>No role changes, invite creation, or permanent deletion</li>
                  </>
                ) : (
                  <>
                    <li>Edit your own profile only</li>
                    <li>Update public links, skills, and display information</li>
                    <li>View your role and training status</li>
                    <li>No access to other employee profiles</li>
                  </>
                )}
              </ul>
            </div>

            {!isDeveloper && selectedTaskAssignableProfile ? (
              <>
                <AssignTaskModal
                  key={`task-${selectedTaskAssignableProfile.id}`}
                  developerId={selectedTaskAssignableProfile.id}
                  developers={taskAssignableProfiles}
                />
                {selectedDeveloper ? (
                  <FeedbackForm
                    key={`feedback-${selectedDeveloper.id}`}
                    developerId={selectedDeveloper.id}
                    developers={developerProfiles}
                    allowInternal={isHr || isTeamLead}
                  />
                ) : null}
              </>
            ) : null}
          </aside>
        </div>
      </div>
    </main>
  )
}

export default function ProfilesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-700">Loading profiles...</div>}>
      <ProfilesContent />
    </Suspense>
  )
}
