import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Mock Telegram bot token - in production, this should come from environment variables
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || 'mock_token'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, telegramId, data } = body

    switch (action) {
      case 'register':
        return await handleUserRegistration(telegramId, data)
      case 'traffic':
        return await handleTrafficRequest(telegramId, data)
      case 'routes':
        return await handleRoutesRequest(telegramId, data)
      case 'incidents':
        return await handleIncidentsRequest(telegramId, data)
      case 'alert':
        return await handleAlertSetup(telegramId, data)
      default:
        return NextResponse.json(
          { error: 'Unknown action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Error in Telegram API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleUserRegistration(telegramId: string, data: any) {
  try {
    const { username, firstName, lastName } = data

    // Check if user already exists
    let user = await db.telegramUser.findUnique({
      where: { telegramId }
    })

    if (user) {
      // Update last active
      user = await db.telegramUser.update({
        where: { telegramId },
        data: {
          lastActive: new Date(),
          isActive: true
        }
      })
    } else {
      // Create new user
      user = await db.telegramUser.create({
        data: {
          telegramId,
          username,
          firstName,
          lastName
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'User registered successfully',
      user
    })
  } catch (error) {
    console.error('Error registering user:', error)
    return NextResponse.json(
      { error: 'Failed to register user' },
      { status: 500 }
    )
  }
}

async function handleTrafficRequest(telegramId: string, data: any) {
  try {
    const { location } = data

    let whereClause: any = {}
    if (location) {
      whereClause.location = {
        name: {
          contains: location,
          mode: 'insensitive'
        }
      }
    }

    // Get latest traffic readings
    const trafficData = await db.trafficReading.findMany({
      where: whereClause,
      include: {
        location: {
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            address: true
          }
        }
      },
      orderBy: {
        timestamp: 'desc'
      },
      take: 10
    })

    // Format for Telegram
    const formattedData = trafficData.map(reading => {
      const congestion = reading.congestionLevel
      let congestionEmoji = '🟢'
      if (congestion >= 80) congestionEmoji = '🔴'
      else if (congestion >= 60) congestionEmoji = '🟠'
      else if (congestion >= 40) congestionEmoji = '🟡'

      return `${congestionEmoji} *${reading.location.name}*\n` +
             `🚗 Speed: ${reading.averageSpeed} km/h\n` +
             `📊 Congestion: ${congestion}%\n` +
             `🕐 Updated: ${new Date(reading.timestamp).toLocaleTimeString()}`
    })

    const message = formattedData.length > 0 
      ? `🚦 *Current Traffic Status*\n\n${formattedData.join('\n\n')}`
      : '🚦 No traffic data available for the specified location.'

    return NextResponse.json({
      success: true,
      message
    })
  } catch (error) {
    console.error('Error fetching traffic data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch traffic data' },
      { status: 500 }
    )
  }
}

async function handleRoutesRequest(telegramId: string, data: any) {
  try {
    const { from, to } = data

    if (!from || !to) {
      return NextResponse.json({
        success: false,
        message: 'Please provide both start and end points: /route [from] [to]'
      })
    }

    // Find routes
    const routes = await db.route.findMany({
      where: {
        isActive: true,
        startPoint: {
          contains: from,
          mode: 'insensitive'
        },
        endPoint: {
          contains: to,
          mode: 'insensitive'
        }
      },
      include: {
        alternatives: {
          where: {
            isActive: true
          },
          orderBy: {
            estimatedTime: 'asc'
          }
        }
      }
    })

    if (routes.length === 0) {
      return NextResponse.json({
        success: true,
        message: `🗺️ No routes found from "${from}" to "${to}".\n\nTry different location names or check spelling.`
      })
    }

    // Format for Telegram
    let message = `🗺️ *Routes from ${from} to ${to}*\n\n`

    routes.forEach((route, index) => {
      message += `🛣️ *Route ${index + 1}: ${route.name}*\n`
      message += `📏 Distance: ${route.distance} km\n`
      message += `⏱️ Normal time: ${route.baseTime} min\n\n`

      if (route.alternatives.length > 0) {
        message += `🔄 *Alternative Routes:*\n`
        route.alternatives.forEach((alt, altIndex) => {
          let trafficEmoji = '🟢'
          if (alt.trafficLevel === 'high') trafficEmoji = '🔴'
          else if (alt.trafficLevel === 'medium') trafficEmoji = '🟡'

          message += `${altIndex + 1}. ${trafficEmoji} ${alt.name}\n`
          message += `   📏 ${alt.distance} km | ⏱️ ${alt.estimatedTime} min\n`
          if (alt.incidents > 0) {
            message += `   ⚠️ ${alt.incidents} incidents\n`
          }
        })
        message += '\n'
      }
    })

    return NextResponse.json({
      success: true,
      message
    })
  } catch (error) {
    console.error('Error fetching routes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch routes' },
      { status: 500 }
    )
  }
}

async function handleIncidentsRequest(telegramId: string, data: any) {
  try {
    const incidents = await db.incident.findMany({
      where: {
        isResolved: false
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            address: true
          }
        }
      },
      orderBy: {
        reportedAt: 'desc'
      },
      take: 10
    })

    if (incidents.length === 0) {
      return NextResponse.json({
        success: true,
        message: '✅ No active incidents reported.'
      })
    }

    // Format for Telegram
    let message = '⚠️ *Active Traffic Incidents*\n\n'

    incidents.forEach((incident, index) => {
      let severityEmoji = '🟡'
      if (incident.severity === 'CRITICAL') severityEmoji = '🔴'
      else if (incident.severity === 'HIGH') severityEmoji = '🟠'
      else if (incident.severity === 'LOW') severityEmoji = '🟢'

      message += `${index + 1}. ${severityEmoji} *${incident.type.replace('_', ' ')}*\n`
      message += `📍 ${incident.location.name}\n`
      message += `📝 ${incident.description}\n`
      message += `🕐 Reported: ${new Date(incident.reportedAt).toLocaleString()}\n\n`
    })

    return NextResponse.json({
      success: true,
      message
    })
  } catch (error) {
    console.error('Error fetching incidents:', error)
    return NextResponse.json(
      { error: 'Failed to fetch incidents' },
      { status: 500 }
    )
  }
}

