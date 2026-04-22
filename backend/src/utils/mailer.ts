import nodemailer from 'nodemailer'

const requiredMailEnv = ['SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'] as const

const getMissingMailEnv = () =>
  requiredMailEnv.filter((key) => !process.env[key])

const createTransporter = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  })

export const isMailConfigured = () => getMissingMailEnv().length === 0

export const sendInviteEmail = async ({
  email,
  name,
  role,
  setupLink
}: {
  email: string
  name: string
  role: string
  setupLink: string
}) => {
  const missingEnv = getMissingMailEnv()

  if (missingEnv.length > 0) {
    throw new Error(`Mail configuration missing: ${missingEnv.join(', ')}`)
  }

  const transporter = createTransporter()

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'You have been invited to Mail',
    text: `Hello ${name}, you have been invited to Mail as ${role}. Complete your setup here: ${setupLink}`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:24px;background:#f4f7fb;color:#14213d">
        <div style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #d7e3f1">
          <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#4f6d8c">Mail</p>
          <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2">Your employee profile is ready</h1>
          <p style="margin:0 0 20px;font-size:16px;line-height:1.6">Hello ${name}, HR invited you to join Mail as <strong>${role}</strong>.</p>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4f5d75">Click the secure setup link below to create your password and complete your profile.</p>
          <a href="${setupLink}" style="display:inline-block;padding:14px 20px;border-radius:14px;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:700">Complete account setup</a>
          <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#64748b">If the button does not work, paste this link into your browser:<br />${setupLink}</p>
        </div>
      </div>
    `
  })
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

const formatDate = (date?: Date | string | null) => {
  if (!date) {
    return 'No due date'
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(new Date(date))
}

const formatRole = (role: string) => role.replace('_', ' ')

const assertMailConfigured = () => {
  const missingEnv = getMissingMailEnv()

  if (missingEnv.length > 0) {
    throw new Error(`Mail configuration missing: ${missingEnv.join(', ')}`)
  }
}

export const sendTaskAssignedEmail = async ({
  email,
  name,
  assignedByName,
  title,
  description,
  priority,
  dueDate,
  attachmentUrl
}: {
  email: string
  name: string
  assignedByName: string
  title: string
  description: string
  priority: string
  dueDate?: Date | string | null
  attachmentUrl?: string | null
}) => {
  assertMailConfigured()

  const transporter = createTransporter()
  const dueDateText = formatDate(dueDate)
  const attachmentText = attachmentUrl ? `\nAttachment: ${attachmentUrl}` : ''

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: `New task assigned: ${title}`,
    text: `Hello ${name},

${assignedByName} assigned you a new task.

Task: ${title}
Priority: ${priority}
Due date: ${dueDateText}

${description}${attachmentText}`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:24px;background:#f4f7fb;color:#14213d">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #d7e3f1">
          <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#4f6d8c">Training Tracker</p>
          <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">New task assigned</h1>
          <p style="margin:0 0 18px;font-size:16px;line-height:1.6">Hello ${escapeHtml(name)}, ${escapeHtml(assignedByName)} assigned you a new task.</p>
          <div style="border-radius:16px;background:#f8fafc;padding:18px;border:1px solid #e2e8f0">
            <h2 style="margin:0 0 10px;font-size:20px">${escapeHtml(title)}</h2>
            <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#475569">${escapeHtml(description)}</p>
            <p style="margin:0;font-size:14px;color:#334155"><strong>Priority:</strong> ${escapeHtml(priority)}</p>
            <p style="margin:6px 0 0;font-size:14px;color:#334155"><strong>Due date:</strong> ${escapeHtml(dueDateText)}</p>
            ${
              attachmentUrl
                ? `<p style="margin:12px 0 0;font-size:14px"><a href="${escapeHtml(attachmentUrl)}" style="color:#1d4ed8;font-weight:700">Open attachment</a></p>`
                : ''
            }
          </div>
        </div>
      </div>
    `
  })
}

export const sendTaskCompletedEmail = async ({
  recipients,
  completedByName,
  completedByRole,
  title,
  priority,
  dueDate
}: {
  recipients: { email: string; name: string }[]
  completedByName: string
  completedByRole: string
  title: string
  priority: string
  dueDate?: Date | string | null
}) => {
  assertMailConfigured()

  if (recipients.length === 0) {
    return
  }

  const transporter = createTransporter()
  const dueDateText = formatDate(dueDate)

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: recipients.map((recipient) => recipient.email),
    subject: `Task completed: ${title}`,
    text: `${completedByName} (${formatRole(completedByRole)}) completed the task "${title}".

Priority: ${priority}
Due date: ${dueDateText}`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:24px;background:#f4f7fb;color:#14213d">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #d7e3f1">
          <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#4f6d8c">Training Tracker</p>
          <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">Task completed</h1>
          <p style="margin:0 0 18px;font-size:16px;line-height:1.6">${escapeHtml(completedByName)} (${escapeHtml(formatRole(completedByRole))}) completed a task.</p>
          <div style="border-radius:16px;background:#f8fafc;padding:18px;border:1px solid #e2e8f0">
            <h2 style="margin:0 0 10px;font-size:20px">${escapeHtml(title)}</h2>
            <p style="margin:0;font-size:14px;color:#334155"><strong>Priority:</strong> ${escapeHtml(priority)}</p>
            <p style="margin:6px 0 0;font-size:14px;color:#334155"><strong>Due date:</strong> ${escapeHtml(dueDateText)}</p>
          </div>
        </div>
      </div>
    `
  })
}
