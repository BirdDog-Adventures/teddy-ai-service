import { createTheme, ThemeOptions } from '@mui/material/styles';
import { birdDogTokens } from './tokens';
import { typography } from './typography';
import { components } from './components';

// Extend the theme interface to include custom properties
declare module '@mui/material/styles' {
  interface Palette {
    surface: {
      main: string;
      variant: string;
    };
  }

  interface PaletteOptions {
    surface?: {
      main: string;
      variant: string;
    };
  }
}

const baseTheme: ThemeOptions = {
  palette: {
    mode: 'light',
    primary: {
      main: birdDogTokens.colors.hunterOrange,
      dark: '#E63900',
      light: '#FF6B33',
      contrastText: birdDogTokens.colors.white,
    },
    secondary: {
      main: birdDogTokens.colors.midnight,
      dark: '#000029',
      light: '#33334B',
      contrastText: birdDogTokens.colors.white,
    },
    success: {
      main: birdDogTokens.colors.grass,
      dark: '#00A066',
      light: '#33CD95',
      contrastText: birdDogTokens.colors.white,
    },
    warning: {
      main: birdDogTokens.colors.sun,
      dark: '#E6B000',
      light: '#FFCF33',
      contrastText: birdDogTokens.colors.midnight,
    },
    info: {
      main: birdDogTokens.colors.water,
      dark: '#2BC4D9',
      light: '#6ADFEF',
      contrastText: birdDogTokens.colors.midnight,
    },
    error: {
      main: '#F44336',
      dark: '#D32F2F',
      light: '#F66A6A',
      contrastText: birdDogTokens.colors.white,
    },
    background: {
      default: '#FAFAFA',
      paper: birdDogTokens.colors.white,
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
    divider: 'rgba(0, 0, 0, 0.08)',
    grey: {
      50: '#FAFAFA',
      100: birdDogTokens.colors.sand,
      200: '#E8E8E8',
      300: '#D0D0D0',
      400: birdDogTokens.colors.earth1,
      500: birdDogTokens.colors.earth2,
      600: '#4A4A4A',
      700: '#333333',
      800: '#1A1A1A',
      900: birdDogTokens.colors.black,
    },
  },
  typography,
  spacing: 8, // 8px base unit
  shape: {
    borderRadius: 8,
  },
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 768,
      lg: 1024,
      xl: 1440,
    },
  },
  shadows: [
    'none',
    birdDogTokens.shadows.sm,
    birdDogTokens.shadows.md,
    birdDogTokens.shadows.lg,
    birdDogTokens.shadows.xl,
    // Additional shadow levels for MaterialUI
    '0px 6px 16px rgba(0, 0, 58, 0.16)',
    '0px 8px 20px rgba(0, 0, 58, 0.20)',
    '0px 10px 24px rgba(0, 0, 58, 0.24)',
    '0px 12px 28px rgba(0, 0, 58, 0.28)',
    '0px 14px 32px rgba(0, 0, 58, 0.32)',
    '0px 16px 36px rgba(0, 0, 58, 0.36)',
    '0px 18px 40px rgba(0, 0, 58, 0.40)',
    '0px 20px 44px rgba(0, 0, 58, 0.44)',
    '0px 22px 48px rgba(0, 0, 58, 0.48)',
    '0px 24px 52px rgba(0, 0, 58, 0.52)',
    '0px 26px 56px rgba(0, 0, 58, 0.56)',
    '0px 28px 60px rgba(0, 0, 58, 0.60)',
    '0px 30px 64px rgba(0, 0, 58, 0.64)',
    '0px 32px 68px rgba(0, 0, 58, 0.68)',
    '0px 34px 72px rgba(0, 0, 58, 0.72)',
    '0px 36px 76px rgba(0, 0, 58, 0.76)',
    '0px 38px 80px rgba(0, 0, 58, 0.80)',
    '0px 40px 84px rgba(0, 0, 58, 0.84)',
    '0px 42px 88px rgba(0, 0, 58, 0.88)',
    '0px 44px 92px rgba(0, 0, 58, 0.92)',
  ],
  zIndex: {
    mobileStepper: 1000,
    fab: 1050,
    speedDial: 1050,
    appBar: 1100,
    drawer: 1200,
    modal: 1300,
    snackbar: 1400,
    tooltip: 1500,
  },
};

// Create the theme with component overrides
export const teddyTheme = createTheme(baseTheme, {
  components,
});

// Dark theme variant for future use
export const teddyDarkTheme = createTheme(
  {
    ...baseTheme,
    palette: {
      ...baseTheme.palette,
      mode: 'dark',
      primary: {
        main: '#FF6B33', // Lighter orange for dark backgrounds
        dark: '#E63900',
        light: '#FF8A5C',
        contrastText: birdDogTokens.colors.white,
      },
      background: {
        default: '#121212',
        paper: '#1E1E1E',
      },
      surface: {
        main: '#2A2A2A',
        variant: '#333333',
      },
      text: {
        primary: birdDogTokens.colors.white,
        secondary: '#B3B3B3',
        disabled: '#666666',
      },
      divider: 'rgba(255, 255, 255, 0.12)',
    },
  },
  {
    components,
  }
);

// Export theme utilities
export { birdDogTokens };
export type { BirdDogColors, BirdDogFonts, BirdDogSpacing } from './tokens';
