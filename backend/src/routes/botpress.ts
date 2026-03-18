import { Router, Request, Response } from 'express'
import { findUserById } from '../db/users.js'
import { authMiddleware } from '../middleware/auth.js'

export const botpressRouter = Router()

// GET /api/botpress/users/:userId - Fetch user from Botpress
botpressRouter.get('/users/:userId', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params

  const dbUser = findUserById(req.userId!)
  if (!dbUser) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  if (!dbUser.bot_id) {
    res.status(400).json({ error: 'Bot ID not configured' })
    return
  }

  try {
    const response = await fetch(`https://api.botpress.cloud/v1/chat/users/${userId}`, {
      headers: {
        Authorization: `Bearer ${dbUser.botpress_pat}`,
        'x-bot-id': dbUser.bot_id,
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      res.status(response.status).json({ error: `Botpress API error: ${errorText}` })
      return
    }

    const data = await response.json()
    res.json(data)
  } catch (error) {
    console.error('Error fetching user from Botpress:', error)
    res.status(500).json({ error: 'Failed to fetch user from Botpress' })
  }
})
