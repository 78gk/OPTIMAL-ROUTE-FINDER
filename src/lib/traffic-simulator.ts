import { db } from './db'

interface TrafficSimulationConfig {
  updateInterval: number // milliseconds
  congestionVariation: number // 0-1, how much congestion can change
  incidentProbability: number // 0-1, probability of new incident per update
  weatherChangeProbability: number // 0-1, probability of weather change
}

class TrafficSimulator {
  private config: TrafficSimulationConfig
  private intervalId: NodeJS.Timeout | null = null
  private isRunning = false

  constructor(config: TrafficSimulationConfig = {
    updateInterval: 30000, // 30 seconds
    congestionVariation: 0.2,
    incidentProbability: 0.05,
    weatherChangeProbability: 0.1
  }) {
    this.config = config
  }

  async start() {
    if (this.isRunning) {
      console.log('Traffic simulator is already running')
      return
    }

    console.log('🚦 Starting traffic simulator...')
    this.isRunning = true

    // Initial update
    await this.updateTrafficData()

    // Set up interval for regular updates
    this.intervalId = setInterval(async () => {
      try {
        await this.updateTrafficData()
      } catch (error) {
        console.error('Error in traffic simulation update:', error)
      }
    }, this.config.updateInterval)
  }

  async stop() {
    if (!this.isRunning) {
      console.log('Traffic simulator is not running')
      return
    }

    console.log('🛑 Stopping traffic simulator...')
    this.isRunning = false

    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private async updateTrafficData() {
    console.log('📊 Updating traffic data...')

    try {
      // Get all active locations
      const locations = await db.trafficLocation.findMany({
        where: { isActive: true },
        include: {
          trafficReadings: {
            orderBy: { timestamp: 'desc' },
            take: 1
          }
        }
      })

      for (const location of locations) {
        await this.updateLocationTraffic(location)
      }

      // Randomly create new incidents
      if (Math.random() < this.config.incidentProbability) {
        await this.createRandomIncident(locations)
      }

      // Randomly resolve old incidents
      await this.resolveRandomIncidents()

      console.log(`✅ Updated traffic data for ${locations.length} locations`)
    } catch (error) {
      console.error('Error updating traffic data:', error)
    }
  }

  private async updateLocationTraffic(location: any) {
    const lastReading = location.trafficReadings[0]
    
    if (!lastReading) {
      // Create initial reading if none exists
      await this.createInitialReading(location.id)
      return
    }

    // Simulate traffic changes based on time of day
    const now = new Date()
    const hour = now.getHours()
    const isRushHour = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)
    const isNightTime = hour >= 22 || hour <= 5

    let baseCongestion = lastReading.congestionLevel
    
    // Adjust base congestion based on time
    if (isRushHour) {
      baseCongestion = Math.min(90, baseCongestion + 20)
    } else if (isNightTime) {
      baseCongestion = Math.max(10, baseCongestion - 30)
    }

    // Add random variation
    const variation = (Math.random() - 0.5) * 2 * this.config.congestionVariation * 100
    let newCongestion = Math.max(0, Math.min(100, baseCongestion + variation))

    // Calculate speed based on congestion (inverse relationship)
    const newSpeed = Math.max(5, 80 - (newCongestion * 0.75))

    // Random vehicle count
    const vehicleCount = Math.floor(Math.random() * 150) + 10

    // Random weather changes
    let weatherCondition = lastReading.weatherCondition
    if (Math.random() < this.config.weatherChangeProbability) {
      const weatherOptions = ['sunny', 'cloudy', 'rainy']
      weatherCondition = weatherOptions[Math.floor(Math.random() * weatherOptions.length)]
    }

    // Create new reading
    await db.trafficReading.create({
      data: {
        locationId: location.id,
        congestionLevel: Math.round(newCongestion),
        averageSpeed: Math.round(newSpeed * 10) / 10,
        vehicleCount,
        weatherCondition
      }
    })
  }

  private async createInitialReading(locationId: string) {
    const baseCongestion = Math.floor(Math.random() * 60) + 20 // 20-80%
    const baseSpeed = Math.max(10, 80 - baseCongestion)

    await db.trafficReading.create({
      data: {
        locationId,
        congestionLevel: baseCongestion,
        averageSpeed: baseSpeed,
        vehicleCount: Math.floor(Math.random() * 100) + 20,
        weatherCondition: 'sunny'
      }
    })
  }

