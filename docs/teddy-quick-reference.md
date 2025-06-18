# Teddy Platform Quick Reference
## Developer Cheat Sheet

### BirdDog Brand Colors
```typescript
// Primary Palette
hunterOrange: '#FF4B00'  // Primary CTA, buttons
midnight: '#00003A'      // Secondary actions, text
earth1: '#808285'        // Disabled text
earth2: '#58595B'        // Secondary text
sand: '#F3F3EF'          // Background surfaces
white: '#FFFFFF'         // Paper background
black: '#000000'         // High contrast text

// Secondary Palette
sun: '#FFC400'           // Warning states
grass: '#00C17E'         // Success states
water: '#41D7EC'         // Info states
```

### Typography Scale
```typescript
// Headlines (Obviously font)
h1: 2.5rem (40px) - Page titles
h2: 2rem (32px)   - Section headers
h3: 1.5rem (24px) - Card titles

// Body Text (Inter font)
body1: 1rem (16px)     - Main content
body2: 0.875rem (14px) - Secondary content
caption: 0.75rem (12px) - Helper text
```

### Spacing System (8px base)
```typescript
xs: 4px   // 0.5 units
sm: 8px   // 1 unit
md: 16px  // 2 units
lg: 24px  // 3 units
xl: 32px  // 4 units
xxl: 48px // 6 units
```

### Breakpoints
```typescript
mobile: 320px   // xs
tablet: 768px   // md
desktop: 1024px // lg
wide: 1440px    // xl
```

### Common Component Patterns

#### Button Usage
```tsx
// Primary action
<Button variant="contained" color="primary">
  Create Property
</Button>

// Secondary action
<Button variant="outlined" color="secondary">
  Cancel
</Button>

// Text action
<Button variant="text">
  Learn More
</Button>
```

#### Form Field
```tsx
<TextField
  label="Property Name"
  variant="outlined"
  fullWidth
  required
  error={!!error}
  helperText={error || "Enter a descriptive name"}
/>
```

#### Status Chips
```tsx
<Chip 
  label="Active" 
  color="success" 
  size="small" 
/>
<Chip 
  label="Pending" 
  color="warning" 
  size="small" 
/>
```

#### Loading States
```tsx
// Card skeleton
<PropertyCardSkeleton />

// Button loading
<Button loading disabled>
  Saving...
</Button>
```

### Accessibility Checklist
- [ ] Minimum 44px touch targets
- [ ] 4.5:1 color contrast ratio
- [ ] Keyboard navigation support
- [ ] Screen reader labels
- [ ] Focus indicators
- [ ] Error announcements

### Performance Best Practices
- Use `next/image` for all images
- Implement lazy loading for heavy components
- Use React.memo for expensive renders
- Optimize bundle size with dynamic imports
- Monitor Core Web Vitals

### File Naming Conventions
- Components: PascalCase (PropertyCard.tsx)
- Hooks: camelCase with 'use' prefix (usePropertyForm.ts)
- Utils: camelCase (formatCurrency.ts)
- Types: PascalCase (PropertyData.ts)
- Constants: UPPER_SNAKE_CASE

### Import Order
```typescript
// 1. React imports
import React, { useState, useEffect } from 'react';

// 2. Third-party libraries
import { Button, Card, Typography } from '@mui/material';

// 3. Internal components
import { PropertyCard } from '@/components/PropertyCard';

// 4. Hooks and utilities
import { useNotification } from '@/hooks/useNotification';

// 5. Types
import type { Property } from '@/types/property';
```

### Common Sx Patterns
```typescript
// Flex layouts
sx={{ display: 'flex', gap: 2, alignItems: 'center' }}

// Responsive spacing
sx={{ p: { xs: 2, md: 4 } }}

// Hover effects
sx={{ 
  '&:hover': { 
    transform: 'translateY(-2px)',
    boxShadow: 3 
  } 
}}

// Focus states
sx={{ 
  '&:focus-visible': { 
    outline: '2px solid',
    outlineColor: 'primary.main' 
  } 
}}
```

### Error Handling
```tsx
// Form validation
const [errors, setErrors] = useState<Record<string, string>>({});

// API error handling
try {
  await apiCall();
  showSuccess('Operation completed');
} catch (error) {
  showError('Something went wrong');
}

// Error boundary
<ErrorBoundary onRetry={handleRetry}>
  <Component />
</ErrorBoundary>
```

### Testing Patterns
```typescript
// Component test
import { render, screen } from '@testing-library/react';
import { PropertyCard } from './PropertyCard';

test('renders property name', () => {
  render(<PropertyCard property={mockProperty} />);
  expect(screen.getByText('Test Property')).toBeInTheDocument();
});

// Accessibility test
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

test('should not have accessibility violations', async () => {
  const { container } = render(<Component />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### Environment Variables
```bash
# .env.local
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001
DATABASE_URL=postgresql://...
AUTH_SECRET=your-secret-key
```

### Useful Commands
```bash
# Development
npm run dev              # Start dev server
npm run build           # Build for production
npm run start           # Start production server

# Code Quality
npm run lint            # Run ESLint
npm run lint:fix        # Fix ESLint errors
npm run format          # Format with Prettier
npm run type-check      # TypeScript check

# Testing
npm run test            # Run tests
npm run test:watch      # Run tests in watch mode
npm run test:coverage   # Run tests with coverage
```

### Git Workflow
```bash
# Feature branch
git checkout -b feature/property-management
git add .
git commit -m "feat: add property creation form"
git push origin feature/property-management

# Commit message format
feat: add new feature
fix: bug fix
docs: documentation
style: formatting
refactor: code refactoring
test: adding tests
chore: maintenance
```

### VS Code Extensions
- ES7+ React/Redux/React-Native snippets
- TypeScript Importer
- Auto Rename Tag
- Prettier - Code formatter
- ESLint
- Material Icon Theme
- GitLens
- Thunder Client (API testing)

### Useful Snippets
```typescript
// React functional component
const ComponentName: React.FC<Props> = ({ prop1, prop2 }) => {
  return (
    <div>
      {/* Component content */}
    </div>
  );
};

// Custom hook
const useCustomHook = (initialValue: string) => {
  const [value, setValue] = useState(initialValue);
  
  const updateValue = useCallback((newValue: string) => {
    setValue(newValue);
  }, []);
  
  return { value, updateValue };
};

// API call with error handling
const fetchData = async () => {
  try {
    setLoading(true);
    const response = await fetch('/api/data');
    const data = await response.json();
    setData(data);
  } catch (error) {
    setError(error.message);
  } finally {
    setLoading(false);
  }
};
```

### MaterialUI Theme Usage
```tsx
// Using theme colors
sx={{ color: 'primary.main' }}
sx={{ bgcolor: 'background.paper' }}
sx={{ borderColor: 'divider' }}

// Using theme spacing
sx={{ p: 2 }}        // padding: 16px
sx={{ m: { xs: 1, md: 2 } }}  // responsive margin

// Using theme breakpoints
const isMobile = useMediaQuery(theme.breakpoints.down('md'));

// Custom theme values
sx={{ color: 'text.secondary' }}
sx={{ bgcolor: 'surface.main' }}
```

### Common Patterns for Teddy Platform

#### Property Card Grid
```tsx
<Grid container spacing={3}>
  {properties.map((property) => (
    <Grid item xs={12} sm={6} lg={4} key={property.id}>
      <PropertyCard property={property} />
    </Grid>
  ))}
</Grid>
```

#### Form Wizard Navigation
```tsx
<Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
  <Button
    disabled={activeStep === 0}
    onClick={handleBack}
    variant="outlined"
  >
    Back
  </Button>
  <Button
    variant="contained"
    onClick={handleNext}
  >
    {isLastStep ? 'Complete' : 'Next'}
  </Button>
</Box>
```

#### Dashboard Metric Card
```tsx
<Card sx={{ height: '100%' }}>
  <CardContent>
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
      <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'primary.50', mr: 2 }}>
        <Icon color="primary" />
      </Box>
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
    </Box>
    <Typography variant="h2">{value}</Typography>
  </CardContent>
</Card>
```

#### Search and Filter Bar
```tsx
<Box sx={{ mb: 4, display: 'flex', gap: 2, alignItems: 'center' }}>
  <TextField
    placeholder="Search..."
    InputProps={{
      startAdornment: <Search />
    }}
    sx={{ flexGrow: 1, maxWidth: 400 }}
  />
  <Button variant="outlined" startIcon={<FilterList />}>
    Filters
  </Button>
  <Button variant="contained" startIcon={<Add />}>
    Add New
  </Button>
</Box>
```

### Performance Monitoring
```typescript
// Core Web Vitals tracking
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

getCLS(console.log);
getFID(console.log);
getFCP(console.log);
getLCP(console.log);
getTTFB(console.log);
```

### Keyboard Shortcuts (Development)
- `Ctrl/Cmd + Shift + P` - Command palette
- `Ctrl/Cmd + P` - Quick file open
- `Ctrl/Cmd + Shift + F` - Global search
- `F12` - Go to definition
- `Shift + F12` - Find all references
- `Ctrl/Cmd + /` - Toggle comment
- `Alt + Shift + F` - Format document

---

*Keep this reference handy while developing Teddy platform components!*
