# Teddy Platform - AI Prompt Guide for UI/UX Generation

## Overview

This guide provides comprehensive prompts for generating high-fidelity UI/UX components using Material-UI 7+ with React/Next.js. Each prompt is optimized for use with Claude (Sonnet) in Cline via VSCode.

## Prompt Structure Template

Each prompt follows this structure:
1. **Context**: Platform context and user persona
2. **Component**: Specific component/page to generate
3. **Requirements**: Functional and design requirements
4. **Material-UI**: Specific MUI components to use
5. **State Management**: Data and state requirements
6. **Interactions**: User interactions and behaviors
7. **Responsive**: Mobile-first responsive requirements

---

## 1. First Touch Flow

### 1.1 Landing Page

```markdown
Create a high-fidelity landing page component for BirdDog's Teddy platform using Material-UI 7+ and Next.js 14.

Context:
- Teddy is a land management platform for landowners to monetize their properties
- Target users: Landowners with 100-5000 acres looking to generate revenue
- Brand: Professional, trustworthy, modern agricultural tech

Component Requirements:
- Hero section with compelling value proposition
- Feature cards highlighting key services (ag leases, tax optimization)
- Social proof section with testimonials
- Clear CTA to start registration
- Footer with company info and links

Material-UI Components:
- Use Container with maxWidth="lg" for content
- AppBar with transparent background transitioning to solid on scroll
- Button variants: contained for primary CTA, outlined for secondary
- Card components for feature showcases
- Typography: h1 for hero (48px desktop, 32px mobile)
- Grid v2 for responsive layouts
- useTheme hook for custom theme colors: primary=#2E7D32, secondary=#FFA726

Interactions:
- Smooth scroll to sections on nav click
- Hover effects on cards with elevation change (2 to 8)
- Parallax effect on hero background image
- Animated number counters for stats

Responsive Design:
- Mobile-first with breakpoints: xs, sm, md, lg, xl
- Stack navigation items in mobile drawer
- Single column cards on mobile, 3 columns on desktop
- Touch-friendly tap targets (min 48px)

Include:
- Loading skeletons for dynamic content
- Error boundaries for resilient rendering
- SEO meta tags in Next.js Head
- Accessibility: ARIA labels, keyboard navigation
```

### 1.2 Feature Comparison Page

```markdown
Generate a feature comparison page component for Teddy platform using Material-UI 7+ that showcases different service tiers.

Context:
- Three service levels: Basic (free), Professional, Enterprise
- Highlight value proposition of each tier
- Drive conversions to Professional tier

Component Requirements:
- Sticky header with tier names
- Feature rows with checkmarks/crosses
- Pricing information with annual discount
- Prominent CTAs for each tier
- FAQ section below comparison

Material-UI Components:
- Table with stickyHeader for comparison grid
- Chip components for feature tags
- ToggleButtonGroup for monthly/annual toggle
- Accordion for FAQ section
- Tooltip for feature explanations
- CheckCircleIcon and CancelIcon from @mui/icons-material
- Paper with elevation={3} for pricing cards

State Management:
- useState for billing period toggle
- Feature data in static JSON structure
- Hover states for additional info

Styling:
- Highlight recommended tier with primary color border
- Zebra striping on table rows
- Smooth transitions on hover (0.3s ease)
- Custom styled components for pricing badges

Responsive:
- Horizontal scroll on mobile for table
- Collapsible rows on small screens
- Touch-friendly toggle buttons
- Minimum column width of 120px
```

### 1.3 About/Trust Page

```markdown
Create a trust-building about page for Teddy using Material-UI 7+ highlighting BirdDog's expertise and credibility.

Context:
- Establish BirdDog as trusted partner for landowners
- Showcase team expertise and company values
- Include security certifications and partnerships

Component Requirements:
- Company mission statement hero
- Team member cards with photos
- Timeline of company milestones
- Security/compliance badges
- Partner logos carousel
- Contact information section

Material-UI Components:
- Avatar components for team photos (size="large")
- Timeline component for company history
- ImageList for partner logos
- Card with CardMedia for team profiles
- Divider components between sections
- Box with gradient backgrounds
- Fab for "Contact Us" floating button

Animations:
- Fade-in on scroll using Intersection Observer
- Carousel auto-play for partner logos
- Hover scale transform on team cards
- Number counter animation for stats

Layout:
- Asymmetric grid for visual interest
- Full-width sections with contained content
- Alternating left/right content blocks
- White space for professional feel
```

