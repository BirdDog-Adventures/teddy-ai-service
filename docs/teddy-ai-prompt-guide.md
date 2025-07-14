# Teddy Platform - AI Prompt Guide for Vercel Full-Stack Development

## Overview

This guide provides comprehensive prompts for generating high-fidelity UI/UX components and Vercel full-stack features using Material-UI 7+ with Next.js 15. Each prompt is optimized for use with Claude (Sonnet) in Cline via VSCode and reflects the updated Vercel-first architecture with micro-frontend capabilities.

## Updated Architecture Context

The Teddy Platform now uses:

- **Vercel Full-Stack**: Next.js 15 with API routes and Edge Functions
- **Serverless Database**: Neon PostgreSQL or Supabase
- **File Storage**: Vercel Blob Storage
- **Deployment**: Git-based with automatic preview environments
- **Micro-Frontend Ready**: Progressive extraction strategy for scale
- **Cost Optimization**: 77% cost reduction vs traditional cloud infrastructure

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

## 1. Property Discovery & First-Touch Experience

### 1.1 Landing Page with Hero Map

````markdown
Create a high-fidelity landing page for Teddy's property discovery feature using Material-UI 7+ and Next.js 15 with a full-screen interactive map as the hero section.

Context:

- First-touch experience for agricultural landowners
- Focus on Texas pilot counties initially (5 counties with Regrid data)
- Must convert anonymous browsers to registered users
- Mobile-first design for rural users

Component Requirements:

- Full-screen MapBox map as hero background
- Floating search bar with address autocomplete
- Sample property cards overlaying the map
- Smooth zoom animations to searched properties
- "Claim Your Property" CTA for conversions
- Progressive disclosure of property data

Material-UI Components:

- Paper with elevation={3} for floating search bar
- Autocomplete with custom rendering for address suggestions
- Fab for current location button
- Card components for property previews on map
- Skeleton loaders for map data
- useMediaQuery for responsive behavior

MapBox Integration:

```typescript
// Initialize MapBox with satellite imagery
const map = new mapboxgl.Map({
  container: mapContainer.current,
  style: 'mapbox://styles/mapbox/satellite-streets-v12',
  center: [-97.7431, 30.2672], // Austin, TX
  zoom: 7,
  pitch: 0,
  bearing: 0,
});

// Add property boundaries from Snowflake
map.on('load', () => {
  map.addSource('properties', {
    type: 'geojson',
    data: propertyBoundaries,
  });

  map.addLayer({
    id: 'property-fills',
    type: 'fill',
    source: 'properties',
    paint: {
      'fill-color': '#4CAF50',
      'fill-opacity': 0.3,
    },
  });
});
```
````

Interactions:

- Search triggers smooth fly-to animation
- Property hover shows preview card
- Click property for full profile
- Pinch/zoom on mobile with boundaries updating
- Auto-detect user location on load

Mobile Optimizations:

- Full-height map (100vh)
- Bottom sheet for search on mobile
- Touch-friendly property cards
- Simplified controls for small screens

````

### 1.2 Property Search Component

```markdown
Build an advanced property search component for Teddy using Material-UI 7+ that handles rural addresses, coordinates, and parcel IDs.

Context:
- Rural properties often lack standard addresses
- Users may search by coordinates, parcel ID, or section/township/range
- Must handle poor connectivity in rural areas
- MapBox primary, Google Places fallback

Component Requirements:
- Multi-modal search input (address, coords, parcel ID)
- Search mode toggle button
- Autocomplete with debouncing (300ms)
- Recent searches for registered users
- Clear search history option
- Offline search capability

Material-UI Components:
- TextField with InputAdornments for icons
- ToggleButtonGroup for search mode selection
- Autocomplete with custom filterOptions
- CircularProgress for loading states
- Chip components for recent searches
- IconButton for clearing searches
- Popover for search tips

Search Implementation:
```typescript
interface SearchMode {
  type: 'address' | 'coordinates' | 'parcelId' | 'plss';
  placeholder: string;
  icon: React.ReactNode;
  validator: (input: string) => boolean;
}

