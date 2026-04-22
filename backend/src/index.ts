import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import cookieParser from 'cookie-parser'

import authRoutes from './routes/auth.routes.js'
import profileRoutes from './routes/profile.routes.js'
import taskRoutes from './routes/task.routes.js'
import feedbackRoutes from './routes/feedback.routes.js'
import notificationRoutes from './routes/notification.routes.js'
import auditRoutes from './routes/audit.routes.js'

dotenv.config()

const app = express()
const allowedOrigins = new Set(
  [
    process.env.FRONTEND_URL,
    ...(process.env.FRONTEND_URLS?.split(',') ?? []),
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3001'
  ].filter(Boolean)
)

app.use(express.json())
app.use(cookieParser())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true)
        return
      }

      callback(new Error(`CORS blocked origin: ${origin}`))
    },
    credentials: true
  })
)

app.get('/', (_req, res) => {
  res.send('Training Tracker Backend Running')
})

app.use('/api/auth', authRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/feedback', feedbackRoutes)
app.use('/api/audit-logs', auditRoutes)

const port = Number(process.env.PORT) || 4000

app.listen(port, () => {
  console.log(`Server running on port ${port}`)
})
