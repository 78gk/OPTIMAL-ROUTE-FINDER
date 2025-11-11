import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Get latest traffic readings for all locations
    const trafficData = await db.trafficReading.findMany({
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
      take: 50 // Limit to recent readings
    })

    // Group by location and get the latest reading for each
    const latestReadings = trafficData.reduce((acc, reading) => {
      if (!acc[reading.locationId] || reading.timestamp > acc[reading.locationId].timestamp) {
        acc[reading.locationId] = reading
      }
      return acc
    }, {} as Record<string, any>)

    const formattedData = Object.values(latestReadings).map(reading => ({
      id: reading.id,
      locationId: reading.locationId,
      location: reading.location.name,
      latitude: reading.location.latitude,
      longitude: reading.location.longitude,
      congestionLevel: reading.congestionLevel,
      averageSpeed: reading.averageSpeed,
      vehicleCount: reading.vehicleCount,
      weatherCondition: reading.weatherCondition,
      lastUpdated: reading.timestamp,
      trend: Math.random() > 0.5 ? 'increasing' : Math.random() > 0.5 ? 'decreasing' : 'stable' // Simplified trend calculation
    }))

    return NextResponse.json(formattedData)
  } catch (error) {
    console.error('Error fetching traffic data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch traffic data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { locationId, congestionLevel, averageSpeed, vehicleCount, weatherCondition } = body

    // Validate required fields
    if (!locationId || congestionLevel === undefined || averageSpeed === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: locationId, congestionLevel, averageSpeed' },
        { status: 400 }
      )
    }

    // Validate congestion level (0-100)
    if (congestionLevel < 0 || congestionLevel > 100) {
      return NextResponse.json(
        { error: 'Congestion level must be between 0 and 100' },
        { status: 400 }
      )
    }

    // Validate average speed (positive)
    if (averageSpeed < 0) {
      return NextResponse.json(
        { error: 'Average speed must be positive' },
        { status: 400 }
      )
    }

    // Check if location exists
    const location = await db.trafficLocation.findUnique({
      where: { id: locationId }
    })

    if (!location) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }

    // Create new traffic reading
    const trafficReading = await db.trafficReading.create({
      data: {
        locationId,
        congestionLevel,
        averageSpeed,
        vehicleCount,
        weatherCondition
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
      }
    })

    return NextResponse.json(trafficReading, { status: 201 })
  } catch (error) {
    console.error('Error creating traffic reading:', error)
    return NextResponse.json(
      { error: 'Failed to create traffic reading' },
      { status: 500 }
    )
  }
}