---

## 2. Onboarding Flow

### 2.1 Registration Page

```markdown
Build a user registration page for Teddy platform using Material-UI 7+ with multi-step form validation.

Context:
- First step in landowner onboarding
- Collect essential account information
- Support social login options
- Progressive disclosure to reduce friction

Component Requirements:
- Email/password fields with validation
- Social login buttons (Google, Apple)
- Terms acceptance checkbox
- Password strength indicator
- Already have account? login link

Material-UI Components:
- TextField with outlined variant
- InputAdornment for icons
- LinearProgress for password strength
- Checkbox with custom styling
- LoadingButton from @mui/lab
- Alert for validation messages
- Divider with "OR" text
- IconButton for password visibility toggle

Form Validation:
- Real-time email format validation
- Password requirements: 8+ chars, mixed case, number, special
- Disable submit until valid
- Error helper text on blur
- Success feedback on field completion

State Management:
```typescript
interface RegistrationForm {
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  errors: Record<string, string>;
  isSubmitting: boolean;
}
```

Styling:
- Max-width 400px centered container
- Consistent 16px spacing between fields
- Social buttons full-width with logos
- Smooth error message transitions
- Focus visible outlines for accessibility
```

### 2.2 Email Verification

```markdown
Create an email verification page component for Teddy using Material-UI 7+ with automatic code input handling.

Context:
- Post-registration email verification
- Support both magic link and code entry
- Resend functionality with cooldown
- Clear success/error states

Component Requirements:
- 6-digit code input boxes
- Auto-advance on input
- Resend code button with timer
- Success animation on verification
- Error handling for invalid codes

Material-UI Components:
- TextField with inputProps maxLength={1}
- Stack with spacing={2} for code boxes
- CircularProgress for loading states
- Snackbar for notifications
- Button with countdown timer
- CheckCircleIcon for success
- Container with maxWidth="sm"

Interactions:
- Auto-focus next input on entry
- Paste handling for full code
- Backspace to previous field
- Submit on last digit entry
- Haptic feedback on mobile (navigator.vibrate)

Code Input Styling:
```css
- Width: 56px, height: 56px
- Font-size: 24px, text-align: center
- Border: 2px solid on focus
- Transition: all 0.2s ease
```

Timer Logic:
- 60-second cooldown for resend
- Visual countdown in button text
- Store attempts in sessionStorage
- Rate limit after 3 attempts
```

### 2.3 Onboarding Wizard

```markdown
Generate a multi-step onboarding wizard for Teddy platform using Material-UI 7+ with progress tracking.

Context:
- 5-step process: Profile, Property, Services, Preferences, Complete
- Save progress between steps
- Skip optional steps
- Mobile-optimized experience

Component Requirements:
- Stepper component with step labels
- Form components for each step
- Progress bar showing completion
- Next/Previous navigation
- Skip option for optional steps
- Review screen before completion

Material-UI Components:
- Stepper with alternativeLabel on desktop
- MobileStepper for mobile view
- Card for step content container
- Fade transition between steps
- Select for dropdown choices
- Radio/RadioGroup for single choice
- Autocomplete for location search
- DatePicker from @mui/x-date-pickers

Step Components:
```typescript
interface OnboardingStep {
  id: string;
  label: string;
  component: React.FC<StepProps>;
  optional: boolean;
  validation: (data: any) => boolean;
}
```

Progress Persistence:
- Save to localStorage on each step
- Resume from last incomplete step
- Clear on successful completion
- Dirty state detection

Responsive Behavior:
- Vertical stepper on mobile
- Swipe gestures for navigation
- Condensed form layouts
- Full-screen steps on small devices
```

### 2.4 Welcome Dashboard

```markdown
Create a welcome dashboard for newly onboarded Teddy users using Material-UI 7+ with guided tour elements.

Context:
- First experience post-onboarding
- Highlight key actions to take
- Show personalized recommendations
- Include getting started checklist

Component Requirements:
- Personalized welcome message
- Getting started task list
- Quick action cards
- Empty state prompts
- Interactive platform tour
- Resource links section

Material-UI Components:
- Grid v2 for dashboard layout
- Paper with elevation for cards
- List with ListItemIcon for tasks
- LinearProgress for completion
- SpeedDial for quick actions
- Backdrop for tour overlay
- Badge for notification counts
- Skeleton for loading states

Tour Implementation:
- Popper for tooltip positioning
- Backdrop with blur effect
- Next/Skip tour navigation
- Highlight active elements
- Progress dots indicator

Dashboard Cards:
- "Add Your First Property" CTA
- "Explore Services" with icons
- "Complete Profile" progress
- "Learning Resources" links

Personalization:
- Use user's name in welcome
- Show relevant services based on profile
- Regional-specific content
- Time-based greetings
```