async function handleAlertSetup(telegramId: string, data: any) {
  try {
    const { locationId, alertType } = data

    // Check if user exists
    const user = await db.telegramUser.findUnique({
      where: { telegramId }
    })

    if (!user) {
      return NextResponse.json({
        success: false,
        message: 'Please register first using /start'
      })
    }

    // Create alert
    const alert = await db.userAlert.create({
      data: {
        userId: user.id,
        locationId,
        alertType
      }
    })

    return NextResponse.json({
      success: true,
      message: '🔔 Alert set successfully! You will receive notifications for traffic updates.'
    })
  } catch (error) {
    console.error('Error setting up alert:', error)
    return NextResponse.json(
      { error: 'Failed to set up alert' },
      { status: 500 }
    )
  }
}

// GET endpoint for bot status
export async function GET() {
  try {
    const userCount = await db.telegramUser.count({
      where: { isActive: true }
    })

    const alertCount = await db.userAlert.count({
      where: { isActive: true }
    })

    return NextResponse.json({
      botStatus: 'online',
      telegramBotToken: TELEGRAM_BOT_TOKEN ? 'configured' : 'not_configured',
      activeUsers: userCount,
      activeAlerts: alertCount,
      commands: [
        '/start - Register with the bot',
        '/traffic [location] - Get traffic status',
        '/route [from] [to] - Get alternative routes',
        '/incidents - View active incidents',
        '/alert [location] - Set up traffic alerts'
      ]
    })
  } catch (error) {
    console.error('Error getting bot status:', error)
    return NextResponse.json(
      { error: 'Failed to get bot status' },
      { status: 500 }
    )
  }
}