const SearchComponent: React.FC = () => {
  const [mode, setMode] = useState<SearchMode>('address');
  const [recentSearches, setRecentSearches] = useState<SearchItem[]>([]);

  // Hybrid geocoding with fallback
  const geocodeAddress = async (query: string) => {
    try {
      // Try MapBox first
      const mapboxResult = await searchMapBox(query);
      if (mapboxResult.confidence > 0.8) return mapboxResult;

      // Fallback to Google
      return await searchGoogle(query);
    } catch (error) {
      // Offline fallback to cached data
      return searchOfflineCache(query);
    }
  };
};
````

Rural Address Handling:

- Support RR (Rural Route) formats
- Handle FM (Farm to Market) roads
- Parse County Road designations
- Section/Township/Range grid system
- What3Words integration option

Responsive Design:

- Full-width on mobile
- Floating search bar on desktop
- Bottom sheet mode for mobile
- Voice input support
- Large touch targets (48px min)

````

### 1.3 Property Profile Page

```markdown
Create a comprehensive property profile page for Teddy using Material-UI 7+ with progressive disclosure based on user status (anonymous/registered/verified owner).

Context:
- Display Regrid property data enriched with USDA information
- Gate premium features to drive registration
- Mobile-first for field viewing
- Support offline mode for poor connectivity

Component Requirements:
- Hero section with satellite imagery and boundaries
- Tab navigation for different data sections
- Progressive disclosure based on user status
- Save/Claim property CTAs
- Share functionality
- Print-friendly view option

Material-UI Components:
- Container with maxWidth="lg" for content
- Tabs with TabPanel for sections
- Card components for metric displays
- Skeleton for loading states
- SpeedDial for floating actions
- Dialog for registration prompts
- Stepper for claiming workflow
- useTheme for BirdDog colors

Progressive Disclosure Tiers:
```typescript
// Anonymous users see:
const anonymousData = {
  basicInfo: {
    acreage: true,
    county: true,
    generalLocation: true,
    propertyType: true
  },
  premiumTeaser: {
    blurredSoilMap: true,
    lockedMetrics: true,
    ctaMessage: "Create free account to unlock soil analysis"
  }
};

// Registered users see:
const registeredData = {
  ...anonymousData.basicInfo,
  enhancedInfo: {
    soilQuality: true,
    cropHistory: true,
    ownerName: true,
    assessedValue: true,
    nearbyComps: true
  }
};

// Verified owners see everything:
const ownerData = {
  ...registeredData,
  ownerTools: {
    revenueCalculator: true,
    leaseManager: true,
    section180Tools: true,
    documentVault: true
  }
};
````

Tab Structure:

1. Overview - Key metrics and location
2. Land Analysis - Soil, topography, water
3. Agricultural History - Crops, yields
4. Ownership - Current and historical
5. Monetization - Revenue opportunities

Mobile Optimizations:

- Collapsible sections vs tabs
- Swipeable image gallery
- Offline data caching
- Download for offline viewing
- Share via native share API

````

### 1.4 Property Claiming Wizard

```markdown
Build a multi-step property claiming wizard for Teddy using Material-UI 7+ with document verification and progress tracking.

Context:
- Verify property ownership through multi-step process
- Support various verification documents
- Mobile-friendly document upload
- Clear progress indication

Component Requirements:
- Step-by-step wizard interface
- Document upload with camera support
- Real-time validation
- Progress persistence
- Success confirmation
- Help tooltips at each step

Material-UI Components:
- Stepper with connector customization
- MobileStepper for mobile view
- Card for step content
- FileUpload with dropzone
- LinearProgress for upload status
- Alert for validation messages
- Button with loading states
- Collapse for help sections

Wizard Steps:
```typescript
const claimingSteps = [
  {
    label: 'Verify Identity',
    component: IdentityVerification,
    fields: ['fullName', 'phone', 'email'],
    validation: identitySchema
  },
  {
    label: 'Confirm Ownership',
    component: OwnershipConfirmation,
    fields: ['ownershipType', 'purchaseDate'],
    validation: ownershipSchema
  },
  {
    label: 'Upload Documents',
    component: DocumentUpload,
    acceptedDocs: ['taxBill', 'deed', 'insurance'],
    validation: documentSchema
  },
  {
    label: 'Review & Submit',
    component: ReviewSubmission,
    requiresConsent: true
  }
];

