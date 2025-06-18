# Teddy Platform

> Next-generation landowner platform for property management, agricultural leases, and revenue optimization.

## Overview

Teddy Platform is BirdDog's modern, microservices-ready landowner application built with Next.js 15, MaterialUI 7+, and TypeScript. It provides a comprehensive solution for property management, agricultural lease creation, and revenue optimization with enterprise-grade security and scalability.

## 🚀 Quick Start

### Prerequisites

- Node.js 24+ 
- npm or yarn
- Obviously fonts (see [Font Setup](#font-setup))

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd teddy-platform

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## 📁 Project Structure

```
teddy-platform/
├── src/
│   ├── app/                    # Next.js 15 App Router
│   │   ├── fonts/             # Font files and configuration
│   │   ├── globals.css        # Global styles and CSS variables
│   │   ├── layout.tsx         # Root layout with theme provider
│   │   └── page.tsx           # Homepage
│   ├── theme/                 # MaterialUI theme configuration
│   │   ├── tokens.ts          # Design tokens and brand colors
│   │   ├── typography.ts      # Typography configuration
│   │   ├── components.ts      # Component style overrides
│   │   └── index.ts           # Main theme export
│   └── mocks/                 # Mock backend services
│       ├── data/              # JSON data files
│       ├── services/          # Mock API services
│       └── middleware/        # Mock authentication
├── docs/                      # Project documentation
├── STYLE_GUIDE.md            # Comprehensive design system guide
└── README.md                 # This file
```

## 🎨 Design System

### Brand Colors

- **Hunter Orange** (`#FF4B00`) - Primary brand color
- **Midnight** (`#00003A`) - Secondary brand color  
- **Earth Tones** (`#808285`, `#58595B`) - Neutral colors
- **Sand** (`#F3F3EF`) - Background color
- **Accent Colors** - Grass (`#00C17E`), Sun (`#FFC400`), Water (`#41D7EC`)

### Typography

- **Brand Font**: Obviously (headings and brand elements)
- **Body Font**: Inter (body text and UI elements)
- **Type Scale**: Responsive typography with mobile-first approach

### Components

Built on MaterialUI 7+ with custom BirdDog theme overrides:

- Buttons with hover animations
- Cards with elevation effects
- Form components with brand styling
- Status indicators and chips
- Responsive navigation

See [STYLE_GUIDE.md](./STYLE_GUIDE.md) for complete design system documentation.

## 🏗️ Architecture

### Technology Stack

- **Frontend**: Next.js 15, React 18, TypeScript 5+
- **UI Library**: MaterialUI 7+ with custom theme
- **Styling**: CSS-in-JS with MaterialUI's emotion
- **State Management**: React hooks (Zustand for complex state)
- **API Layer**: Mock services (ready for microservices integration)

### Key Features

- **Responsive Design**: Mobile-first approach with breakpoint system
- **Accessibility**: WCAG 2.1 AA compliant
- **Performance**: Optimized bundle size and loading
- **Type Safety**: Full TypeScript coverage
- **Theme System**: Comprehensive design token system

### AWS Deployment Ready

The application is structured for deployment on AWS infrastructure:

- **Container**: Docker-ready with multi-stage builds
- **CDN**: CloudFront integration for static assets
- **API Gateway**: Ready for microservices architecture
- **Monitoring**: Built-in health checks and metrics

## 🔧 Development

### Available Scripts

```bash
# Development
npm run dev          # Start development server with hot reload
npm run build        # Build production application
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript compiler check

# Testing (when implemented)
npm run test         # Run unit tests
npm run test:e2e     # Run end-to-end tests
```

### Environment Variables

Create a `.env.local` file for local development:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_ENV=development

# Authentication (when implemented)
NEXT_PUBLIC_AUTH0_DOMAIN=your-domain.auth0.com
NEXT_PUBLIC_AUTH0_CLIENT_ID=your-client-id

# Analytics (when implemented)
NEXT_PUBLIC_ANALYTICS_ID=your-analytics-id
```

### Font Setup

The application uses Obviously fonts for brand elements. To set up fonts:

1. Obtain Obviously font files (.woff2 format preferred)
2. Place font files in `src/app/fonts/`:
   - `Obviously-Light.woff2`
   - `Obviously-Regular.woff2`
   - `Obviously-Medium.woff2`
   - `Obviously-SemiBold.woff2`
   - `Obviously-Bold.woff2`

3. Fonts will be automatically loaded via Next.js font optimization

If Obviously fonts are not available, the system falls back to system fonts.

## 🎯 Features

### Current Implementation

- ✅ **Theme System**: Complete BirdDog brand integration
- ✅ **Typography**: Obviously + Inter font stack
- ✅ **Component Library**: MaterialUI 7+ with custom overrides
- ✅ **Responsive Design**: Mobile-first responsive layout
- ✅ **Mock Data**: Realistic data for development
- ✅ **Accessibility**: WCAG 2.1 AA compliance

### Planned Features

- 🔄 **Property Management**: CRUD operations for properties
- 🔄 **Lease Management**: Complete lease lifecycle
- 🔄 **Dashboard**: Revenue analytics and insights
- 🔄 **Authentication**: Auth0 integration
- 🔄 **API Integration**: Microservices backend
- 🔄 **File Upload**: Document and image management

## 📊 Mock Data

The application includes comprehensive mock data for development:

### Users
- Sarah Johnson (Owner) - Primary landowner persona
- Mike Thompson (Manager) - Property manager persona  
- Jennifer Davis (Viewer) - Accountant/viewer persona

### Properties
- Johnson Family Farm (200 acres, Iowa)
- Riverside Pasture (75 acres, Iowa)
- Heritage Acres (150 acres, Iowa)

### Leases
- Active corn/soybean lease ($50,875/year)
- Published cattle grazing lease ($5,950/year)
- Multi-year flexible lease ($28,000/year)

Mock data is located in `src/mocks/data/` and includes realistic:
- Property details with GPS coordinates
- Lease terms and pricing structures
- Application workflows
- Payment tracking
- Farmer profiles

## 🔒 Security

### Current Implementation

- HTTPS enforcement in production
- Content Security Policy headers
- XSS protection
- Secure font loading
- Environment variable protection

### Production Security

When deploying to production:

- Enable Auth0 authentication
- Configure CORS policies
- Set up rate limiting
- Enable audit logging
- Configure secrets management

## 🚀 Deployment

### Local Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm run start
```

### Docker Deployment

```dockerfile
# Multi-stage build for production
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
RUN npm ci --only=production
EXPOSE 3000
CMD ["npm", "start"]
```

### AWS Deployment

The application is designed for AWS infrastructure:

1. **Build**: Create production build
2. **Container**: Deploy to EKS cluster
3. **CDN**: Serve static assets via CloudFront
4. **API**: Connect to microservices via API Gateway
5. **Database**: Connect to RDS PostgreSQL
6. **Cache**: Integrate with ElastiCache Redis

## 📈 Performance

### Optimization Features

- **Next.js 15**: Latest performance optimizations
- **Font Optimization**: Automatic font loading and optimization
- **Image Optimization**: Next.js Image component
- **Bundle Splitting**: Automatic code splitting
- **Tree Shaking**: Unused code elimination
- **Compression**: Gzip/Brotli compression

### Performance Targets

- **First Contentful Paint**: <1.5s
- **Largest Contentful Paint**: <2.5s
- **Cumulative Layout Shift**: <0.1
- **First Input Delay**: <100ms

## 🧪 Testing

### Testing Strategy

- **Unit Tests**: Component and utility testing
- **Integration Tests**: API and service integration
- **E2E Tests**: Critical user flows
- **Visual Regression**: Component appearance
- **Accessibility Tests**: WCAG compliance

### Testing Tools (Planned)

- Jest + React Testing Library
- Playwright for E2E testing
- Storybook for component testing
- axe-core for accessibility testing

## 📚 Documentation

- [Style Guide](./STYLE_GUIDE.md) - Complete design system
- [Architecture](./docs/teddy-system-architecture.md) - Technical architecture
- [PRD](./docs/teddy-platform-prd.md) - Product requirements
- [Brand Guide](./docs/BirdDog%20-%20Brand%20Guide.pdf) - Brand guidelines

## 🤝 Contributing

### Development Workflow

1. Create feature branch from `main`
2. Implement changes following style guide
3. Add tests for new functionality
4. Update documentation as needed
5. Submit pull request with description

### Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Automatic code formatting
- **Conventional Commits**: Standardized commit messages

### Component Development

1. Start with MaterialUI base components
2. Apply BirdDog theme tokens
3. Ensure responsive behavior
4. Add accessibility features
5. Document props and usage

## 📄 License

This project is proprietary to BirdDog. All rights reserved.

## 🆘 Support

For questions or issues:

- **Technical Issues**: Create GitHub issue
- **Design Questions**: Consult style guide
- **Architecture Questions**: Review system documentation
- **General Questions**: Contact development team

---

**Built with ❤️ by the BirdDog team**
