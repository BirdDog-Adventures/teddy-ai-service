import { ThemeOptions } from '@mui/material/styles';
import { birdDogTokens } from './tokens';

export const typography: ThemeOptions['typography'] = {
  fontFamily: birdDogTokens.fonts.body,
  
  // Headlines - Obviously (Brand Font)
  h1: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 700,
    fontSize: '2.5rem', // 40px
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    '@media (max-width:768px)': {
      fontSize: '2rem', // 32px on mobile
    },
  },
  h2: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '2rem', // 32px
    lineHeight: 1.25,
    letterSpacing: '-0.01em',
    '@media (max-width:768px)': {
      fontSize: '1.75rem', // 28px on mobile
    },
  },
  h3: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '1.5rem', // 24px
    lineHeight: 1.3,
    '@media (max-width:768px)': {
      fontSize: '1.25rem', // 20px on mobile
    },
  },
  h4: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '1.25rem', // 20px
    lineHeight: 1.4,
  },
  h5: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '1.125rem', // 18px
    lineHeight: 1.4,
  },
  h6: {
    fontFamily: birdDogTokens.fonts.brand,
    fontWeight: 600,
    fontSize: '1rem', // 16px
    lineHeight: 1.5,
  },
  
  // Body Text - Inter
  body1: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '1rem', // 16px
    lineHeight: 1.5,
  },
  body2: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '0.875rem', // 14px
    lineHeight: 1.43,
  },
  
  // UI Elements
  button: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 600,
    fontSize: '0.875rem', // 14px
    lineHeight: 1.75,
    textTransform: 'none' as const,
    letterSpacing: '0.02em',
  },
  caption: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 400,
    fontSize: '0.75rem', // 12px
    lineHeight: 1.66,
    color: birdDogTokens.colors.earth2,
  },
  overline: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 600,
    fontSize: '0.75rem', // 12px
    lineHeight: 2.66,
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
  },
  subtitle1: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 500,
    fontSize: '1rem', // 16px
    lineHeight: 1.75,
  },
  subtitle2: {
    fontFamily: birdDogTokens.fonts.body,
    fontWeight: 500,
    fontSize: '0.875rem', // 14px
    lineHeight: 1.57,
  },
};
