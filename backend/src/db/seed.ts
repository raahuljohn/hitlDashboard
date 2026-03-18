import bcrypt from 'bcrypt'
import { createUser, findUserByUsername } from './users.js'

// Seed script to create a test user
// Run with: npm run seed

const seedUser = {
  username: 'agent1',
  password: 'password123', // Change this in production!
  botpress_pat: '', // Replace with actual PAT
  webhook_id: '', // Replace with actual webhook ID from bot HITL config
  bot_id: '', // Bot ID from Botpress (for fetching user details)
  workspace_member_id: '', // Optional - will be auto-fetched from HITL if empty
}

async function seed() {
  const existing = findUserByUsername(seedUser.username)
  if (existing) {
    console.log(`User "${seedUser.username}" already exists, skipping...`)
    return
  }

  const passwordHash = await bcrypt.hash(seedUser.password, 10)

  const user = createUser({
    username: seedUser.username,
    password_hash: passwordHash,
    botpress_pat: seedUser.botpress_pat,
    webhook_id: seedUser.webhook_id,
    bot_id: seedUser.bot_id,
    workspace_member_id: seedUser.workspace_member_id,
  })

  console.log(`Created user:`, {
    id: user.id,
    username: user.username,
    webhook_id: user.webhook_id,
    bot_id: user.bot_id,
    workspace_member_id: user.workspace_member_id,
  })

  console.log('\n⚠️  Remember to update the credentials in this file with real values!')
}

seed().catch(console.error)
