import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

interface TelegramUpdate {
  update_id: number
  message?: {
    message_id: number
    from: {
      id: number
      first_name: string
      last_name?: string
      username?: string
    }
    chat: {
      id: number
      type: string
    }
    text: string
  }
  callback_query?: {
    id: string
    from: {
      id: number
      first_name: string
      last_name?: string
      username?: string
    }
    message: {
      message_id: number
      chat: {
        id: number
        type: string
      }
      text: string
    }
    data: string
  }
}

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || 'mock_token'
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`

async function sendMessage(chatId: number, text: string, parseMode: 'HTML' | 'Markdown' = 'Markdown') {
  const url = `${TELEGRAM_API_URL}/sendMessage`
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode,
      }),
    })

    if (!response.ok) {
      console.error('Failed to send Telegram message:', await response.text())
    }
  } catch (error) {
    console.error('Error sending Telegram message:', error)
  }
}

async function handleStartCommand(chatId: number, user: any) {
  // Register or update user
  try {
    await db.telegramUser.upsert({
      where: { telegramId: user.id.toString() },
      update: {
        lastActive: new Date(),
        isActive: true
      },
      create: {
        telegramId: user.id.toString(),
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name
      }
    })
  } catch (error) {
    console.error('Error registering user:', error)
  }

  const welcomeMessage = `🚦 *Welcome to Addis Ababa Traffic Predictor!*

I'm your personal traffic assistant for Addis Ababa. Here's what I can help you with:

📍 *Available Commands:*
• /traffic [location] - Get current traffic status
• /route [from] [to] - Find alternative routes
• /incidents - View active traffic incidents
• /alert [location] - Set up traffic alerts
• /help - Show this help message

🗺️ *Example Usage:*
• /traffic Bole
• /route Bole Meskel
• /alert Piassa

Let's help you navigate Addis Ababa traffic better! 🚗`

  await sendMessage(chatId, welcomeMessage)
}

async function handleTrafficCommand(chatId: number, text: string) {
  const parts = text.split(' ')
  const location = parts.slice(1).join(' ').trim()

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'traffic',
        telegramId: chatId.toString(),
        data: { location }
      })
    })

    if (response.ok) {
      const result = await response.json()
      await sendMessage(chatId, result.message)
    } else {
      await sendMessage(chatId, '❌ Sorry, I couldn\'t fetch traffic data right now. Please try again later.')
    }
  } catch (error) {
    console.error('Error handling traffic command:', error)
    await sendMessage(chatId, '❌ Sorry, I encountered an error. Please try again later.')
  }
}

async function handleRouteCommand(chatId: number, text: string) {
  const parts = text.split(' ')
  const from = parts[1]
  const to = parts[2]

  if (!from || !to) {
    await sendMessage(chatId, '📍 Please provide both start and end points:\n\n`/route [from] [to]`\n\nExample: `/route Bole Meskel`')
    return
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'routes',
        telegramId: chatId.toString(),
        data: { from, to }
      })
    })

    if (response.ok) {
      const result = await response.json()
      await sendMessage(chatId, result.message)
    } else {
      await sendMessage(chatId, '❌ Sorry, I couldn\'t fetch route data right now. Please try again later.')
    }
  } catch (error) {
    console.error('Error handling route command:', error)
    await sendMessage(chatId, '❌ Sorry, I encountered an error. Please try again later.')
  }
}

async function handleIncidentsCommand(chatId: number) {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'incidents',
        telegramId: chatId.toString(),
        data: {}
      })
    })

    if (response.ok) {
      const result = await response.json()
      await sendMessage(chatId, result.message)
    } else {
      await sendMessage(chatId, '❌ Sorry, I couldn\'t fetch incident data right now. Please try again later.')
    }
  } catch (error) {
    console.error('Error handling incidents command:', error)
    await sendMessage(chatId, '❌ Sorry, I encountered an error. Please try again later.')
  }
}

