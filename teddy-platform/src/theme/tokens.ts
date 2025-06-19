// BirdDog Brand Design Tokens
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
    brand:
      'var(--font-obviously), system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    body: 'var(--font-inter), Inter, system-ui, sans-serif',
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
  shadows: {
    sm: '0px 1px 3px rgba(0, 0, 58, 0.12)',
    md: '0px 2px 6px rgba(0, 0, 58, 0.16)',
    lg: '0px 4px 12px rgba(0, 0, 58, 0.20)',
    xl: '0px 8px 24px rgba(0, 0, 58, 0.24)',
  },
} as const;

// Type definitions for design tokens
export type BirdDogColors = typeof birdDogTokens.colors;
export type BirdDogFonts = typeof birdDogTokens.fonts;
export type BirdDogSpacing = typeof birdDogTokens.spacing;