---

## 3. Property Management Flow

### 3.1 Properties Dashboard

```markdown
Build a properties dashboard for Teddy platform using Material-UI 7+ displaying all user properties with actions.

Context:
- Central hub for property management
- Support list and grid views
- Quick actions per property
- Filtering and search capabilities

Component Requirements:
- Toggle between grid/list views
- Property cards with key metrics
- Search bar with filters
- Sort options dropdown
- Bulk action toolbar
- Empty state for new users

Material-UI Components:
- ToggleButtonGroup for view switch
- Card with CardActions for properties
- ImageListItem for grid view
- DataGrid from @mui/x-data-grid for list
- TextField with search InputAdornment
- Menu for sort options
- Chip for active filters
- SpeedDialAction for property actions

Property Card Structure:
```typescript
interface PropertyCard {
  id: string;
  name: string;
  imageUrl: string;
  acreage: number;
  location: string;
  status: 'active' | 'draft' | 'inactive';
  revenue: number;
  nextAction: string;
}
```

Interactions:
- Hover elevation change
- Long-press for multi-select
- Swipe actions on mobile
- Lazy load images
- Infinite scroll pagination

Responsive Grid:
- 1 column mobile
- 2 columns tablet  
- 3-4 columns desktop
- Consistent card heights
```

### 3.2 Add/Edit Property Form

```markdown
Generate a comprehensive property form for Teddy using Material-UI 7+ with map integration and multi-step flow.

Context:
- Complex form requiring step-by-step guidance
- Map-based parcel selection
- Document upload capabilities
- Save draft functionality

Component Requirements:
- Multi-step form with validation
- Interactive map for boundaries
- Photo/document upload area
- Acreage calculator
- Feature checkboxes
- Address autocomplete

Material-UI Components:
- Stepper for form steps
- TextField variants for inputs
- Autocomplete for address lookup
- FileUpload custom component
- FormControlLabel with Checkbox
- Select for property type
- Slider for numeric inputs
- Dialog for map fullscreen
- LoadingButton for save actions

Map Integration:
```typescript
// Map container with drawing tools
<Box sx={{ height: 400, position: 'relative' }}>
  <MapContainer>
    <DrawingTools />
    <ParcelLayer />
  </MapContainer>
  <Fab 
    size="small" 
    sx={{ position: 'absolute', bottom: 16, right: 16 }}
    onClick={handleFullscreen}
  >
    <FullscreenIcon />
  </Fab>
</Box>
```

File Upload:
- Drag and drop zone
- Preview thumbnails
- Progress indicators
- File type validation
- Multiple file selection

Form State:
- Auto-save every 30 seconds
- Unsaved changes warning
- Validation on step change
- Progress persistence
```

### 3.3 Property Detail View

```markdown
Create a detailed property view page for Teddy using Material-UI 7+ with comprehensive information display.

Context:
- Complete property information hub
- Quick access to all property actions
- Visual data representation
- Document management section

Component Requirements:
- Hero image carousel
- Property stats cards
- Information tabs
- Action buttons toolbar
- Document list/viewer
- Activity timeline
- Revenue charts

Material-UI Components:
- Tabs with TabPanel for sections
- ImageList for photo gallery
- Breadcrumbs for navigation
- SpeedDial for floating actions
- Timeline for activity history
- DataGrid for documents
- Chart components (recharts)
- Drawer for document preview

Tab Structure:
1. Overview - key metrics, description
2. Details - full property information  
3. Documents - files and records
4. Analytics - revenue and usage data
5. Activity - timeline of changes

Stats Cards:
```typescript
<Grid container spacing={3}>
  <Grid item xs={6} md={3}>
    <Paper sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="h4">{acreage}</Typography>
      <Typography color="text.secondary">Total Acres</Typography>
    </Paper>
  </Grid>
  // More stat cards...
