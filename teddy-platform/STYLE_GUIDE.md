# Teddy Platform Style Guide

## Overview

This comprehensive style guide defines the design system for the Teddy Platform, BirdDog's next-generation landowner platform. It leverages MaterialUI 7+ with custom BirdDog branding and follows the technical architecture outlined in our system documentation.

## Table of Contents

1. [Brand Foundation](#brand-foundation)
2. [Color System](#color-system)
3. [Typography](#typography)
4. [Component Library](#component-library)
5. [Layout & Spacing](#layout--spacing)
6. [Icons & Imagery](#icons--imagery)
7. [Interaction Patterns](#interaction-patterns)
8. [Responsive Design](#responsive-design)
9. [Accessibility](#accessibility)
10. [Implementation Guidelines](#implementation-guidelines)

## Brand Foundation

### Brand Personality

- **Professional**: Enterprise-grade reliability and trust
- **Modern**: Clean, contemporary design language
- **Approachable**: User-friendly and intuitive
- **Efficient**: Streamlined workflows and clear information hierarchy

### Design Principles

1. **Clarity First**: Every element serves a purpose
2. **Consistency**: Unified experience across all touchpoints
3. **Efficiency**: Minimize cognitive load and clicks
4. **Accessibility**: Inclusive design for all users
5. **Scalability**: Components that work at any scale

## Color System

### Primary Palette

```css
/* Hunter Orange - Primary Brand Color */
--birddog-hunter-orange: #ff4b00;
--primary-dark: #e63900;
--primary-light: #ff6b33;

/* Midnight - Secondary Brand Color */
--birddog-midnight: #00003a;
--secondary-dark: #000029;
--secondary-light: #33334b;

/* Neutral Colors */
--birddog-earth1: #808285; /* Medium gray */
--birddog-earth2: #58595b; /* Dark gray */
--birddog-sand: #f3f3ef; /* Light background */
--birddog-white: #ffffff;
--birddog-black: #000000;
```

### Accent Colors

```css
/* Success/Growth */
--birddog-grass: #00c17e;

/* Warning/Attention */
--birddog-sun: #ffc400;

/* Information */
--birddog-water: #41d7ec;

/* Error */
--error-main: #f44336;
```

### Usage Guidelines

**Hunter Orange (#FF4B00)**

- Primary actions (buttons, links)
- Key interactive elements
- Brand moments and highlights
- Never use for large background areas

**Midnight (#00003A)**

- Primary text color
- Navigation elements
- Headers and important content
- High-contrast backgrounds

**Earth Tones**

- Secondary text and descriptions
- Subtle borders and dividers
- Disabled states

**Sand (#F3F3EF)**

- Page backgrounds
- Card backgrounds
- Subtle section dividers

## Typography

### Font Stack

```css
/* Brand Font - Obviously */
--font-brand: 'Obviously', system-ui, sans-serif;

/* Body Font - Inter */
--font-body: 'Inter', system-ui, sans-serif;
```

### Type Scale

| Element  | Font      | Weight | Size               | Line Height | Usage              |
| -------- | --------- | ------ | ------------------ | ----------- | ------------------ |
| H1       | Obviously | 700    | 40px (32px mobile) | 1.2         | Page titles        |
| H2       | Obviously | 600    | 32px (28px mobile) | 1.25        | Section headers    |
| H3       | Obviously | 600    | 24px (20px mobile) | 1.3         | Subsection headers |
| H4       | Obviously | 600    | 20px               | 1.4         | Card titles        |
| H5       | Obviously | 600    | 18px               | 1.4         | Component headers  |
| H6       | Obviously | 600    | 16px               | 1.5         | Small headers      |
| Body 1   | Inter     | 400    | 16px               | 1.5         | Primary body text  |
| Body 2   | Inter     | 400    | 14px               | 1.43        | Secondary text     |
| Button   | Inter     | 600    | 14px               | 1.75        | Button labels      |
| Caption  | Inter     | 400    | 12px               | 1.66        | Helper text        |
| Overline | Inter     | 600    | 12px               | 2.66        | Labels, categories |

### Typography Best Practices

1. **Hierarchy**: Use consistent heading levels to create clear information hierarchy
2. **Contrast**: Ensure minimum 4.5:1 contrast ratio for body text
3. **Line Length**: Keep body text between 45-75 characters per line
4. **Spacing**: Use consistent vertical rhythm with 8px base unit

## Component Library

### Buttons

#### Primary Button

```tsx
<Button variant="contained" color="primary" size="large">
  Get Started
</Button>
```

- Hunter Orange background
- White text
- Subtle hover elevation
- Minimum 44px height for accessibility

#### Secondary Button

```tsx
<Button variant="outlined" color="primary" size="large">
  Learn More
</Button>
```

- Hunter Orange border and text
- Transparent background
- Hover background tint

#### Text Button

```tsx
<Button variant="text" color="primary">
  Cancel
</Button>
```

- Hunter Orange text
- No background or border
- Subtle hover background

### Cards

#### Property Card

```tsx
<Card sx={{ borderRadius: 3, transition: 'all 0.2s ease-in-out' }}>
  <CardContent>{/* Card content */}</CardContent>
</Card>
```

- 12px border radius
- Subtle shadow with hover elevation
- 1px border for definition

#### Metric Card

```tsx
<Card variant="outlined">
  <CardContent sx={{ textAlign: 'center' }}>
    <Typography variant="h3" color="primary">
      $127,500
    </Typography>
    <Typography variant="body2" color="text.secondary">
      Total Revenue YTD
    </Typography>
  </CardContent>
</Card>
```

### Form Components

#### Text Field

```tsx
<TextField label="Property Name" variant="outlined" fullWidth sx={{ mb: 2 }} />
```

- 8px border radius
- Hunter Orange focus state
- Clear error states

#### Select Dropdown

```tsx
<FormControl fullWidth>
  <InputLabel>Property Type</InputLabel>
  <Select label="Property Type">
    <MenuItem value="agricultural">Agricultural</MenuItem>
    <MenuItem value="recreational">Recreational</MenuItem>
  </Select>
</FormControl>
```

### Status Indicators

#### Chips

```tsx
<Chip label="Active" color="success" size="small" />
<Chip label="Pending" color="warning" size="small" />
<Chip label="Draft" color="default" size="small" />
```

#### Alerts

```tsx
<Alert severity="success">Property successfully created!</Alert>
```

## Layout & Spacing

### Grid System

Use CSS Grid for complex layouts:

```tsx
<Box
  sx={{
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
    gap: 3,
  }}
>
  {/* Grid items */}
</Box>
```

### Spacing Scale

Based on 8px unit system:

```css
--spacing-xs: 4px; /* 0.5 units */
--spacing-sm: 8px; /* 1 unit */
--spacing-md: 16px; /* 2 units */
--spacing-lg: 24px; /* 3 units */
--spacing-xl: 32px; /* 4 units */
--spacing-xxl: 48px; /* 6 units */
```

### Container Widths

```css
.container {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 16px; /* Mobile */
}

@media (min-width: 768px) {
  .container {
    padding: 0 24px; /* Tablet */
  }
}

@media (min-width: 1024px) {
  .container {
    padding: 0 32px; /* Desktop */
  }
}
```

## Icons & Imagery

### Icon System

Use MaterialUI icons with consistent sizing:

```tsx
import { Home, Agriculture, TrendingUp } from '@mui/icons-material';

// Standard sizes
<HomeIcon fontSize="small" />    // 20px
<HomeIcon fontSize="medium" />   // 24px
<HomeIcon fontSize="large" />    // 32px
```

### Icon Colors

- Primary actions: Hunter Orange
- Secondary actions: Midnight
- Disabled states: Earth1

### Image Guidelines

1. **Aspect Ratios**:

   - Property photos: 16:9 or 4:3
   - Profile images: 1:1 (square)
   - Hero images: 21:9 (ultrawide)

2. **Quality**: Minimum 1200px wide for hero images
3. **Format**: WebP preferred, JPEG fallback
4. **Alt Text**: Always provide descriptive alt text

## Interaction Patterns

### Hover States

```css
/* Button hover */
.button:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

/* Card hover */
.card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

/* Icon hover */
.icon-button:hover {
  transform: scale(1.05);
  background-color: rgba(255, 75, 0, 0.08);
}
```

### Loading States

```tsx
// Skeleton loading
<Skeleton variant="rectangular" width="100%" height={200} />

// Button loading
<Button disabled startIcon={<CircularProgress size={16} />}>
  Saving...
</Button>
```

### Transitions

Standard transition timing: `0.2s ease-in-out`

```css
.interactive-element {
  transition: all 0.2s ease-in-out;
}
```

## Responsive Design

### Breakpoints

```css
/* Mobile First Approach */
--breakpoint-mobile: 320px;
--breakpoint-tablet: 768px;
--breakpoint-desktop: 1024px;
--breakpoint-wide: 1440px;
```

### Responsive Patterns

#### Navigation

- Mobile: Hamburger menu with drawer
- Tablet: Collapsed navigation with icons
- Desktop: Full navigation with labels

#### Cards

- Mobile: Single column, full width
- Tablet: 2 columns with gap
- Desktop: 3+ columns with larger gaps

#### Typography

- Mobile: Smaller font sizes, tighter spacing
- Desktop: Larger font sizes, more generous spacing

## Accessibility

### Color Contrast

All text must meet WCAG 2.1 AA standards:

- Normal text: 4.5:1 contrast ratio
- Large text (18px+): 3:1 contrast ratio
- UI components: 3:1 contrast ratio

### Focus Management

```css
:focus-visible {
  outline: 2px solid var(--birddog-hunter-orange);
  outline-offset: 2px;
}
```

### Screen Reader Support

```tsx
// Proper labeling
<Button aria-label="Delete property">
  <DeleteIcon />
</Button>

// Hidden labels for context
<span className="visually-hidden">
  Current status:
</span>
<Chip label="Active" />
```

### Keyboard Navigation

- All interactive elements must be keyboard accessible
- Logical tab order
- Escape key closes modals/dropdowns
- Enter/Space activates buttons

## Implementation Guidelines

### CSS Custom Properties

Define theme variables in `:root`:

```css
:root {
  /* Colors */
  --birddog-hunter-orange: #ff4b00;
  --birddog-midnight: #00003a;

  /* Spacing */
  --spacing-md: 16px;

  /* Shadows */
  --shadow-sm: 0px 1px 3px rgba(0, 0, 58, 0.12);
}
```

### MaterialUI Theme Integration

```tsx
import { createTheme } from '@mui/material/styles';
import { birdDogTokens } from './tokens';

const theme = createTheme({
  palette: {
    primary: {
      main: birdDogTokens.colors.hunterOrange,
    },
    // ... other palette options
  },
  typography: {
    fontFamily: birdDogTokens.fonts.body,
    // ... typography options
  },
  components: {
    // Component overrides
  },
});
```

### Component Development

1. **Start with MaterialUI base components**
2. **Apply BirdDog theme overrides**
3. **Add custom styling as needed**
4. **Ensure responsive behavior**
5. **Test accessibility**

### File Organization

```
src/
├── theme/
│   ├── tokens.ts          # Design tokens
│   ├── typography.ts      # Typography configuration
│   ├── components.ts      # Component overrides
│   └── index.ts          # Main theme export
├── components/
│   ├── ui/               # Reusable UI components
│   ├── forms/            # Form components
│   └── layout/           # Layout components
└── styles/
    └── globals.css       # Global styles
```

### Best Practices

1. **Use design tokens**: Always reference tokens instead of hardcoded values
2. **Component composition**: Build complex components from simpler ones
3. **Consistent naming**: Follow established naming conventions
4. **Documentation**: Document component props and usage
5. **Testing**: Test components in isolation and integration

## Development Workflow

### Theme Updates

1. Update design tokens in `tokens.ts`
2. Modify component overrides in `components.ts`
3. Test changes across all components
4. Update documentation

### New Components

1. Create component in appropriate directory
2. Apply theme tokens and MaterialUI patterns
3. Add TypeScript interfaces
4. Write unit tests
5. Document usage examples

### Quality Assurance

- **Visual regression testing**: Ensure consistent appearance
- **Accessibility testing**: Use automated tools and manual testing
- **Performance testing**: Monitor bundle size and runtime performance
- **Cross-browser testing**: Test in all supported browsers

---

## Resources

- [MaterialUI Documentation](https://mui.com/)
- [BirdDog Brand Guidelines](./docs/BirdDog%20-%20Brand%20Guide.pdf)
- [Teddy Platform Architecture](./docs/teddy-system-architecture.md)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

---

_This style guide is a living document that evolves with the Teddy Platform. For questions or suggestions, contact the design system team._