// Mobile-optimized file upload
const MobileFileUpload: React.FC = () => {
  const { getRootProps, getInputProps } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png'],
      'application/pdf': ['.pdf']
    },
    maxSize: 10485760, // 10MB
    onDrop: handleFileUpload
  });

  return (
    <Box {...getRootProps()} sx={{
      border: '2px dashed',
      borderColor: 'primary.main',
      borderRadius: 2,
      p: 4,
      textAlign: 'center',
      bgcolor: 'background.paper'
    }}>
      <input {...getInputProps()} />
      <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
      <Typography variant="h6">
        Tap to upload or take photo
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Accepted: Photos of documents, PDFs (max 10MB)
      </Typography>
    </Box>
  );
};
````

Mobile Considerations:

- Camera integration for document capture
- Auto-crop and enhance photos
- Progress saved locally
- Work offline, sync when connected
- Large tap targets for rural/field use

````

### 1.5 Map Layer Controls

```markdown
Create an interactive map layer control panel for Teddy using Material-UI 7+ that allows toggling various data overlays on the property map.

Context:
- Display multiple data layers (soil, crops, elevation, water)
- Performance-conscious layer loading
- Mobile-friendly controls
- Save layer preferences per user

Component Requirements:
- Expandable layer control panel
- Toggle switches for each layer
- Opacity sliders for overlays
- Layer information tooltips
- Loading states per layer
- Legend for active layers

Material-UI Components:
- Drawer for mobile layer panel
- Paper with elevation for desktop
- Switch components for toggles
- Slider for opacity control
- Accordion for layer groups
- Tooltip for information
- Skeleton for loading layers
- IconButton for expand/collapse

Layer Implementation:
```typescript
interface MapLayer {
  id: string;
  name: string;
  type: 'raster' | 'vector' | 'heatmap';
  source: 'usda' | 'regrid' | 'custom';
  defaultOpacity: number;
  legend?: LegendConfig;
  dataLoader: () => Promise<GeoJSON>;
}

const availableLayers: MapLayer[] = [
  {
    id: 'soil-quality',
    name: 'Soil Quality',
    type: 'heatmap',
    source: 'usda',
    defaultOpacity: 0.6,
    legend: {
      type: 'gradient',
      min: 'Poor',
      max: 'Excellent',
      colors: ['#f44336', '#ff9800', '#4caf50']
    },
    dataLoader: fetchSoilQualityData
  },
  {
    id: 'crop-history',
    name: '5-Year Crop History',
    type: 'vector',
    source: 'usda',
    defaultOpacity: 0.8,
    legend: {
      type: 'categorical',
      items: [
        { label: 'Corn', color: '#FFD700' },
        { label: 'Soybeans', color: '#8B4513' },
        { label: 'Wheat', color: '#F5DEB3' }
      ]
    },
    dataLoader: fetchCropHistoryData
  }
];

// Mobile-optimized layer controls
const MobileLayerControls: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Fab
        color="primary"
        size="small"
        onClick={() => setOpen(true)}
        sx={{ position: 'absolute', bottom: 80, right: 16 }}
      >
        <Layers />
      </Fab>

      <SwipeableDrawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        onOpen={() => setOpen(true)}
        sx={{
          '& .MuiDrawer-paper': {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: '70vh'
          }
        }}
      >
        <LayerList />
      </SwipeableDrawer>
    </>
  );
};
````

Performance Optimizations:

- Lazy load layer data on toggle
- Cache loaded layers in IndexedDB
- Progressive loading for large datasets
- Simplified layers for mobile
- Debounced opacity changes

````

---

## 2. Enhanced First-Touch Components

### 2.1 Property Comparison Tool