</Grid>
```

Action Toolbar:
- Edit Property
- Create Lease
- View Analytics  
- Share Property
- Archive/Delete
```

### 3.4 Property Analytics Dashboard

```markdown
Build an analytics dashboard for individual properties in Teddy using Material-UI 7+ with interactive charts.

Context:
- Data-driven insights for property performance
- Revenue tracking and projections
- Comparative analysis features
- Export capabilities for reports

Component Requirements:
- Date range picker
- Revenue charts (line, bar)
- Occupancy/usage heatmap
- Comparison metrics
- Downloadable reports
- Key insights cards

Material-UI Components:
- DateRangePicker from @mui/x-date-pickers
- Paper for chart containers
- ToggleButtonGroup for chart type
- Select for metric selection
- Table for detailed data
- Tooltip for data points
- IconButton for export actions
- Skeleton for loading states

Chart Configuration:
```typescript
// Revenue trend chart
<Paper sx={{ p: 2, height: 400 }}>
  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
    <Typography variant="h6">Revenue Trend</Typography>
    <ToggleButtonGroup size="small">
      <ToggleButton value="month">Month</ToggleButton>
      <ToggleButton value="quarter">Quarter</ToggleButton>
      <ToggleButton value="year">Year</ToggleButton>
    </ToggleButtonGroup>
  </Box>
  <ResponsiveContainer>
    <LineChart data={revenueData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="date" />
      <YAxis />
      <Tooltip />
      <Line type="monotone" dataKey="revenue" stroke="#2E7D32" />
    </LineChart>
  </ResponsiveContainer>
</Paper>
```

Insights Cards:
- Best performing month
- Revenue vs last period
- Utilization rate
- Projected annual revenue

Export Options:
- PDF report generation
- CSV data export
- Chart image download
- Email scheduled reports
```

---

## 4. Common Components

### 4.1 Navigation Shell

```markdown
Create a responsive navigation shell for Teddy platform using Material-UI 7+ with role-based menu items.

Context:
- Persistent navigation across all pages
- Mobile-responsive with drawer
- User profile menu
- Notification center

Component Requirements:
- AppBar with logo and menu
- Drawer for mobile navigation
- User avatar with dropdown
- Notification badge and panel
- Breadcrumb navigation
- Quick search bar

Material-UI Components:
- AppBar with Toolbar
- Drawer with SwipeableDrawer
- Avatar for user profile
- Badge for notifications
- Menu and MenuItem
- IconButton for actions
- Breadcrumbs component
- Autocomplete for search

Implementation:
```typescript
const NavigationShell: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Logo />
          <Box sx={{ flexGrow: 1 }} />
          <SearchBar />
          <NotificationCenter />
          <UserMenu />
        </Toolbar>
      </AppBar>
      <NavigationDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar /> {/* Spacer */}
        <Breadcrumbs />
        {children}
      </Box>
    </Box>
  );
};
```

Menu Structure:
- Dashboard
- Properties
- Leases (if applicable)
- Section 180
- Reports
- Settings
- Help & Support
```

### 4.2 Empty States

```markdown
Generate reusable empty state components for Teddy using Material-UI 7+ with contextual CTAs.

Context:
- Guide users to take action
- Visually appealing placeholders
- Context-specific messaging
- Clear next steps

Component Variants:
1. No properties yet
2. No search results
3. No notifications
4. Error states
5. Loading states

Material-UI Implementation:
```typescript
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 400,
      textAlign: 'center',
      p: 4,
    }}
  >
    <Box sx={{ 
      fontSize: 64, 
      color: 'action.disabled',
      mb: 2 
    }}>
      {icon}
    </Box>
    <Typography variant="h5" gutterBottom>
      {title}
    </Typography>
    <Typography 
      variant="body1" 
      color="text.secondary" 
      sx={{ mb: 3, maxWidth: 400 }}
    >
      {description}
    </Typography>
    {action && (
      <Button 
        variant="contained" 
        size="large"
        onClick={action.onClick}
        startIcon={<AddIcon />}
      >
        {action.label}
      </Button>
    )}
  </Box>
);
```

Usage Examples:
- No Properties: HomeWorkIcon, "Add your first property"
- No Results: SearchOffIcon, "Try different filters"
- Error: ErrorOutlineIcon, "Something went wrong"
```

### 4.3 Form Validation Patterns

