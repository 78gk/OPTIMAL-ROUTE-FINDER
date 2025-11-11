# Addis Ababa Traffic Predictor

A comprehensive real-time traffic monitoring and route optimization system for Addis Ababa, featuring a web dashboard and Telegram bot integration.

## 🚦 Features

### Web Dashboard
- **Real-time Traffic Monitoring**: Live traffic conditions across Addis Ababa
- **Interactive Map View**: Visual representation of traffic congestion
- **Route Planning**: Alternative route suggestions with traffic analysis
- **Incident Reporting**: Real-time incident updates and alerts
- **Traffic Predictions**: AI-powered traffic forecasting
- **WebSocket Integration**: Live updates without page refresh

### Telegram Bot
- **Traffic Updates**: Get current traffic status via Telegram
- **Route Information**: Request alternative routes between locations
- **Incident Alerts**: Receive notifications about traffic incidents
- **Personalized Alerts**: Set up location-specific traffic notifications
- **24/7 Availability**: Always-on bot for traffic information

## 🛠️ Technology Stack

### Core Framework
- **Next.js 15** with App Router
- **TypeScript 5** for type safety
- **Prisma ORM** with SQLite database

### Frontend
- **Tailwind CSS 4** for styling
- **shadcn/ui** component library
- **Lucide React** icons
- **Framer Motion** animations

### Backend & Real-time
- **Socket.IO** for WebSocket connections
- **Prisma Client** for database operations
- **ZAI SDK** for AI predictions
- **Node.js** runtime

### Database Schema
- **Traffic Locations**: Key monitoring points in Addis Ababa
- **Traffic Readings**: Real-time traffic data
- **Incidents**: Traffic accidents and disruptions
- **Routes**: Common travel routes with alternatives
- **Telegram Users**: Bot user management
- **User Alerts**: Personalized notifications

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd addis-ababa-traffic-predictor
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database**
   ```bash
   npm run db:push
   npm run db:seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   - Web Dashboard: http://localhost:3000
   - API Documentation: http://localhost:3000/api

## 📡 API Endpoints

### Traffic Data
- `GET /api/traffic` - Get current traffic data
- `POST /api/traffic` - Submit traffic reading

### Locations
- `GET /api/locations` - Get all traffic locations
- `POST /api/locations` - Add new location

### Routes
- `GET /api/routes` - Get routes (supports `?from=...&to=...`)
- `POST /api/routes` - Create new route

### Incidents
- `GET /api/incidents` - Get active incidents
- `POST /api/incidents` - Report new incident

### Telegram Bot
- `GET /api/telegram` - Get bot status
- `POST /api/telegram` - Bot command handler
- `POST /api/telegram/webhook` - Telegram webhook

## 🤖 Telegram Bot Commands

### Basic Commands
- `/start` - Register with the bot
- `/help` - Show available commands

### Traffic Information
- `/traffic [location]` - Get traffic status for a location
  - Example: `/traffic Bole`
- `/incidents` - View active traffic incidents

### Route Planning
- `/route [from] [to]` - Get alternative routes
  - Example: `/route Bole Meskel`

### Alerts
- `/alert [location]` - Set up traffic alerts
  - Example: `/alert Piassa`

## 🔄 Real-time Features

### WebSocket Events
- `join-traffic-monitor` - Join traffic monitoring room
- `join-location` - Monitor specific location
- `join-route` - Monitor specific route
- `request-prediction` - Get traffic prediction
- `request-incidents` - Get current incidents

### Traffic Simulation
The system includes a traffic simulator that:
- Updates traffic data every 30 seconds
- Simulates rush hour patterns
- Generates random incidents
- Resolves old incidents automatically
- Considers weather conditions

## 🗄️ Database Models

### Core Entities
- **TrafficLocation**: Monitoring locations with coordinates
- **TrafficReading**: Real-time traffic measurements
- **Incident**: Traffic disruptions and accidents
- **Route**: Common travel paths
- **RouteAlternative**: Alternative route options

### User Management
- **TelegramUser**: Bot user information
- **UserAlert**: Personalized notification settings
- **TrafficPrediction**: AI-powered forecasts

## 🔧 Configuration

### Environment Variables
```env
DATABASE_URL="file:./dev.db"
TELEGRAM_BOT_TOKEN="your_bot_token"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Traffic Simulator Configuration
```typescript
{
  updateInterval: 30000,        // 30 seconds
  congestionVariation: 0.2,    // 20% variation
  incidentProbability: 0.05,    // 5% chance per update
  weatherChangeProbability: 0.1 // 10% weather change chance
}
```

## 📊 Monitoring & Analytics

### Traffic Metrics
- Congestion levels (0-100%)
- Average vehicle speeds
- Vehicle count estimates
- Weather impact analysis

### Incident Tracking
- Real-time incident reporting
- Severity classification
- Resolution tracking
- Location-based alerts

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Setup
1. Configure production database
2. Set up Telegram bot token
3. Configure environment variables
4. Set up reverse proxy (nginx)
5. Configure SSL certificates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 Development Notes

### Code Quality
- ESLint configuration for code standards
- TypeScript for type safety
- Prisma for database operations
- Modular component architecture

### Performance
- WebSocket for real-time updates
- Database indexing for queries
- Optimized API responses
- Client-side caching

### Security
- Input validation on all endpoints
- SQL injection prevention via Prisma
- Rate limiting considerations
- Secure bot token handling

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the API documentation
- Review the Telegram bot commands
- Examine the database schema
- Contact the development team

---

**Built with ❤️ for Addis Ababa drivers**