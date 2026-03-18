import { Router, Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { findUserByUsername, findUserById } from '../db/users.js'
import { authMiddleware, signToken } from '../middleware/auth.js'

export const authRouter = Router()

// POST /api/auth/login
authRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' })
    return
  }

  const user = findUserByUsername(username)

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const passwordValid = await bcrypt.compare(password, user.password_hash)

  if (!passwordValid) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const token = signToken(user.id)

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      webhookId: user.webhook_id,
    },
  })
})

// POST /api/auth/logout
authRouter.post('/logout', authMiddleware, (_req: Request, res: Response): void => {
  // With JWT, logout is handled client-side by deleting the token
  // This endpoint exists for API completeness
  res.json({ success: true })
})

// GET /api/auth/me
authRouter.get('/me', authMiddleware, (req: Request, res: Response): void => {
  const user = findUserById(req.userId!)

  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  res.json({
    user: {
      id: user.id,
      username: user.username,
    },
    botpressPat: user.botpress_pat,
    webhookId: user.webhook_id,
    botId: user.bot_id,
    workspaceMemberId: user.workspace_member_id,
  })
})
