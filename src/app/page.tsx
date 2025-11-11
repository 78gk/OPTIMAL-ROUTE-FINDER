'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  MapPin, 
  Navigation, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  TrendingDown,
  Bell,
  Settings,
  MessageCircle,
  Car,
  Route,
  Activity
} from 'lucide-react'

interface TrafficData {
  id: string
  location: string
  congestionLevel: number
  averageSpeed: number
  incidentCount: number
  lastUpdated: string
  trend: 'increasing' | 'decreasing' | 'stable'
}

interface RouteAlternative {
  id: string
  name: string
  distance: number
  estimatedTime: number
  trafficLevel: 'low' | 'medium' | 'high'
  incidents: number
}

export default function TrafficDashboard() {
  const [trafficData, setTrafficData] = useState<TrafficData[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string>('')
  const [alternativeRoutes, setAlternativeRoutes] = useState<RouteAlternative[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    // Fetch real traffic data from API
    const fetchTrafficData = async () => {
      try {
        const response = await fetch('/api/traffic')
        if (response.ok) {
          const data = await response.json()
          setTrafficData(data)
        }
      } catch (error) {
        console.error('Error fetching traffic data:', error)
        // Fallback to mock data
        const mockTrafficData: TrafficData[] = [
          {
            id: '1',
            location: 'Bole Road',
            congestionLevel: 75,
            averageSpeed: 25,
            incidentCount: 2,
            lastUpdated: new Date().toISOString(),
            trend: 'increasing'
          },
          {
            id: '2',
            location: 'Mekelle Avenue',
            congestionLevel: 45,
            averageSpeed: 40,
            incidentCount: 0,
            lastUpdated: new Date().toISOString(),
            trend: 'stable'
          },
          {
            id: '3',
            location: 'Congo Street',
            congestionLevel: 90,
            averageSpeed: 15,
            incidentCount: 3,
            lastUpdated: new Date().toISOString(),
            trend: 'increasing'
          },
          {
            id: '4',
            location: 'Ethiopia Road',
            congestionLevel: 30,
            averageSpeed: 55,
            incidentCount: 1,
            lastUpdated: new Date().toISOString(),
            trend: 'decreasing'
          }
        ]
        setTrafficData(mockTrafficData)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTrafficData()

    // Update time every second
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const getCongestionColor = (level: number) => {
    if (level >= 80) return 'bg-red-500'
    if (level >= 60) return 'bg-orange-500'
    if (level >= 40) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const getTrafficBadgeVariant = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return 'destructive'
      case 'medium': return 'secondary'
      case 'low': return 'default'
    }
  }

  const handleLocationSelect = async (location: string) => {
    setSelectedLocation(location)
    
    try {
      // Fetch alternative routes from API
      const response = await fetch('/api/routes')
      if (response.ok) {
        const routes = await response.json()
        // Find routes that include this location or get all alternatives
        const alternatives = routes.flatMap((route: any) => route.alternatives || [])
        setAlternativeRoutes(alternatives.slice(0, 3)) // Limit to 3 alternatives
      }
    } catch (error) {
      console.error('Error fetching routes:', error)
      // Fallback to mock alternatives
      const mockAlternatives: RouteAlternative[] = [
        {
          id: '1',
          name: 'Via Bole Road',
          distance: 8.5,
          estimatedTime: 25,
          trafficLevel: 'high',
          incidents: 2
        },
        {
          id: '2',
          name: 'Via Mekaelle Avenue',
          distance: 10.2,
          estimatedTime: 20,
          trafficLevel: 'medium',
          incidents: 0
        },
        {
          id: '3',
          name: 'Via Congo Street',
          distance: 9.8,
          estimatedTime: 35,
          trafficLevel: 'high',
          incidents: 3
        }
      ]
      setAlternativeRoutes(mockAlternatives)
    }
  }

  const totalIncidents = trafficData.reduce((sum, location) => sum + location.incidentCount, 0)
  const averageCongestion = trafficData.length > 0 
    ? Math.round(trafficData.reduce((sum, location) => sum + location.congestionLevel, 0) / trafficData.length)
    : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Car className="h-8 w-8 text-blue-600" />
              Addis Ababa Traffic Predictor
            </h1>
            <p className="text-slate-600 mt-1">
              Real-time traffic monitoring and route optimization
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Clock className="h-4 w-4" />
            {currentTime.toLocaleTimeString()}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Active Locations</p>
                  <p className="text-2xl font-bold text-slate-900">{trafficData.length}</p>
                </div>
                <MapPin className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Avg Congestion</p>
                  <p className="text-2xl font-bold text-slate-900">{averageCongestion}%</p>
                </div>
                <Activity className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Incidents</p>
                  <p className="text-2xl font-bold text-slate-900">{totalIncidents}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Telegram Bot</p>
                  <p className="text-2xl font-bold text-slate-900">Active</p>
                </div>
                <MessageCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="traffic" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="traffic">Traffic Monitor</TabsTrigger>
            <TabsTrigger value="routes">Route Planner</TabsTrigger>
            <TabsTrigger value="telegram">Telegram Bot</TabsTrigger>
          </TabsList>

          <TabsContent value="traffic" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Traffic Locations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Navigation className="h-5 w-5" />
                    Traffic Locations
                  </CardTitle>
                  <CardDescription>
                    Real-time traffic conditions across Addis Ababa
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {trafficData.map((location) => (
                    <div 
                      key={location.id}
                      className="p-4 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={() => handleLocationSelect(location.location)}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-slate-900">{location.location}</h3>
                          <p className="text-sm text-slate-600">
                            Speed: {location.averageSpeed} km/h
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {location.trend === 'increasing' && <TrendingUp className="h-4 w-4 text-red-500" />}
                          {location.trend === 'decreasing' && <TrendingDown className="h-4 w-4 text-green-500" />}
                          {location.incidentCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {location.incidentCount} incidents
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Congestion</span>
                          <span>{location.congestionLevel}%</span>
                        </div>
                        <Progress 
                          value={location.congestionLevel} 
                          className="h-2"
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Selected Location Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Location Details
                  </CardTitle>
                  <CardDescription>
                    {selectedLocation || 'Select a location for details'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedLocation ? (
                    <div className="space-y-4">
                      <Alert>
                        <Bell className="h-4 w-4" />
                        <AlertDescription>
                          Real-time updates available for {selectedLocation}
                        </AlertDescription>
                      </Alert>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50 rounded-lg">
                          <p className="text-sm text-slate-600">Current Speed</p>
                          <p className="text-xl font-bold text-slate-900">35 km/h</p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-lg">
                          <p className="text-sm text-slate-600">Delay Factor</p>
                          <p className="text-xl font-bold text-slate-900">1.8x</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium text-slate-900">Recent Incidents</h4>
                        <div className="space-y-2">
                          <div className="p-2 bg-red-50 border border-red-200 rounded text-sm">
                            <strong>Accident</strong> - Bole Road intersection
                          </div>
                          <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                            <strong>Heavy Traffic</strong> - Construction zone ahead
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      Click on a location to view details
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="routes" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Route className="h-5 w-5" />
                  Alternative Routes
                </CardTitle>
                <CardDescription>
                  Compare different route options to avoid traffic
                </CardDescription>
              </CardHeader>
              <CardContent>
                {alternativeRoutes.length > 0 ? (
                  <div className="space-y-4">
                    {alternativeRoutes.map((route) => (
                      <div key={route.id} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-slate-900">{route.name}</h3>
                            <p className="text-sm text-slate-600">
                              Distance: {route.distance} km
                            </p>
                          </div>
                          <Badge variant={getTrafficBadgeVariant(route.trafficLevel)}>
                            {route.trafficLevel} traffic
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-slate-600">Est. Time:</span>
                            <span className="ml-2 font-medium">{route.estimatedTime} min</span>
                          </div>
                          <div>
                            <span className="text-slate-600">Incidents:</span>
                            <span className="ml-2 font-medium">{route.incidents}</span>
                          </div>
                        </div>
                        
                        <Button className="w-full mt-3" variant="outline">
                          Select Route
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    Select a location from the Traffic Monitor tab to see alternative routes
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="telegram" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5" />
                    Telegram Bot Status
                  </CardTitle>
                  <CardDescription>
                    Configure and monitor your Telegram traffic bot
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                    <span className="text-green-800 font-medium">Bot Status</span>
                    <Badge variant="default">Online</Badge>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-slate-700">Bot Username</label>
                      <p className="text-slate-900">@AddisTrafficBot</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">Active Users</label>
                      <p className="text-slate-900">1,247</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">Messages Today</label>
                      <p className="text-slate-900">3,842</p>
                    </div>
                  </div>
                  
                  <Button className="w-full">
                    <Settings className="h-4 w-4 mr-2" />
                    Configure Bot
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Commands</CardTitle>
                  <CardDescription>
                    Available commands for the Telegram bot
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <code className="text-sm font-mono">/traffic</code>
                    <p className="text-sm text-slate-600 mt-1">Get current traffic status</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <code className="text-sm font-mono">/route [from] [to]</code>
                    <p className="text-sm text-slate-600 mt-1">Get alternative routes</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <code className="text-sm font-mono">/alert [location]</code>
                    <p className="text-sm text-slate-600 mt-1">Set up traffic alerts</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <code className="text-sm font-mono">/incidents</code>
                    <p className="text-sm text-slate-600 mt-1">View recent incidents</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}