import { Server } from 'socket.io';
import { trafficSimulator } from './traffic-simulator';
import { db } from './db';

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Traffic monitoring room
    socket.on('join-traffic-monitor', () => {
      socket.join('traffic-monitor');
      console.log(`Client ${socket.id} joined traffic monitoring`);
      
      // Send current traffic data
      sendCurrentTrafficData(socket);
    });

    // Location-specific monitoring
    socket.on('join-location', (locationId: string) => {
      socket.join(`location-${locationId}`);
      console.log(`Client ${socket.id} joined monitoring for location ${locationId}`);
    });

    // Route monitoring
    socket.on('join-route', (routeId: string) => {
      socket.join(`route-${routeId}`);
      console.log(`Client ${socket.id} joined monitoring for route ${routeId}`);
    });

    // Request traffic prediction
    socket.on('request-prediction', async (data: { locationId: string; hoursAhead?: number }) => {
      try {
        const prediction = await trafficSimulator.generatePredictions(
          data.locationId, 
          data.hoursAhead || 2
        );
        
        socket.emit('prediction-update', {
          locationId: data.locationId,
          prediction,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error generating prediction:', error);
        socket.emit('error', { message: 'Failed to generate prediction' });
      }
    });

    // Get incidents
    socket.on('request-incidents', async () => {
      try {
        const incidents = await db.incident.findMany({
          where: { isResolved: false },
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
          orderBy: { reportedAt: 'desc' },
          take: 20
        });

        socket.emit('incidents-update', {
          incidents,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error fetching incidents:', error);
        socket.emit('error', { message: 'Failed to fetch incidents' });
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Send welcome message
    socket.emit('message', {
      text: 'Welcome to Addis Ababa Traffic Monitor!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });

  // Set up periodic traffic updates
  setInterval(async () => {
    try {
      await broadcastTrafficUpdate(io);
    } catch (error) {
      console.error('Error broadcasting traffic update:', error);
    }
  }, 30000); // Every 30 seconds
};

async function sendCurrentTrafficData(socket: any) {
  try {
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
      take: 50
    });

    // Group by location and get latest reading
    const latestReadings = trafficData.reduce((acc, reading) => {
      if (!acc[reading.locationId] || reading.timestamp > acc[reading.locationId].timestamp) {
        acc[reading.locationId] = reading;
      }
      return acc;
    }, {} as Record<string, any>);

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
      lastUpdated: reading.timestamp
    }));

    socket.emit('traffic-update', {
      data: formattedData,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error sending current traffic data:', error);
  }
}

async function broadcastTrafficUpdate(io: Server) {
  try {
    // Get latest traffic data
    const trafficData = await db.trafficReading.findMany({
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
        timestamp: 'desc'
      },
      take: 50
    });

    // Group by location and get latest reading
    const latestReadings = trafficData.reduce((acc, reading) => {
      if (!acc[reading.locationId] || reading.timestamp > acc[reading.locationId].timestamp) {
        acc[reading.locationId] = reading;
      }
      return acc;
    }, {} as Record<string, any>);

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
      lastUpdated: reading.timestamp
    }));

    // Broadcast to traffic monitoring room
    io.to('traffic-monitor').emit('traffic-update', {
      data: formattedData,
      timestamp: new Date().toISOString()
    });

    // Broadcast location-specific updates
    for (const reading of Object.values(latestReadings) as any[]) {
      io.to(`location-${reading.locationId}`).emit('location-update', {
        locationId: reading.locationId,
        data: {
          congestionLevel: reading.congestionLevel,
          averageSpeed: reading.averageSpeed,
          vehicleCount: reading.vehicleCount,
          weatherCondition: reading.weatherCondition,
          timestamp: reading.timestamp
        },
        timestamp: new Date().toISOString()
      });
    }

    // Check for new incidents
    const recentIncidents = await db.incident.findMany({
      where: {
        isResolved: false,
        reportedAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        }
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true
          }
        }
      }
    });

    if (recentIncidents.length > 0) {
      io.to('traffic-monitor').emit('incidents-update', {
        incidents: recentIncidents,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Error broadcasting traffic update:', error);
  }
}