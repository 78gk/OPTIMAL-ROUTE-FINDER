import { db } from '../src/lib/db'

const addisAbabaLocations = [
  {
    name: 'Bole Road',
    latitude: 9.0202,
    longitude: 38.7464,
    address: 'Bole Road, Addis Ababa'
  },
  {
    name: 'Mekelle Avenue',
    latitude: 9.0247,
    longitude: 38.7468,
    address: 'Mekelle Avenue, Addis Ababa'
  },
  {
    name: 'Congo Street',
    latitude: 9.0192,
    longitude: 38.7512,
    address: 'Congo Street, Addis Ababa'
  },
  {
    name: 'Ethiopia Road',
    latitude: 9.0278,
    longitude: 38.7445,
    address: 'Ethiopia Road, Addis Ababa'
  },
  {
    name: 'Bambis Supermarket Area',
    latitude: 9.0225,
    longitude: 38.7489,
    address: 'Near Bambis Supermarket, Addis Ababa'
  },
  {
    name: 'Meskel Square',
    latitude: 9.0172,
    longitude: 38.7479,
    address: 'Meskel Square, Addis Ababa'
  },
  {
    name: 'Piassa Area',
    latitude: 9.0344,
    longitude: 38.7428,
    address: 'Piassa, Addis Ababa'
  },
  {
    name: 'Kazanchis Area',
    latitude: 9.0156,
    longitude: 38.7534,
    address: 'Kazanchis, Addis Ababa'
  }
]

const sampleRoutes = [
  {
    name: 'Bole to Meskel Square',
    startPoint: 'Bole Road',
    endPoint: 'Meskel Square',
    distance: 3.5,
    baseTime: 12
  },
  {
    name: 'Piassa to Bole',
    startPoint: 'Piassa Area',
    endPoint: 'Bole Road',
    distance: 5.2,
    baseTime: 18
  },
  {
    name: 'Kazanchis to Mekelle Avenue',
    startPoint: 'Kazanchis Area',
    endPoint: 'Mekelle Avenue',
    distance: 2.8,
    baseTime: 10
  }
]

const sampleIncidents = [
  {
    type: 'ACCIDENT',
    severity: 'HIGH',
    description: 'Minor collision at Bole Road intersection',
    locationName: 'Bole Road'
  },
  {
    type: 'CONSTRUCTION',
    severity: 'MEDIUM',
    description: 'Road construction causing lane reduction',
    locationName: 'Congo Street'
  },
  {
    type: 'HEAVY_TRAFFIC',
    severity: 'LOW',
    description: 'Rush hour traffic congestion',
    locationName: 'Ethiopia Road'
  }
]

async function seed() {
  console.log('🌱 Starting database seeding...')

  try {
    // Create traffic locations
    console.log('📍 Creating traffic locations...')
    const createdLocations = []
    for (const location of addisAbabaLocations) {
      const created = await db.trafficLocation.create({
        data: location
      })
      createdLocations.push(created)
      console.log(`✅ Created location: ${created.name}`)
    }

    // Create initial traffic readings
    console.log('📊 Creating initial traffic readings...')
    for (const location of createdLocations) {
      // Generate random traffic data
      const congestionLevel = Math.floor(Math.random() * 80) + 10 // 10-90%
      const averageSpeed = Math.max(10, 80 - congestionLevel) // Speed inversely related to congestion
      const vehicleCount = Math.floor(Math.random() * 100) + 20

      await db.trafficReading.create({
        data: {
          locationId: location.id,
          congestionLevel,
          averageSpeed,
          vehicleCount,
          weatherCondition: ['sunny', 'cloudy', 'rainy'][Math.floor(Math.random() * 3)]
        }
      })
      console.log(`📈 Created traffic reading for: ${location.name}`)
    }

    // Create routes
    console.log('🛣️ Creating routes...')
    const createdRoutes = []
    for (const route of sampleRoutes) {
      const created = await db.route.create({
        data: route
      })
      createdRoutes.push(created)
      console.log(`✅ Created route: ${created.name}`)
    }

    // Create route alternatives
    console.log('🔄 Creating route alternatives...')
    for (const route of createdRoutes) {
      for (let i = 0; i < 2; i++) {
        const trafficLevel = ['low', 'medium', 'high'][Math.floor(Math.random() * 3)]
        const incidents = Math.floor(Math.random() * 3)
        
        await db.routeAlternative.create({
          data: {
            routeId: route.id,
            name: `Alternative ${i + 1} via ${['Bole', 'Mekelle', 'Congo'][Math.floor(Math.random() * 3)]}`,
            distance: route.distance + (Math.random() * 2 - 1), // ±1km variation
            estimatedTime: route.baseTime + Math.floor(Math.random() * 10) - 5, // ±5min variation
            trafficLevel,
            incidents
          }
        })
      }
      console.log(`🔄 Created alternatives for: ${route.name}`)
    }

    // Create incidents
    console.log('⚠️ Creating incidents...')
    for (const incident of sampleIncidents) {
      const location = createdLocations.find(loc => loc.name === incident.locationName)
      if (location) {
        await db.incident.create({
          data: {
            locationId: location.id,
            type: incident.type as any,
            severity: incident.severity as any,
            description: incident.description
          }
        })
        console.log(`⚠️ Created incident: ${incident.type} at ${incident.locationName}`)
      }
    }

    // Create sample Telegram user
    console.log('🤖 Creating sample Telegram user...')
    const telegramUser = await db.telegramUser.create({
      data: {
        telegramId: '123456789',
        username: 'sample_user',
        firstName: 'Sample',
        lastName: 'User'
      }
    })
    console.log(`✅ Created Telegram user: ${telegramUser.username}`)

    // Create sample user alert
    console.log('🔔 Creating sample user alert...')
    await db.userAlert.create({
      data: {
        userId: telegramUser.id,
        locationId: createdLocations[0].id,
        alertType: 'TRAFFIC_UPDATE'
      }
    })
    console.log('🔔 Created sample user alert')

    console.log('🎉 Database seeding completed successfully!')
    
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    throw error
  }
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })