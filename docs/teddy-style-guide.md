# Teddy Platform Style Guide
## MaterialUI 7+ Design System for NextJS 15

### Document Information
- **Version**: 1.0
- **Date**: January 2025
- **Status**: Draft
- **Author**: BirdDog Design System Team
- **Tech Stack**: NextJS 15+, React 19+, MaterialUI 7+, Node.js 24+

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Foundation & Theme Architecture](#foundation--theme-architecture)
3. [Typography System](#typography-system)
4. [Color System & Theming](#color-system--theming)
5. [Component Library](#component-library)
6. [Layout & Responsive Design](#layout--responsive-design)
7. [Interaction Patterns](#interaction-patterns)
8. [Accessibility Guidelines](#accessibility-guidelines)
9. [Implementation Guide](#implementation-guide)
10. [Code Examples](#code-examples)

---

## 1. Executive Summary

The Teddy Platform Style Guide establishes a comprehensive design system that bridges BirdDog's brand identity with modern MaterialUI 7+ components for a NextJS 15 application. This guide ensures consistent, accessible, and performant user experiences across all landowner-facing interfaces.

### Key Principles
- **Brand Consistency**: Faithful implementation of BirdDog's visual identity
- **User-Centered**: Optimized for landowner workflows and goals
- **Performance-First**: Leveraging React 19 concurrent features and NextJS 15 optimizations
- **Accessibility**: WCAG 2.1 AA compliant by default
- **Scalable**: Component-based architecture supporting rapid feature development

### Target Users
- **Primary**: Landowners managing properties and leases
- **Secondary**: Property managers handling multiple accounts
- **Tertiary**: Accountants and financial advisors accessing reports

---

## 2. Foundation & Theme Architecture

### 2.1 MaterialUI 7+ Theme Configuration

```typescript
// theme/index.ts
import { createTheme, ThemeOptions } from '@mui/material/styles';
import { birdDogTokens } from './tokens';
import { typography } from './typography';
import { components } from './components';

const baseTheme: ThemeOptions = {
  palette: {
    mode: 'light',
    primary: {
      main: birdDogTokens.colors.hunterOrange,
      dark: '#E63900',
      light: '#FF6B33',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: birdDogTokens.colors.midnight,
      dark: '#000029',
      light: '#33334B',
      contrastText: '#FFFFFF',
    },
    success: {
      main: birdDogTokens.colors.grass,
      dark: '#00A066',
      light: '#33CD95',
    },
    warning: {
      main: birdDogTokens.colors.sun,
      dark: '#E6B000',
      light: '#FFCF33',
    },
    info: {
      main: birdDogTokens.colors.water,
      dark: '#2BC4D9',
      light: '#6ADFEF',
    },
    background: {
      default: '#FAFAFA',
      paper: '#FFFFFF',
    },
    surface: {
      main: birdDogTokens.colors.sand,
      variant: '#F8F8F4',
    },
    text: {
      primary: birdDogTokens.colors.midnight,
      secondary: birdDogTokens.colors.earth2,
      disabled: birdDogTokens.colors.earth1,
    },
  },
  typography,
  spacing: 8, // 8px base unit
  shape: {
    borderRadius: 8,
  },
  shadows: [
    'none',
    '0px 1px 3px rgba(0, 0, 58, 0.12)',
    '0px 2px 6px rgba(0, 0, 58, 0.16)',
    '0px 4px 12px rgba(0, 0, 58, 0.20)',
    // ... additional shadow levels
  ],
};

export const teddyTheme = createTheme(baseTheme, {
  components,
});
```

### 2.2 Design Tokens

```typescript
// theme/tokens.ts
export const birdDogTokens = {
  colors: {
    // Primary Palette
    hunterOrange: '#FF4B00',
    midnight: '#00003A',
    earth1: '#808285',
    earth2: '#58595B',
    sand: '#F3F3EF',
    white: '#FFFFFF',
    black: '#000000',
    
    // Secondary Palette
    sun: '#FFC400',
    grass: '#00C17E',
    water: '#41D7EC',
  },
  fonts: {
    brand: 'Obviously, system-ui, sans-serif',
    body: 'Inter, system-ui, sans-serif',
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  breakpoints: {
    mobile: '320px',
    tablet: '768px',
    desktop: '1024px',
    wide: '1440px',
  },
} as const;
```

---

## 3. Typography System

### 3.1 Font Integration

The typography system maps BirdDog's brand fonts to MaterialUI's typography variants:

```typescript
// theme/typography.ts
import { TypographyOptions } from '@mui/material/styles/createTypography';
import { birdDogTokens } from './tokens';

export const typography: TypographyOptions = {
  fontFamily: birdDogTokens.fonts.body,
  
  // Headlines - Obviously (Brand Font)
  h1: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 700,
    fontSize: '2.5rem',
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
  },
  h2: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '2rem',
    lineHeight: 1.25,
    letterSpacing: '-0.01em',
  },
  h3: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '1.5rem',
    lineHeight: 1.3,
  },
  
  // Body Text - Inter
  body1: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '1rem',
    lineHeight: 1.5,
  },
  body2: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '0.875rem',
    lineHeight: 1.43,
  },
  
  // UI Elements
  button: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 600,
    fontSize: '0.875rem',
    lineHeight: 1.75,
    textTransform: 'none',
  },
  caption: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '0.75rem',
    lineHeight: 1.66,
    color: birdDogTokens.colors.earth2,
  },
};
```

### 3.2 Typography Usage Examples

```tsx
// Typography component usage
import { Typography } from '@mui/material';

// Page titles
<Typography variant="h1" component="h1">
  Manage Your Properties
</Typography>

// Section headers
<Typography variant="h2" component="h2">
  Active Leases
</Typography>

// Card titles
<Typography variant="h3" component="h3">
  Farmland Property - 240 Acres
</Typography>

// Body content
<Typography variant="body1">
  Create and manage agricultural leases with our streamlined workflow.
</Typography>

// Helper text
<Typography variant="caption">
  Last updated 2 hours ago
</Typography>
```

---

## 4. Color System & Theming

### 4.1 Color Palette Application

```typescript
// Color usage in components
const colorUsage = {
  // Primary Actions
  primaryButton: 'primary.main', // Hunter Orange
  primaryHover: 'primary.dark',
  
  // Secondary Actions
  secondaryButton: 'secondary.main', // Midnight
  
  // Status Colors
  success: 'success.main', // Grass - lease approved
  warning: 'warning.main', // Sun - pending review
  error: 'error.main', // Default red - errors
  info: 'info.main', // Water - informational
  
  // Surfaces
  cardBackground: 'background.paper',
  pageBackground: 'background.default',
  sectionBackground: 'surface.main', // Sand
  
  // Text
  primaryText: 'text.primary', // Midnight
  secondaryText: 'text.secondary', // Earth2
  disabledText: 'text.disabled', // Earth1
};
```

### 4.2 Semantic Color Mapping

| Use Case | Color | Token | Usage |
|----------|-------|-------|-------|
| Primary CTA | Hunter Orange | `primary.main` | Create lease, Save property |
| Secondary Actions | Midnight | `secondary.main` | Cancel, Back buttons |
| Success States | Grass | `success.main` | Lease approved, Property saved |
| Warning States | Sun | `warning.main` | Pending review, Incomplete |
| Information | Water | `info.main` | Tips, Help text |
| Neutral Actions | Earth tones | `text.secondary` | View details, Edit |

### 4.3 Dark Mode Support

```typescript
// Dark theme variant
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#FF6B33', // Lighter orange for dark backgrounds
    },
    background: {
      default: '#121212',
      paper: '#1E1E1E',
    },
    surface: {
      main: '#2A2A2A',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#B3B3B3',
    },
  },
});
```

---

## 5. Component Library

### 5.1 Form Components

#### Property Creation Form

```tsx
// components/PropertyForm.tsx
import { 
  Card, 
  CardContent, 
  TextField, 
  Button, 
  Stepper, 
  Step, 
  StepLabel,
  Box,
  Typography 
} from '@mui/material';

interface PropertyFormProps {
  onSubmit: (data: PropertyData) => void;
  initialData?: Partial<PropertyData>;
}

export const PropertyForm: React.FC<PropertyFormProps> = ({ 
  onSubmit, 
  initialData 
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState(initialData || {});

  const steps = [
    'Basic Information',
    'Location & Acreage', 
    'Property Details',
    'Documents & Photos'
  ];

  return (
    <Card sx={{ maxWidth: 800, mx: 'auto' }}>
      <CardContent>
        <Typography variant="h2" gutterBottom>
          Add New Property
        </Typography>
        
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* Step content */}
        {activeStep === 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <TextField
              label="Property Name"
              variant="outlined"
              fullWidth
              required
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '&:hover fieldset': {
                    borderColor: 'primary.main',
                  },
                },
              }}
            />
            
            <TextField
              label="Description"
              variant="outlined"
              fullWidth
              multiline
              rows={4}
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </Box>
        )}

        {/* Navigation buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            disabled={activeStep === 0}
            onClick={() => setActiveStep(activeStep - 1)}
            variant="outlined"
          >
            Back
          </Button>
          
          <Button
            variant="contained"
            onClick={() => {
              if (activeStep === steps.length - 1) {
                onSubmit(formData);
              } else {
                setActiveStep(activeStep + 1);
              }
            }}
          >
            {activeStep === steps.length - 1 ? 'Create Property' : 'Next'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};
```

#### File Upload Component

```tsx
// components/FileUpload.tsx
import { 
  Box, 
  Typography, 
  IconButton, 
  Chip,
  LinearProgress 
} from '@mui/material';
import { CloudUpload, Delete } from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';

interface FileUploadProps {
  accept?: string;
  maxFiles?: number;
  onFilesChange: (files: File[]) => void;
  label: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  accept = 'image/*,.pdf',
  maxFiles = 10,
  onFilesChange,
  label
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: accept.split(',').reduce((acc, type) => ({ ...acc, [type.trim()]: [] }), {}),
    maxFiles,
    onDrop: (acceptedFiles) => {
      setFiles(prev => [...prev, ...acceptedFiles]);
      onFilesChange([...files, ...acceptedFiles]);
    },
  });

  return (
    <Box>
      <Typography variant="body1" gutterBottom fontWeight={600}>
        {label}
      </Typography>
      
      <Box
        {...getRootProps()}
        sx={{
          border: '2px dashed',
          borderColor: isDragActive ? 'primary.main' : 'grey.300',
          borderRadius: 2,
          p: 4,
          textAlign: 'center',
          cursor: 'pointer',
          bgcolor: isDragActive ? 'primary.50' : 'background.paper',
          transition: 'all 0.2s ease',
          '&:hover': {
            borderColor: 'primary.main',
            bgcolor: 'primary.50',
          },
        }}
      >
        <input {...getInputProps()} />
        <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
        <Typography variant="body1" gutterBottom>
          {isDragActive ? 'Drop files here' : 'Drag & drop files here, or click to select'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Supports: Images, PDFs • Max {maxFiles} files
        </Typography>
      </Box>

      {uploading && <LinearProgress sx={{ mt: 2 }} />}

      {files.length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {files.map((file, index) => (
            <Chip
              key={index}
              label={file.name}
              onDelete={() => {
                const newFiles = files.filter((_, i) => i !== index);
                setFiles(newFiles);
                onFilesChange(newFiles);
              }}
              deleteIcon={<Delete />}
              variant="outlined"
            />
          ))}
        </Box>
      )}
    </Box>
  );
};
```

### 5.2 Data Display Components

#### Property Card

```tsx
// components/PropertyCard.tsx
import {
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  IconButton,
} from '@mui/material';
import { LocationOn, Edit, Visibility } from '@mui/icons-material';

interface PropertyCardProps {
  property: {
    id: string;
    name: string;
    location: string;
    totalAcres: number;
    tillableAcres: number;
    imageUrl?: string;
    activeLeases: number;
    status: 'active' | 'inactive' | 'pending';
  };
  onEdit: (id: string) => void;
  onView: (id: string) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onEdit,
  onView,
}) => {
  const statusColors = {
    active: 'success',
    inactive: 'default',
    pending: 'warning',
  } as const;

  return (
    <Card 
      sx={{ 
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: 3,
        },
      }}
    >
      <CardMedia
        component="img"
        height="200"
        image={property.imageUrl || '/images/property-placeholder.jpg'}
        alt={property.name}
        sx={{ objectFit: 'cover' }}
      />
      
      <CardContent sx={{ flexGrow: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Typography variant="h3" component="h3" gutterBottom>
            {property.name}
          </Typography>
          <Chip 
            label={property.status} 
            color={statusColors[property.status]}
            size="small"
          />
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <LocationOn sx={{ fontSize: 16, color: 'text.secondary', mr: 0.5 }} />
          <Typography variant="body2" color="text.secondary">
            {property.location}
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Total Acres
            </Typography>
            <Typography variant="body1" fontWeight={600}>
              {property.totalAcres.toLocaleString()}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Tillable
            </Typography>
            <Typography variant="body1" fontWeight={600}>
              {property.tillableAcres.toLocaleString()}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Active Leases
            </Typography>
            <Typography variant="body1" fontWeight={600}>
              {property.activeLeases}
            </Typography>
          </Box>
        </Box>
      </CardContent>
      
      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Button
          variant="outlined"
          startIcon={<Visibility />}
          onClick={() => onView(property.id)}
          size="small"
        >
          View Details
        </Button>
        <IconButton
          onClick={() => onEdit(property.id)}
          color="primary"
          size="small"
        >
          <Edit />
        </IconButton>
      </CardActions>
    </Card>
  );
};
```

#### Dashboard Metrics

```tsx
// components/DashboardMetrics.tsx
import { 
  Grid, 
  Card, 
  CardContent, 
  Typography, 
  Box,
  Chip 
} from '@mui/material';
import { 
  TrendingUp, 
  Landscape, 
  Assignment, 
  AttachMoney 
} from '@mui/icons-material';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    direction: 'up' | 'down' | 'neutral';
    value: string;
  };
  icon: React.ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'warning';
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  icon,
  color = 'primary',
}) => (
  <Card sx={{ height: '100%' }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Box 
          sx={{ 
            p: 1, 
            borderRadius: 2, 
            bgcolor: `${color}.50`,
            color: `${color}.main`,
            mr: 2 
          }}
        >
          {icon}
        </Box>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
      </Box>
      
      <Typography variant="h2" component="div" gutterBottom>
        {value}
      </Typography>
      
      {subtitle && (
        <Typography variant="body2" color="text.secondary" gutterBottom>
          {subtitle}
        </Typography>
      )}
      
      {trend && (
        <Chip
          label={`${trend.direction === 'up' ? '+' : trend.direction === 'down' ? '-' : ''}${trend.value}`}
          color={trend.direction === 'up' ? 'success' : trend.direction === 'down' ? 'error' : 'default'}
          size="small"
          icon={<TrendingUp />}
        />
      )}
    </CardContent>
  </Card>
);

export const DashboardMetrics: React.FC = () => {
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard
          title="Total Revenue"
          value="$124,500"
          subtitle="This year"
          trend={{ direction: 'up', value: '12%' }}
          icon={<AttachMoney />}
          color="success"
        />
      </Grid>
      
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard
          title="Properties"
          value="8"
          subtitle="Under management"
          icon={<Landscape />}
          color="primary"
        />
      </Grid>
      
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard
          title="Active Leases"
          value="12"
          subtitle="Generating revenue"
          trend={{ direction: 'up', value: '2' }}
          icon={<Assignment />}
          color="secondary"
        />
      </Grid>
      
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard
          title="Avg. Revenue/Acre"
          value="$185"
          subtitle="Per year"
          trend={{ direction: 'up', value: '8%' }}
          icon={<TrendingUp />}
          color="warning"
        />
      </Grid>
    </Grid>
  );
};
```

### 5.3 Navigation Components

#### App Navigation

```tsx
// components/AppNavigation.tsx
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Landscape,
  Assignment,
  AccountBalance,
  Settings,
  Logout,
} from '@mui/icons-material';

export const AppNavigation: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const navigationItems = [
    { label: 'Dashboard', icon: <Dashboard />, href: '/dashboard' },
    { label: 'Properties', icon: <Landscape />, href: '/properties' },
    { label: 'Leases', icon: <Assignment />, href: '/leases' },
    { label: 'Section 180', icon: <AccountBalance />, href: '/section-180' },
  ];

  const DrawerContent = () => (
    <Box sx={{ width: 250 }}>
      <List>
        {navigationItems.map((item) => (
          <ListItem button key={item.label} component="a" href={item.href}>
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <>
      <AppBar position="sticky" sx={{ bgcolor: 'background.paper', color: 'text.primary' }}>
        <Toolbar>
          {isMobile && (
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          
          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <img 
              src="/images/birddog-logo-horizontal.svg" 
              alt="BirdDog" 
              style={{ height: 32, marginRight: 16 }}
            />
            <Typography variant="h3" component="div" color="primary.main">
              Teddy
            </Typography>
          </Box>

          {!isMobile && (
            <Box sx={{ display: 'flex', gap: 1, mr: 2 }}>
              {navigationItems.map((item) => (
                <Button
                  key={item.label}
                  startIcon={item.icon}
                  href={item.href}
                  sx={{ color: 'text.primary' }}
                >
                  {item.label}
                </Button>
              ))}
            </Box>
          )}

          <IconButton
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ p: 0 }}
          >
            <Avatar sx={{ bgcolor: 'primary.main' }}>JD</Avatar>
          </IconButton>
          
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
          >
            <MenuItem>
              <ListItemIcon><Settings /></ListItemIcon>
              Settings
            </MenuItem>
            <MenuItem>
              <ListItemIcon><Logout /></ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
      >
        <DrawerContent />
      </Drawer>
    </>
  );
};
```

---

## 6. Layout & Responsive Design

### 6.1 Grid System

```tsx
// layouts/PageLayout.tsx
import { Container, Grid, Box } from '@mui/material';

interface PageLayoutProps {
  children: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  sidebar?: React.ReactNode;
}

export const PageLayout: React.FC<PageLayoutProps> = ({
  children,
  maxWidth = 'lg',
  sidebar,
}) => (
  <Container maxWidth={maxWidth} sx={{ py: 4 }}>
    <Grid container spacing={4}>
      {sidebar && (
        <Grid item xs={12} md={3}>
          <Box sx={{ position: 'sticky', top: 24 }}>
            {sidebar}
          </Box>
        </Grid>
      )}
      <Grid item xs={12} md={sidebar ? 9 : 12}>
        {children}
      </Grid>
    </Grid>
  </Container>
);
```

### 6.2 Responsive Breakpoints

```typescript
// utils/responsive.ts
export const breakpoints = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
  wide: '(min-width: 1440px)',
};

// Usage in components
const isMobile = useMediaQuery(theme.breakpoints.down('md'));
const isTablet = useMediaQuery(theme.breakpoints.between('md', 'lg'));
```

---

## 7. Interaction Patterns

### 7.1 Loading States

```tsx
// components/LoadingStates.tsx
import { Skeleton, Box, Card, CardContent } from '@mui/material';

export const PropertyCardSkeleton: React.FC = () => (
  <Card>
    <Skeleton variant="rectangular" height={200} />
    <CardContent>
      <Skeleton variant="text" height={32} width="80%" />
      <Skeleton variant="text" height={20} width="60%" />
      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Skeleton variant="text" height={20} width={80} />
        <Skeleton variant="text" height={20} width={80} />
      </Box>
    </CardContent>
  </Card>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <Box>
    {Array.from({ length: rows }).map((_, index) => (
      <Box key={index} sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <Skeleton variant="text" width="25%" />
        <Skeleton variant="text" width="20%" />
        <Skeleton variant="text" width="15%" />
        <Skeleton variant="text" width="20%" />
        <Skeleton variant="text" width="20%" />
      </Box>
    ))}
  </Box>
);
```

### 7.2 Error Handling

```tsx
// components/ErrorBoundary.tsx
import { Alert, AlertTitle, Button, Box } from '@mui/material';
import { ErrorOutline, Refresh } from '@mui/icons-material';

interface ErrorBoundaryProps {
  error?: Error;
  onRetry?: () => void;
  title?: string;
  message?: string;
}

export const ErrorBoundary: React.FC<ErrorBoundaryProps> = ({
  error,
  onRetry,
  title = 'Something went wrong',
  message = 'We encountered an unexpected error. Please try again.',
}) => (
  <Alert 
    severity="error" 
    icon={<ErrorOutline />}
    sx={{ 
      borderRadius: 2,
      '& .MuiAlert-message': { width: '100%' }
    }}
  >
    <AlertTitle>{title}</AlertTitle>
    <Box sx={{ mb: 2 }}>
      {message}
      {error && process.env.NODE_ENV === 'development' && (
        <Box component="pre" sx={{ mt: 1, fontSize: '0.75rem', opacity: 0.7 }}>
          {error.message}
        </Box>
      )}
    </Box>
    {onRetry && (
      <Button
        variant="outlined"
        size="small"
        startIcon={<Refresh />}
        onClick={onRetry}
        sx={{ mt: 1 }}
      >
        Try Again
      </Button>
    )}
  </Alert>
);

// Form field error state
export const FieldError: React.FC<{ message: string }> = ({ message }) => (
  <Typography 
    variant="caption" 
    color="error" 
    sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      mt: 0.5,
      '& svg': { fontSize: 16, mr: 0.5 }
    }}
  >
    <ErrorOutline />
    {message}
  </Typography>
);
```

### 7.3 Notification System

```tsx
// components/NotificationProvider.tsx
import { Snackbar, Alert, AlertColor } from '@mui/material';
import { createContext, useContext, useState } from 'react';

interface Notification {
  id: string;
  message: string;
  severity: AlertColor;
  duration?: number;
}

interface NotificationContextType {
  showNotification: (message: string, severity?: AlertColor) => void;
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showWarning: (message: string) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const showNotification = (message: string, severity: AlertColor = 'info') => {
    const id = Date.now().toString();
    const notification: Notification = { id, message, severity };
    setNotifications(prev => [...prev, notification]);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const contextValue: NotificationContextType = {
    showNotification,
    showSuccess: (message) => showNotification(message, 'success'),
    showError: (message) => showNotification(message, 'error'),
    showWarning: (message) => showNotification(message, 'warning'),
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      {notifications.map((notification) => (
        <Snackbar
          key={notification.id}
          open={true}
          autoHideDuration={notification.duration || 6000}
          onClose={() => removeNotification(notification.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Alert 
            onClose={() => removeNotification(notification.id)}
            severity={notification.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      ))}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider');
  }
  return context;
};
```

---

## 8. Accessibility Guidelines

### 8.1 WCAG 2.1 AA Compliance

```typescript
// accessibility/constants.ts
export const accessibilityStandards = {
  // Color contrast ratios
  colorContrast: {
    normal: 4.5, // AA standard for normal text
    large: 3.0,  // AA standard for large text (18pt+ or 14pt+ bold)
  },
  
  // Touch target sizes (mobile)
  touchTargets: {
    minimum: 44, // 44px minimum touch target
    recommended: 48, // 48px recommended
  },
  
  // Focus indicators
  focusIndicator: {
    width: 2,
    color: 'primary.main',
    style: 'solid',
  },
};
```

### 8.2 Accessible Component Patterns

```tsx
// components/AccessibleButton.tsx
import { Button, ButtonProps } from '@mui/material';
import { forwardRef } from 'react';

interface AccessibleButtonProps extends ButtonProps {
  'aria-label'?: string;
  'aria-describedby'?: string;
  loading?: boolean;
}

export const AccessibleButton = forwardRef<HTMLButtonElement, AccessibleButtonProps>(
  ({ loading, children, 'aria-label': ariaLabel, ...props }, ref) => (
    <Button
      ref={ref}
      aria-label={ariaLabel || (typeof children === 'string' ? children : undefined)}
      aria-busy={loading}
      disabled={loading || props.disabled}
      sx={{
        minHeight: 44, // Minimum touch target
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: 2,
        },
        ...props.sx,
      }}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </Button>
  )
);

// Form field with proper labeling
export const AccessibleTextField: React.FC<{
  label: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  [key: string]: any;
}> = ({ label, error, helperText, required, ...props }) => {
  const fieldId = `field-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = error ? `${fieldId}-error` : undefined;
  const helperId = helperText ? `${fieldId}-helper` : undefined;

  return (
    <Box>
      <TextField
        id={fieldId}
        label={label}
        required={required}
        error={!!error}
        helperText={error || helperText}
        aria-describedby={[errorId, helperId].filter(Boolean).join(' ') || undefined}
        sx={{
          '& .MuiOutlinedInput-root': {
            '&.Mui-focused fieldset': {
              borderWidth: 2,
            },
          },
        }}
        {...props}
      />
    </Box>
  );
};
```

### 8.3 Screen Reader Support

```tsx
// components/ScreenReaderOnly.tsx
import { Box } from '@mui/material';

export const ScreenReaderOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box
    component="span"
    sx={{
      position: 'absolute',
      width: 1,
      height: 1,
      padding: 0,
      margin: -1,
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: 0,
    }}
  >
    {children}
  </Box>
);

// Skip navigation link
export const SkipLink: React.FC = () => (
  <Box
    component="a"
    href="#main-content"
    sx={{
      position: 'absolute',
      top: -40,
      left: 6,
      zIndex: 1000,
      padding: '8px 16px',
      backgroundColor: 'primary.main',
      color: 'primary.contrastText',
      textDecoration: 'none',
      borderRadius: 1,
      '&:focus': {
        top: 6,
      },
    }}
  >
    Skip to main content
  </Box>
);
```

---

## 9. Implementation Guide

### 9.1 Project Setup

```bash
# Install dependencies
npm install @mui/material @emotion/react @emotion/styled
npm install @mui/icons-material
npm install @fontsource/inter @fontsource/obviously

# Install additional packages
npm install react-dropzone
npm install @mui/x-data-grid @mui/x-date-pickers
```

### 9.2 Theme Provider Setup

```tsx
// app/layout.tsx (NextJS 15 App Router)
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { teddyTheme } from '@/theme';
import { NotificationProvider } from '@/components/NotificationProvider';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider theme={teddyTheme}>
          <CssBaseline />
          <NotificationProvider>
            {children}
          </NotificationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

### 9.3 Font Loading

```tsx
// app/fonts.ts
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';

export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const obviously = localFont({
  src: [
    {
      path: '../public/fonts/Obviously-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/Obviously-SemiBold.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../public/fonts/Obviously-Bold.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-obviously',
  display: 'swap',
});
```

### 9.4 Component Customization

```typescript
// theme/components.ts
import { Components, Theme } from '@mui/material/styles';

export const components: Components<Theme> = {
  MuiButton: {
    styleOverrides: {
      root: {
        textTransform: 'none',
        borderRadius: 8,
        fontWeight: 600,
        minHeight: 44,
      },
      contained: {
        boxShadow: 'none',
        '&:hover': {
          boxShadow: '0px 2px 8px rgba(255, 75, 0, 0.24)',
        },
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        boxShadow: '0px 1px 3px rgba(0, 0, 58, 0.12)',
        '&:hover': {
          boxShadow: '0px 4px 12px rgba(0, 0, 58, 0.16)',
        },
      },
    },
  },
  MuiTextField: {
    styleOverrides: {
      root: {
        '& .MuiOutlinedInput-root': {
          borderRadius: 8,
        },
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 6,
        fontWeight: 500,
      },
    },
  },
};
```

---

## 10. Code Examples

### 10.1 Complete Page Example

```tsx
// app/properties/page.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  TextField,
  InputAdornment,
  Fab,
} from '@mui/material';
import { Search, Add, FilterList } from '@mui/icons-material';
import { PageLayout } from '@/components/layouts/PageLayout';
import { PropertyCard } from '@/components/PropertyCard';
import { PropertyCardSkeleton } from '@/components/LoadingStates';
import { useNotification } from '@/components/NotificationProvider';

export default function PropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { showSuccess, showError } = useNotification();

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setProperties(mockProperties);
      setLoading(false);
    }, 1000);
  }, []);

  const handleEdit = (id: string) => {
    // Navigate to edit page
    showSuccess('Opening property editor...');
  };

  const handleView = (id: string) => {
    // Navigate to property details
    showSuccess('Loading property details...');
  };

  const filteredProperties = properties.filter(property =>
    property.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <PageLayout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h1" gutterBottom>
          Your Properties
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your land assets and create new lease opportunities
        </Typography>
      </Box>

      <Box sx={{ mb: 4, display: 'flex', gap: 2, alignItems: 'center' }}>
        <TextField
          placeholder="Search properties..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
          sx={{ flexGrow: 1, maxWidth: 400 }}
        />
        <Button
          variant="outlined"
          startIcon={<FilterList />}
        >
          Filters
        </Button>
        <Button
          variant="contained"
          startIcon={<Add />}
          href="/properties/new"
        >
          Add Property
        </Button>
      </Box>

      <Grid container spacing={3}>
        {loading ? (
          Array.from({ length: 6 }).map((_, index) => (
            <Grid item xs={12} sm={6} lg={4} key={index}>
              <PropertyCardSkeleton />
            </Grid>
          ))
        ) : (
          filteredProperties.map((property) => (
            <Grid item xs={12} sm={6} lg={4} key={property.id}>
              <PropertyCard
                property={property}
                onEdit={handleEdit}
                onView={handleView}
              />
            </Grid>
          ))
        )}
      </Grid>

      {!loading && filteredProperties.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h3" gutterBottom>
            No properties found
          </Typography>
          <Typography variant="body1" color="text.secondary" gutterBottom>
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by adding your first property'}
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            href="/properties/new"
            sx={{ mt: 2 }}
          >
            Add Property
          </Button>
        </Box>
      )}

      <Fab
        color="primary"
        aria-label="add property"
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          display: { xs: 'flex', md: 'none' },
        }}
        href="/properties/new"
      >
        <Add />
      </Fab>
    </PageLayout>
  );
}

const mockProperties = [
  {
    id: '1',
    name: 'Sunset Farmland',
    location: 'Iowa County, IA',
    totalAcres: 240,
    tillableAcres: 220,
    activeLeases: 2,
    status: 'active' as const,
    imageUrl: '/images/property-1.jpg',
  },
  // ... more mock data
];
```

### 10.2 Custom Hook Example

```tsx
// hooks/usePropertyForm.ts
import { useState, useCallback } from 'react';
import { useNotification } from '@/components/NotificationProvider';

interface PropertyFormData {
  name: string;
  description: string;
  location: {
    address: string;
    coordinates: [number, number];
  };
  acreage: {
    total: number;
    tillable: number;
    pasture: number;
  };
  documents: File[];
  photos: File[];
}

export const usePropertyForm = (initialData?: Partial<PropertyFormData>) => {
  const [formData, setFormData] = useState<PropertyFormData>({
    name: '',
    description: '',
    location: { address: '', coordinates: [0, 0] },
    acreage: { total: 0, tillable: 0, pasture: 0 },
    documents: [],
    photos: [],
    ...initialData,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const { showSuccess, showError } = useNotification();

  const updateField = useCallback((field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when field is updated
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  }, [errors]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Property name is required';
    }

    if (formData.acreage.total <= 0) {
      newErrors.totalAcres = 'Total acreage must be greater than 0';
    }

    if (formData.acreage.tillable > formData.acreage.total) {
      newErrors.tillableAcres = 'Tillable acres cannot exceed total acres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const submit = useCallback(async () => {
    if (!validate()) {
      showError('Please fix the errors before submitting');
      return false;
    }

    setLoading(true);
    try {
      // API call would go here
      await new Promise(resolve => setTimeout(resolve, 2000));
      showSuccess('Property saved successfully!');
      return true;
    } catch (error) {
      showError('Failed to save property. Please try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, [formData, validate, showSuccess, showError]);

  return {
    formData,
    errors,
    loading,
    updateField,
    validate,
    submit,
  };
};
```

---

## Conclusion

This comprehensive style guide provides a complete foundation for building the Teddy platform with MaterialUI 7+ and NextJS 15. The design system ensures:

- **Brand Consistency**: Faithful implementation of BirdDog's visual identity
- **User Experience**: Optimized workflows for landowner tasks
- **Accessibility**: WCAG 2.1 AA compliance built-in
- **Performance**: Leveraging React 19 and NextJS 15 optimizations
- **Maintainability**: Component-based architecture with clear patterns

### Next Steps

1. **Implementation**: Begin with the theme setup and core components
2. **Testing**: Implement accessibility testing and user testing
3. **Documentation**: Create Storybook documentation for components
4. **Iteration**: Gather feedback and refine based on user needs

### Resources

- [MaterialUI 7+ Documentation](https://mui.com/)
- [NextJS 15 Documentation](https://nextjs.org/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [BirdDog Brand Assets](./BirdDog%20-%20Brand%20Guide.pdf)

---

*This style guide is a living document that should be updated as the platform evolves and new patterns emerge.*