```markdown
Build a property comparison tool for Teddy using Material-UI 7+ that allows side-by-side comparison of multiple properties.

Context:
- Compare up to 3 properties simultaneously
- Highlight differences in key metrics
- Mobile-responsive comparison view
- Export comparison as PDF

Component Requirements:
- Property selection interface
- Side-by-side comparison table
- Highlight differences toggle
- Metric filtering options
- Export/share functionality
- Mobile-friendly carousel view

Material-UI Components:
- Table with sticky header for desktop
- Card carousel for mobile view
- Chip for metric selection
- ToggleButton for difference highlighting
- Menu for export options
- Checkbox for property selection
- SwipeableViews for mobile
- Divider for visual separation

Comparison Implementation:
```typescript
interface ComparisonMetric {
  category: string;
  metrics: {
    key: string;
    label: string;
    format: (value: any) => string;
    highlight: boolean;
  }[];
}

const comparisonMetrics: ComparisonMetric[] = [
  {
    category: 'Basic Information',
    metrics: [
      { key: 'acreage', label: 'Total Acres', format: (v) => v.toLocaleString(), highlight: true },
      { key: 'pricePerAcre', label: 'Price/Acre', format: (v) => `$${v.toLocaleString()}`, highlight: true },
      { key: 'county', label: 'County', format: (v) => v, highlight: false }
    ]
  },
  {
    category: 'Agricultural Data',
    metrics: [
      { key: 'soilQuality', label: 'Soil Rating', format: (v) => `${v}/100`, highlight: true },
      { key: 'tillableAcres', label: 'Tillable Acres', format: (v) => v.toLocaleString(), highlight: true },
      { key: 'irrigation', label: 'Irrigation', format: (v) => v ? 'Yes' : 'No', highlight: false }
    ]
  }
];

