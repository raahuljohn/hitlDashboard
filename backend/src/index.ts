import express from 'express'
import cors from 'cors'
import { authRouter } from './routes/auth.js'
import { botpressRouter } from './routes/botpress.js'

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())

// Routes
app.use('/api/auth', authRouter)
app.use('/api/botpress', botpressRouter)

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 HITL Dashboard Backend running on http://localhost:${PORT}`)
})
