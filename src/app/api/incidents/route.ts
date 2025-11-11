import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const incidents = await db.incident.findMany({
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
      take: 20 // Limit to recent incidents
    })

    return NextResponse.json(incidents)
  } catch (error) {
    console.error('Error fetching incidents:', error)
    return NextResponse.json(
      { error: 'Failed to fetch incidents' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { locationId, type, severity, description } = body

    // Validate required fields
    if (!locationId || !type || !severity || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: locationId, type, severity, description' },
        { status: 400 }
      )
    }

    // Validate enum values
    const validTypes = ['ACCIDENT', 'CONSTRUCTION', 'WEATHER', 'SPECIAL_EVENT', 'ROAD_CLOSURE', 'HEAVY_TRAFFIC', 'VEHICLE_BREAKDOWN']
    const validSeverities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid incident type' },
        { status: 400 }
      )
    }

    if (!validSeverities.includes(severity)) {
      return NextResponse.json(
        { error: 'Invalid severity level' },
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

    // Create new incident
    const incident = await db.incident.create({
      data: {
        locationId,
        type,
        severity,
        description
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

    return NextResponse.json(incident, { status: 201 })
  } catch (error) {
    console.error('Error creating incident:', error)
    return NextResponse.json(
      { error: 'Failed to create incident' },
      { status: 500 }
    )
  }
}