// Mobile carousel view
const MobileComparison: React.FC<{ properties: Property[] }> = ({ properties }) => {
  return (
    <SwipeableViews enableMouseEvents>
      {properties.map((property, index) => (
        <Card key={property.id} sx={{ m: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {property.name || `Property ${index + 1}`}
            </Typography>
            {comparisonMetrics.map((category) => (
              <Box key={category.category} sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  {category.category}
                </Typography>
                {category.metrics.map((metric) => (
                  <Box key={metric.key} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="body2">{metric.label}</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {metric.format(property[metric.key])}
                    </Typography>
                  </Box>
                ))}
              </Box>
            ))}
          </CardContent>
        </Card>
      ))}
    </SwipeableViews>
  );
};
````

Responsive Behavior:

- Desktop: Full table with sticky headers
- Tablet: Condensed table with horizontal scroll
- Mobile: Swipeable card carousel
- Print: Optimized layout for PDF export

````

### 2.2 Registration Value Proposition Modal

```markdown
Create a compelling registration modal for Teddy using Material-UI 7+ that showcases the value of creating an account with visual previews of gated content.

Context:
- Triggered after viewing 2 properties
- Show blurred previews of premium data
- Multiple registration options (email, Google, Apple)
- A/B test different value propositions

Component Requirements:
- Full-screen modal on mobile, dialog on desktop
- Visual preview of locked features
- Social proof elements
- Quick registration form
- Benefits checklist
- Skip option (with tracking)

Material-UI Components:
- Dialog with fullScreen on mobile
- Backdrop with blur effect
- Grid for benefit cards
- Button variants for social login
- TextField for email registration
- Checkbox for terms
- Stepper for multi-step (if needed)
- Fade transitions

Value Proposition Display:
```typescript
const RegistrationModal: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const benefits = [
    {
      icon: <Terrain />,
      title: 'Detailed Soil Analysis',
      description: 'Unlock comprehensive soil quality maps and productivity ratings',
      preview: '/images/soil-preview-blurred.jpg'
    },
    {
      icon: <Timeline />,
      title: '10-Year Crop History',
      description: 'See what grew best on this land with yield data',
      preview: '/images/crop-history-blurred.jpg'
    },
    {
      icon: <AttachMoney />,
      title: 'Revenue Potential',
      description: 'Calculate lease income and optimization opportunities',
      preview: '/images/revenue-calc-blurred.jpg'
    }
  ];

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullScreen={isMobile}
      maxWidth="md"
      fullWidth
      sx={{
        '& .MuiDialog-paper': {
          borderRadius: isMobile ? 0 : 2
        }
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        <Box sx={{
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Hero section with blurred background */}
          <Box sx={{
            position: 'relative',
            height: 200,
            backgroundImage: 'url(/images/premium-data-preview.jpg)',
            backgroundSize: 'cover',
            filter: 'blur(8px)',
            transform: 'scale(1.1)'
          }} />

          <Box sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,58,0.8), rgba(0,0,58,0.9))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            p: 3
          }}>
            <Box textAlign="center">
              <LockOpen sx={{ fontSize: 48, mb: 2 }} />
              <Typography variant="h4" gutterBottom>
                Unlock Premium Property Intelligence
              </Typography>
              <Typography variant="body1">
                Join 50,000+ landowners optimizing their property value
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Benefits grid */}
        <Box sx={{ p: 3 }}>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {benefits.map((benefit) => (
              <Grid item xs={12} md={4} key={benefit.title}>
                <Card variant="outlined" sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 100,
                      backgroundImage: `url(${benefit.preview})`,
                      backgroundSize: 'cover',
                      opacity: 0.3
                    }}
                  />
                  <CardContent sx={{ position: 'relative', zIndex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      {React.cloneElement(benefit.icon, { color: 'primary' })}
                      <Typography variant="subtitle1" sx={{ ml: 1 }}>
                        {benefit.title}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {benefit.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Registration form */}
          <RegistrationForm />
        </Box>
      </DialogContent>
    </Dialog>
  );
};
````

A/B Testing Variants:

- Urgency: "3 other people viewing this property"
- Social proof: "Farmers in [County] saved $15,000 on average"
- Limited time: "Free premium access for 30 days"
- Feature focus: Different benefit highlights

````

---

## 3. Onboarding Flow (Updated for Property Focus)

### 3.1 Welcome Dashboard for New Users

```markdown
Create a personalized welcome dashboard for newly registered Teddy users with guided actions focused on property discovery and claiming.

Context:
- First experience after registration
- Guide users to explore and claim properties
- Show personalized property recommendations
- Encourage profile completion

Component Requirements:
- Welcome message with user's name
- Suggested properties based on registration location
- Getting started checklist
- Quick search prominence
- Saved properties section (empty state)
- Educational tooltips

Material-UI Components:
- Grid layout for dashboard sections
- Card components for property suggestions
- LinearProgress for profile completion
- List with ListItemIcon for checklist
- Tooltip for feature education
- Fab for quick actions
- Alert for tips and announcements
- Skeleton for loading states

Dashboard Implementation:
```typescript
const NewUserDashboard: React.FC = () => {
  const { user } = useAuth();
  const [suggestedProperties, setSuggestedProperties] = useState<Property[]>([]);
  const [completionScore, setCompletionScore] = useState(25); // Started with registration

  const gettingStartedTasks = [
    {
      id: 'search-property',
      label: 'Search for a property',
      completed: user.hasSearched,
      action: () => router.push('/search'),
      icon: <Search />
    },
    {
      id: 'save-property',
      label: 'Save your first property',
      completed: user.savedProperties.length > 0,
      action: () => router.push('/properties'),
      icon: <Bookmark />
    },
    {
      id: 'claim-property',
      label: 'Claim a property you own',
      completed: user.claimedProperties.length > 0,
      action: () => router.push('/properties?filter=claimable'),
      icon: <VerifiedUser />
    },
    {
      id: 'complete-profile',
      label: 'Complete your profile',
      completed: user.profileComplete,
      action: () => router.push('/profile'),
      icon: <Person />
    }
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Welcome Hero */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Welcome to Teddy, {user.firstName}! 👋
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Let's help you discover and optimize your agricultural properties.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Getting Started Checklist */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Getting Started
              </Typography>
              <LinearProgress
                variant="determinate"
                value={completionScore}
                sx={{ mb: 2 }}
              />
              <List>
                {gettingStartedTasks.map((task) => (
                  <ListItem
                    key={task.id}
                    button
                    onClick={task.action}
                    sx={{
                      borderRadius: 1,
                      mb: 0.5,
                      bgcolor: task.completed ? 'success.50' : 'background.paper'
                    }}
                  >
                    <ListItemIcon>
                      {task.completed ? (
                        <CheckCircle color="success" />
                      ) : (
                        task.icon
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={task.label}
                      sx={{
                        textDecoration: task.completed ? 'line-through' : 'none'
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Search */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Find Your Properties
              </Typography>
              <PropertySearchComponent />
            </CardContent>
          </Card>

          {/* Suggested Properties */}
          <Typography variant="h6" gutterBottom>
            Properties Near You
          </Typography>
          <Grid container spacing={2}>
            {suggestedProperties.map((property) => (
              <Grid item xs={12} sm={6} key={property.id}>
                <PropertyCard property={property} />
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </Container>
  );
};
````

Mobile Optimizations:

- Stack layout on mobile
- Bottom sheet for quick actions
- Swipeable property cards
- Simplified checklist view

````

---

## 4. Common Components (Updated)

### 4.1 Mobile-First Navigation with Map Focus

```markdown
Create a mobile-first navigation shell for Teddy that prioritizes map and property discovery features with BirdDog branding.

Context:
- Bottom navigation on mobile for thumb reach
- Persistent map access button
- Quick property search access
- Profile and saved properties prominent

Component Requirements:
- Bottom navigation bar for mobile
- Traditional top nav for desktop
- Floating map button on non-map pages
- Search overlay capability
- Notification badges
- BirdDog orange accents

Material-UI Components:
- BottomNavigation with BottomNavigationAction
- AppBar with Toolbar for desktop
- Badge for notifications
- SpeedDial for floating map access
- Drawer for mobile menu overflow
- Avatar for user profile
- IconButton for actions

Mobile Navigation Implementation:
```typescript
const MobileNavigation: React.FC = () => {
  const router = useRouter();
  const [value, setValue] = useState(0);
  const { savedCount, notificationCount } = useUser();

  const navItems = [
    { label: 'Discover', icon: <Explore />, path: '/' },
    { label: 'Saved', icon: <Bookmark />, path: '/saved', badge: savedCount },
    { label: 'Map', icon: <Map />, path: '/map', featured: true },
    { label: 'Claims', icon: <VerifiedUser />, path: '/claims' },
    { label: 'Profile', icon: <Person />, path: '/profile', badge: notificationCount }
  ];

  return (
    <>
      <BottomNavigation
        value={value}
        onChange={(event, newValue) => {
          setValue(newValue);
          router.push(navItems[newValue].path);
        }}
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 64,
          boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
          '& .MuiBottomNavigationAction-root': {
            minWidth: 'auto',
            padding: '6px 0'
          },
          '& .Mui-selected': {
            color: 'primary.main'
          }
        }}
      >
        {navItems.map((item, index) => (
          <BottomNavigationAction
            key={item.label}
            label={item.label}
            icon={
              item.badge ? (
                <Badge badgeContent={item.badge} color="error">
                  {item.icon}
                </Badge>
              ) : (
                item.featured ? (
                  <Box sx={{
                    bgcolor: 'primary.main',
                    color: 'white',
                    borderRadius: '50%',
                    p: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {item.icon}
                  </Box>
                ) : (
                  item.icon
                )
              )
            }
          />
        ))}
      </BottomNavigation>

      {/* Floating map button on non-map pages */}
      {router.pathname !== '/map' && (
        <SpeedDial
          ariaLabel="Open map"
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 16,
            '& .MuiFab-primary': {
              bgcolor: 'primary.main'
            }
          }}
          icon={<Map />}
          onClick={() => router.push('/map')}
        />
      )}
    </>
  );
};
````

Desktop Navigation:

- Traditional AppBar with BirdDog branding
- Search bar integrated in navigation
- User menu with dropdown
- Breadcrumbs for deep navigation

````

### 4.2 Property Card Component

```markdown
Build a reusable property card component for Teddy using Material-UI 7+ optimized for both grid layouts and mobile viewing.

Context:
- Display key property information at a glance
- Support different states (claimed, saved, available)
- Quick actions without leaving the list
- Progressive image loading

Component Requirements:
- Responsive image with lazy loading
- Key metrics display (acres, location, price)
- Status indicators (claimed, available)
- Quick action buttons
- Save/unsave toggle
- Hover state with elevation

Material-UI Components:
- Card with CardMedia, CardContent, CardActions
- Chip for status display
- IconButton for actions
- Skeleton for loading
- Typography with consistent hierarchy
- Box for metric layouts
- Fade for image transitions

Property Card Implementation:
```typescript
interface PropertyCardProps {
  property: Property;
  variant?: 'grid' | 'list' | 'compact';
  onSave?: (id: string) => void;
  onView?: (id: string) => void;
  showActions?: boolean;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  variant = 'grid',
  onSave,
  onView,
  showActions = true
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [saved, setSaved] = useState(property.isSaved);

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setSaved(!saved);
    onSave?.(property.id);
  };

  const statusConfig = {
    claimed: { color: 'success' as const, label: 'Verified Owner' },
    available: { color: 'primary' as const, label: 'Available' },
    pending: { color: 'warning' as const, label: 'Claim Pending' }
  };

  return (
    <Card
      sx={{
        height: variant === 'grid' ? '100%' : 'auto',
        display: variant === 'list' ? 'flex' : 'block',
        cursor: 'pointer',
        transition: 'all 0.2s',
        '&:hover': {
          transform: variant === 'grid' ? 'translateY(-4px)' : 'none',
          boxShadow: 3
        }
      }}
      onClick={() => onView?.(property.id)}
    >
      <Box sx={{
        position: 'relative',
        width: variant === 'list' ? 200 : '100%',
        paddingTop: variant === 'grid' ? '56.25%' : 0, // 16:9 aspect ratio
        height: variant === 'list' ? 140 : 0
      }}>
        {!imageLoaded && (
          <Skeleton
            variant="rectangular"
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%'
            }}
          />
        )}
        <CardMedia
          component="img"
          image={property.imageUrl || '/images/property-placeholder.jpg'}
          alt={property.name}
          onLoad={() => setImageLoaded(true)}
          sx={{
            position: variant === 'grid' ? 'absolute' : 'static',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: imageLoaded ? 1 : 0,
            transition: 'opacity 0.3s'
          }}
        />

        {/* Status chip overlay */}
        <Chip
          label={statusConfig[property.status].label}
          color={statusConfig[property.status].color}
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            left: 8
          }}
        />

        {/* Save button overlay */}
        {showActions && (
          <IconButton
            onClick={handleSave}
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              bgcolor: 'background.paper',
              '&:hover': { bgcolor: 'background.paper' }
            }}
          >
            {saved ? <Bookmark color="primary" /> : <BookmarkBorder />}
          </IconButton>
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="h6" gutterBottom noWrap>
          {property.name || `${property.acres} Acre Property`}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <LocationOn sx={{ fontSize: 16, color: 'text.secondary', mr: 0.5 }} />
          <Typography variant="body2" color="text.secondary" noWrap>
            {property.location.county}, {property.location.state}
          </Typography>
        </Box>

        <Grid container spacing={1}>
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary">
              Total Acres
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {property.acres.toLocaleString()}
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary">
              Price/Acre
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              ${property.pricePerAcre?.toLocaleString() || 'N/A'}
            </Typography>
          </Grid>
        </Grid>
      </CardContent>

      {showActions && variant === 'grid' && (
        <CardActions>
          <Button size="small" onClick={() => onView?.(property.id)}>
            View Details
          </Button>
          <Button size="small" color="primary">
            Quick Stats
          </Button>
        </CardActions>
      )}
    </Card>
  );
};
````

Responsive Variants:

- Grid: Full card with image and actions
- List: Horizontal layout for dense displays
- Compact: Minimal version for mobile lists

````

---

## 5. Performance & Offline Patterns

### 5.1 Offline-First Property Viewing

```markdown
Implement offline capability for viewed properties in Teddy using service workers and IndexedDB with Material-UI 7+ UI feedback.

Context:
- Rural users often have poor connectivity
- Cache viewed properties for offline access
- Sync saved properties when online
- Clear offline status indicators

Component Requirements:
- Offline indicator banner
- Sync status for saved items
- Download for offline button
- Storage usage display
- Clear cache option
- Auto-sync when online

Implementation:
```typescript
// Offline status banner
const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncPending, setSyncPending] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (syncPending) {
        syncOfflineData();
      }
    };

    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncPending]);

  if (isOnline && !syncPending) return null;

  return (
    <Alert
      severity={isOnline ? 'info' : 'warning'}
      sx={{
        position: 'fixed',
        top: 64,
        left: 0,
        right: 0,
        zIndex: 1200,
        borderRadius: 0
      }}
      action={
        syncPending && (
          <CircularProgress size={20} />
        )
      }
    >
      {isOnline
        ? 'Syncing offline changes...'
        : 'Offline mode - Some features limited'}
    </Alert>
  );
};

