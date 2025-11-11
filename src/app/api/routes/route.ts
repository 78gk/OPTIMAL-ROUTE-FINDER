import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    if (from && to) {
      // Get routes from specific start to end point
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
          },
          segments: {
            include: {
              location: {
                select: {
                  id: true,
                  name: true,
                  latitude: true,
                  longitude: true
                }
              }
            },
            orderBy: {
              order: 'asc'
            }
          }
        }
      })

      return NextResponse.json(routes)
    } else {
      // Get all active routes
      const routes = await db.route.findMany({
        where: {
          isActive: true
        },
        include: {
          alternatives: {
            where: {
              isActive: true
            }
          },
          _count: {
            select: {
              alternatives: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      })

      return NextResponse.json(routes)
    }
  } catch (error) {
    console.error('Error fetching routes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch routes' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, startPoint, endPoint, distance, baseTime } = body

    // Validate required fields
    if (!name || !startPoint || !endPoint || distance === undefined || baseTime === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: name, startPoint, endPoint, distance, baseTime' },
        { status: 400 }
      )
    }

    // Create new route
    const route = await db.route.create({
      data: {
        name,
        startPoint,
        endPoint,
        distance,
        baseTime
      }
    })

    return NextResponse.json(route, { status: 201 })
  } catch (error) {
    console.error('Error creating route:', error)
    return NextResponse.json(
      { error: 'Failed to create route' },
      { status: 500 }
    )
  }
}