  private async createRandomIncident(locations: any[]) {
    const incidentTypes = ['ACCIDENT', 'CONSTRUCTION', 'WEATHER', 'SPECIAL_EVENT', 'ROAD_CLOSURE', 'HEAVY_TRAFFIC', 'VEHICLE_BREAKDOWN']
    const severities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    
    const randomLocation = locations[Math.floor(Math.random() * locations.length)]
    const randomType = incidentTypes[Math.floor(Math.random() * incidentTypes.length)]
    const randomSeverity = severities[Math.floor(Math.random() * severities.length)]

    const descriptions = {
      ACCIDENT: ['Minor collision reported', 'Multi-vehicle accident', 'Vehicle overturned', 'Fender bender'],
      CONSTRUCTION: ['Road work in progress', 'Lane closure due to construction', 'Bridge maintenance', 'Utility work'],
      WEATHER: ['Heavy rain affecting visibility', 'Flooding on roadway', 'Strong winds reported', 'Poor weather conditions'],
      SPECIAL_EVENT: ['Public event causing delays', 'Marathon route closure', 'Festival traffic', 'Sports event'],
      ROAD_CLOSURE: ['Complete road closure', 'Detour in effect', 'Road blocked by debris', 'Emergency closure'],
      HEAVY_TRAFFIC: ['Unusually heavy traffic', 'Rush hour congestion', 'Traffic bottleneck', 'Slow moving traffic'],
      VEHICLE_BREAKDOWN: ['Disabled vehicle on shoulder', 'Truck breakdown', 'Car engine failure', 'Vehicle obstruction']
    }

    const typeDescriptions = descriptions[randomType as keyof typeof descriptions]
    const randomDescription = typeDescriptions[Math.floor(Math.random() * typeDescriptions.length)]

    await db.incident.create({
      data: {
        locationId: randomLocation.id,
        type: randomType as any,
        severity: randomSeverity as any,
        description: randomDescription
      }
    })

    console.log(`⚠️ Created new incident: ${randomType} at ${randomLocation.name}`)
  }

  private async resolveRandomIncidents() {
    // Get unresolved incidents older than 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
    
    const oldIncidents = await db.incident.findMany({
      where: {
        isResolved: false,
        reportedAt: {
          lt: tenMinutesAgo
        }
      }
    })

    // Randomly resolve some old incidents
    for (const incident of oldIncidents) {
      if (Math.random() < 0.3) { // 30% chance to resolve each old incident
        await db.incident.update({
          where: { id: incident.id },
          data: {
            isResolved: true,
            resolvedAt: new Date()
          }
        })

        console.log(`✅ Resolved incident: ${incident.type} at ${incident.locationId}`)
      }
    }
  }

  // Generate traffic predictions using AI
  async generatePredictions(locationId: string, hoursAhead: number = 2) {
    try {
      // Get historical data for the location
      const historicalData = await db.trafficReading.findMany({
        where: { locationId },
        orderBy: { timestamp: 'desc' },
        take: 24 // Last 24 readings
      })

      if (historicalData.length < 5) {
        return null // Not enough data for prediction
      }

      // Calculate trends
      const recentCongestion = historicalData.slice(0, 5).map(r => r.congestionLevel)
      const avgRecentCongestion = recentCongestion.reduce((a, b) => a + b, 0) / recentCongestion.length

      // Consider time of day patterns
      const futureTime = new Date(Date.now() + hoursAhead * 60 * 60 * 1000)
      const futureHour = futureTime.getHours()
      
      let timeMultiplier = 1
      if ((futureHour >= 7 && futureHour <= 9) || (futureHour >= 17 && futureHour <= 19)) {
        timeMultiplier = 1.3 // Rush hour
      } else if (futureHour >= 22 || futureHour <= 5) {
        timeMultiplier = 0.7 // Night time
      }

      // Simple prediction model (in production, this would use ML)
      const predictedCongestion = Math.min(95, Math.max(5, avgRecentCongestion * timeMultiplier + (Math.random() - 0.5) * 20))
      const predictedSpeed = Math.max(5, 80 - predictedCongestion * 0.75)
      const confidence = Math.max(0.3, Math.min(0.9, 1 - (hoursAhead * 0.1)))

      // Store prediction
      const prediction = await db.trafficPrediction.create({
        data: {
          locationId,
          predictedLevel: Math.round(predictedCongestion),
          predictedSpeed: Math.round(predictedSpeed * 10) / 10,
          confidence: Math.round(confidence * 100) / 100,
          predictionFor: futureTime
        }
      })

      return prediction
    } catch (error) {
      console.error('Error generating prediction:', error)
      return null
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      config: this.config,
      nextUpdate: this.intervalId ? 'scheduled' : 'not scheduled'
    }
  }
}

// Singleton instance
export const trafficSimulator = new TrafficSimulator()

// Export for manual control
export { TrafficSimulator }