// Property caching service
class OfflinePropertyService {
  private db: IDBDatabase;

  async cacheProperty(property: Property): Promise<void> {
    const transaction = this.db.transaction(['properties'], 'readwrite');
    const store = transaction.objectStore('properties');

    // Cache property data
    await store.put({
      ...property,
      cachedAt: new Date(),
      isOffline: false
    });

    // Cache map tiles for property area
    await this.cacheMapTiles(property.location.boundary);

    // Cache satellite imagery
    await this.cacheImagery(property.imageUrl);
  }

  async getCachedProperties(): Promise<Property[]> {
    const transaction = this.db.transaction(['properties'], 'readonly');
    const store = transaction.objectStore('properties');
    return store.getAll();
  }
}
````

UI Components:

- Download indicator with progress
- Offline badge on cached properties
- Sync queue visualization
- Storage management settings

```

---

## 6. Implementation Best Practices

### Component Organization
- Use Next.js 15 App Router with Server Components where possible
- Implement proper loading and error boundaries
- Use React.lazy() for code splitting heavy components
- Organize by feature, not file type

### State Management
- Use React Query (TanStack Query) for server state
- Zustand for client-side state
- Local storage for user preferences
- IndexedDB for offline data

### Performance Guidelines
- Implement virtual scrolling for long property lists
- Use intersection observer for lazy loading
- Debounce search inputs (300ms)
- Prefetch property data on hover
- Progressive image loading with blur-up

### Accessibility Standards
- Minimum WCAG 2.1 AA compliance
- Focus indicators on all interactive elements
- Proper ARIA labels for map interactions
- Keyboard navigation support
- Screen reader announcements for dynamic content

### Mobile-Specific Considerations
- Touch targets minimum 48px
- Avoid hover-only interactions
- Support swipe gestures where appropriate
- Optimize for one-handed use
- Test on real devices, not just responsive mode

---

## Usage Guidelines

### For Developers Using These Prompts:

1. **Start with the landing page** and progressively build features
2. **Prioritize mobile experience** for rural users
3. **Implement offline capability** early in development
4. **Use BirdDog brand colors** consistently
5. **Test with real agricultural data** from your Snowflake instance

### Customization Points:

1. Replace placeholder API endpoints with your actual services
2. Adjust MapBox styling to match your subscription
3. Configure Snowflake queries for your schema
4. Adapt responsive breakpoints for your user devices
5. Modify progressive disclosure tiers based on business rules

### Performance Targets:

- First Contentful Paint: < 1.5s
- Time to Interactive: < 3.0s
- Lighthouse Score: > 90
- Bundle Size: < 200KB initial
- API Response: < 200ms p95

Remember to test extensively on mobile devices with poor connectivity to ensure the best experience for rural landowners discovering and claiming their properties on the Teddy platform.
```