```markdown
Create standardized form validation components for Teddy using Material-UI 7+ with real-time feedback.

Context:
- Consistent validation across platform
- User-friendly error messages
- Progressive enhancement
- Accessibility compliant

Validation Components:
- Email validation field
- Password with requirements
- Phone number formatting
- Currency input
- Acreage with units

Implementation Pattern:
```typescript
const ValidatedTextField: React.FC<ValidatedFieldProps> = ({
  name,
  label,
  value,
  onChange,
  validator,
  ...props
}) => {
  const [error, setError] = useState<string>('');
  const [touched, setTouched] = useState(false);

  const handleBlur = () => {
    setTouched(true);
    const validationError = validator(value);
    setError(validationError || '');
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event);
    if (touched) {
      const validationError = validator(event.target.value);
      setError(validationError || '');
    }
  };

  return (
    <TextField
      name={name}
      label={label}
      value={value}
      onChange={handleChange}
      onBlur={handleBlur}
      error={touched && !!error}
      helperText={touched && error}
      InputProps={{
        endAdornment: touched && !error && (
          <InputAdornment position="end">
            <CheckCircleIcon color="success" />
          </InputAdornment>
        ),
      }}
      {...props}
    />
  );
};
```

Validator Functions:
```typescript
const validators = {
  email: (value: string) => 
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? 'Invalid email' : '',
  
  required: (value: string) => 
    !value.trim() ? 'This field is required' : '',
  
  minLength: (min: number) => (value: string) => 
    value.length < min ? `Minimum ${min} characters` : '',
  
  acreage: (value: string) => {
    const num = parseFloat(value);
    return isNaN(num) || num <= 0 ? 'Enter valid acreage' : '';
  }
};
```
```

---

## 5. Responsive Design Patterns

### 5.1 Breakpoint Usage

```markdown
Implement consistent responsive breakpoints across Teddy platform using Material-UI 7+ theme system.

Breakpoint Standards:
- xs: 0-599px (mobile)
- sm: 600-899px (tablet portrait)
- md: 900-1199px (tablet landscape)
- lg: 1200-1535px (desktop)
- xl: 1536px+ (large desktop)

Common Patterns:
```typescript
// Grid responsive columns
<Grid container spacing={{ xs: 2, md: 3 }}>
  <Grid item xs={12} sm={6} md={4}>
    <PropertyCard />
  </Grid>
</Grid>

// Typography responsive sizing
<Typography 
  variant="h1" 
  sx={{ 
    fontSize: { 
      xs: '2rem',     // 32px mobile
      sm: '2.5rem',   // 40px tablet
      md: '3rem',     // 48px desktop
    } 
  }}
>

// Conditional rendering
const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
{isMobile ? <MobileNav /> : <DesktopNav />}

// Responsive spacing
<Box sx={{ 
  p: { xs: 2, sm: 3, md: 4 },
  m: { xs: 1, md: 2 }
}}>
```
```

### 5.2 Mobile-First Patterns

```markdown
Design mobile-first UI patterns for Teddy platform ensuring optimal mobile experience.

Touch Targets:
- Minimum 48x48px tap targets
- 8px spacing between targets
- Larger CTAs on mobile (56px height)

Mobile Navigation:
- Bottom tab bar for primary actions
- Swipe gestures for navigation
- Full-screen modals vs desktop dialogs
- Sticky headers with condensed info

Mobile Optimizations:
```typescript
// Mobile-optimized data table
<TableContainer>
  <Table>
    <TableHead>
      <TableRow>
        <TableCell>Property</TableCell>
        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
          Location
        </TableCell>
        <TableCell>Actions</TableCell>
      </TableRow>
    </TableHead>
  </Table>
</TableContainer>

// Touch-friendly form
<TextField
  fullWidth
  sx={{
    '& .MuiInputBase-input': {
      fontSize: 16, // Prevents zoom on iOS
      py: 2,       // Larger touch target
    }
  }}
/>

// Mobile action sheet
<SwipeableDrawer
  anchor="bottom"
  open={mobileMenuOpen}
  onClose={() => setMobileMenuOpen(false)}
  onOpen={() => setMobileMenuOpen(true)}
  disableSwipeToOpen={false}
  sx={{
    '& .MuiDrawer-paper': {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    }
  }}
>
  <ActionsList />
</SwipeableDrawer>
```
```

---

## 6. Accessibility Patterns

### 6.1 ARIA Implementation