async function handleAlertCommand(chatId: number, text: string) {
  const parts = text.split(' ')
  const location = parts.slice(1).join(' ').trim()

  if (!location) {
    await sendMessage(chatId, '📍 Please specify a location for alerts:\n\n`/alert [location]`\n\nExample: `/alert Bole`')
    return
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'alert',
        telegramId: chatId.toString(),
        data: { location }
      })
    })

    if (response.ok) {
      const result = await response.json()
      await sendMessage(chatId, result.message)
    } else {
      await sendMessage(chatId, '❌ Sorry, I couldn\'t set up the alert right now. Please try again later.')
    }
  } catch (error) {
    console.error('Error handling alert command:', error)
    await sendMessage(chatId, '❌ Sorry, I encountered an error. Please try again later.')
  }
}

async function handleHelpCommand(chatId: number) {
  const helpMessage = `🚦 *Addis Ababa Traffic Bot Help*

📍 *Available Commands:*

🚗 *Traffic Information*
• \`/traffic [location]\` - Get current traffic status
  Example: \`/traffic Bole\`

🗺️ *Route Planning*
• \`/route [from] [to]\` - Find alternative routes
  Example: \`/route Bole Meskel\`

⚠️ *Incidents & Alerts*
• \`/incidents\` - View active traffic incidents
• \`/alert [location]\` - Set up traffic alerts
  Example: \`/alert Piassa\`

ℹ️ *Other Commands*
• \`/start\` - Register with the bot
• \`/help\` - Show this help message

💡 *Tips:*
• You can use partial location names (e.g., "Bole" instead of "Bole Road")
• Traffic data is updated in real-time
• Set up alerts to get notified about traffic changes

Need more help? Contact support! 📞`

  await sendMessage(chatId, helpMessage)
}

async function handleUnknownCommand(chatId: number, command: string) {
  await sendMessage(chatId, `❓ Unknown command: \`${command}\`\n\nUse \`/help\` to see available commands.`)
}

export async function POST(request: NextRequest) {
  try {
    const update: TelegramUpdate = await request.json()

    if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN === 'mock_token') {
      console.log('Mock mode: Telegram bot token not configured')
      return NextResponse.json({ status: 'mock_mode' })
    }

    // Handle message updates
    if (update.message) {
      const { message } = update
      const { text, chat, from } = message
      const chatId = chat.id

      console.log(`Received message from ${from.first_name}: ${text}`)

      // Update user last activity
      try {
        await db.telegramUser.update({
          where: { telegramId: from.id.toString() },
          data: { lastActive: new Date() }
        })
      } catch (error) {
        // User might not exist, that's okay
      }

      // Handle commands
      if (text.startsWith('/')) {
        const [command] = text.split(' ')

        switch (command) {
          case '/start':
            await handleStartCommand(chatId, from)
            break
          case '/traffic':
            await handleTrafficCommand(chatId, text)
            break
          case '/route':
            await handleRouteCommand(chatId, text)
            break
          case '/incidents':
            await handleIncidentsCommand(chatId)
            break
          case '/alert':
            await handleAlertCommand(chatId, text)
            break
          case '/help':
            await handleHelpCommand(chatId)
            break
          default:
            await handleUnknownCommand(chatId, command)
        }
      } else {
        // Handle non-command messages
        await sendMessage(chatId, '👋 Hi! Use \`/help\` to see available commands.')
      }
    }

    // Handle callback queries (for inline keyboards)
    if (update.callback_query) {
      const { callback_query } = update
      const { data, message, from } = callback_query
      const chatId = message.chat.id

      console.log(`Received callback from ${from.first_name}: ${data}`)

      // Handle callback data
      // This would be used for interactive buttons in the future
      await sendMessage(chatId, `🔄 Processing your request: ${data}`)
    }

    return NextResponse.json({ status: 'ok' })
  } catch (error) {
    console.error('Error handling Telegram webhook:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint for webhook verification
export async function GET() {
  return NextResponse.json({
    status: 'Telegram webhook is running',
    botToken: TELEGRAM_BOT_TOKEN ? 'configured' : 'not_configured',
    webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/telegram/webhook`
  })
}