```markdown
Ensure WCAG 2.1 AA compliance across Teddy platform with proper ARIA implementation.

Key Patterns:
```typescript
// Accessible form fields
<TextField
  id="property-name"
  label="Property Name"
  required
  aria-required="true"
  aria-describedby="property-name-helper"
  error={!!errors.name}
  aria-invalid={!!errors.name}
/>
<FormHelperText id="property-name-helper">
  Enter a descriptive name for your property
</FormHelperText>

// Keyboard navigation
<IconButton
  aria-label="Open navigation menu"
  onClick={handleMenuOpen}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleMenuOpen();
    }
  }}
>

// Screen reader announcements
<Box
  role="status"
  aria-live="polite"
  aria-atomic="true"
  sx={{ position: 'absolute', left: '-10000px' }}
>
  {announcement}
</Box>

// Focus management
useEffect(() => {
  if (modalOpen) {
    const firstInput = modalRef.current?.querySelector('input');
    firstInput?.focus();
  }
}, [modalOpen]);
```
```

### 6.2 Color Contrast

```markdown
Maintain proper color contrast ratios throughout Teddy platform UI.

Theme Configuration:
```typescript
const theme = createTheme({
  palette: {
    primary: {
      main: '#2E7D32',      // 7.5:1 on white
      light: '#4CAF50',     // 4.5:1 on white
      dark: '#1B5E20',      // 12.6:1 on white
      contrastText: '#fff',
    },
    text: {
      primary: 'rgba(0, 0, 0, 0.87)',   // 13:1 on white
      secondary: 'rgba(0, 0, 0, 0.6)',  // 7:1 on white
    },
    error: {
      main: '#D32F2F',      // 4.5:1 on white
      dark: '#B71C1C',      // 6.5:1 on white
    },
  },
});
```
```

---

## 7. Performance Patterns

### 7.1 Lazy Loading

```markdown
Implement performance optimizations for Teddy platform using React and Material-UI patterns.

Code Splitting:
```typescript
// Lazy load heavy components
const PropertyAnalytics = lazy(() => import('./PropertyAnalytics'));
const MapComponent = lazy(() => import('./MapComponent'));

// Use with Suspense
<Suspense fallback={<CircularProgress />}>
  <PropertyAnalytics propertyId={id} />
</Suspense>

// Lazy load images
<Box
  component="img"
  loading="lazy"
  src={propertyImage}
  alt={propertyName}
  sx={{ width: '100%', height: 'auto' }}
/>

// Virtual scrolling for lists
import { VariableSizeList } from 'react-window';

<VariableSizeList
  height={600}
  itemCount={properties.length}
  itemSize={(index) => rowHeights[index]}
  width="100%"
>
  {PropertyRow}
</VariableSizeList>
```
```

### 7.2 Optimistic Updates

```markdown
Implement optimistic UI updates for better perceived performance.

Pattern Example:
```typescript
const updateProperty = async (propertyId: string, updates: Partial<Property>) => {
  // Optimistic update
  setProperties(prev => 
    prev.map(p => p.id === propertyId ? { ...p, ...updates } : p)
  );

  try {
    const response = await api.updateProperty(propertyId, updates);
    // Update with server response
    setProperties(prev => 
      prev.map(p => p.id === propertyId ? response.data : p)
    );
  } catch (error) {
    // Revert on error
    setProperties(prev => 
      prev.map(p => p.id === propertyId ? originalProperty : p)
    );
    showError('Failed to update property');
  }
};
```
```

---

## Usage Guidelines

### For Developers Using These Prompts:

1. **Copy the entire prompt** including context and requirements
2. **Customize values** like colors, spacing, and specific business logic
3. **Add to the prompt** any specific integrations or dependencies
4. **Request iterations** by specifying what to adjust
5. **Combine prompts** for complete page implementations

### Best Practices:

1. Always include TypeScript interfaces in your prompts
2. Specify exact MUI component versions if needed
3. Include error states and loading states
4. Request responsive behavior explicitly
5. Ask for accessibility features to be included

### Example Usage in Cline:

```
"Using the Landing Page prompt from the Teddy AI guide, generate the complete 
component with the following modifications:
1. Use our actual brand colors: primary=#1B5E20, secondary=#FF6F00
2. Include integration with our Next.js API routes
3. Add Segment analytics tracking on CTA clicks
4. Include unit tests using Jest and React Testing Library"
```