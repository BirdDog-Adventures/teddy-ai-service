import { Components, Theme } from '@mui/material/styles';
import { birdDogTokens } from './tokens';

export const components: Components<Theme> = {
  // Button Component
  MuiButton: {
    styleOverrides: {
      root: {
        textTransform: 'none',
        borderRadius: 8,
        fontWeight: 600,
        minHeight: 44, // Accessibility: minimum touch target
        fontSize: '0.875rem',
        letterSpacing: '0.02em',
        transition: 'all 0.2s ease-in-out',
      },
      contained: {
        boxShadow: 'none',
        '&:hover': {
          boxShadow: birdDogTokens.shadows.md,
          transform: 'translateY(-1px)',
        },
        '&:active': {
          transform: 'translateY(0)',
        },
      },
      outlined: {
        borderWidth: '2px',
        '&:hover': {
          borderWidth: '2px',
          backgroundColor: 'rgba(255, 75, 0, 0.04)',
        },
      },
      text: {
        '&:hover': {
          backgroundColor: 'rgba(255, 75, 0, 0.04)',
        },
      },
    },
  },

  // Card Component
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        boxShadow: birdDogTokens.shadows.sm,
        border: '1px solid rgba(0, 0, 0, 0.08)',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          boxShadow: birdDogTokens.shadows.md,
          transform: 'translateY(-2px)',
        },
      },
    },
  },

  // TextField Component
  MuiTextField: {
    styleOverrides: {
      root: {
        '& .MuiOutlinedInput-root': {
          borderRadius: 8,
          transition: 'all 0.2s ease-in-out',
          '&:hover fieldset': {
            borderColor: birdDogTokens.colors.hunterOrange,
          },
          '&.Mui-focused fieldset': {
            borderWidth: '2px',
            borderColor: birdDogTokens.colors.hunterOrange,
          },
        },
        '& .MuiInputLabel-root.Mui-focused': {
          color: birdDogTokens.colors.hunterOrange,
        },
      },
    },
  },

  // Chip Component
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 6,
        fontWeight: 500,
        fontSize: '0.75rem',
        height: 28,
      },
      colorSuccess: {
        backgroundColor: birdDogTokens.colors.grass,
        color: birdDogTokens.colors.white,
      },
      colorWarning: {
        backgroundColor: birdDogTokens.colors.sun,
        color: birdDogTokens.colors.midnight,
      },
      colorInfo: {
        backgroundColor: birdDogTokens.colors.water,
        color: birdDogTokens.colors.midnight,
      },
    },
  },

  // AppBar Component
  MuiAppBar: {
    styleOverrides: {
      root: {
        boxShadow: birdDogTokens.shadows.sm,
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
      },
    },
  },

  // Paper Component
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: 'none', // Remove default gradient
      },
      elevation1: {
        boxShadow: birdDogTokens.shadows.sm,
      },
      elevation2: {
        boxShadow: birdDogTokens.shadows.md,
      },
      elevation3: {
        boxShadow: birdDogTokens.shadows.lg,
      },
    },
  },

  // IconButton Component
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: 8,
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          backgroundColor: 'rgba(255, 75, 0, 0.08)',
          transform: 'scale(1.05)',
        },
      },
    },
  },

  // Tab Component
  MuiTab: {
    styleOverrides: {
      root: {
        textTransform: 'none',
        fontWeight: 500,
        fontSize: '0.875rem',
        minHeight: 48,
        '&.Mui-selected': {
          fontWeight: 600,
        },
      },
    },
  },

  // Alert Component
  MuiAlert: {
    styleOverrides: {
      root: {
        borderRadius: 8,
        fontSize: '0.875rem',
      },
      standardSuccess: {
        backgroundColor: `${birdDogTokens.colors.grass}15`,
        color: birdDogTokens.colors.grass,
        '& .MuiAlert-icon': {
          color: birdDogTokens.colors.grass,
        },
      },
      standardWarning: {
        backgroundColor: `${birdDogTokens.colors.sun}15`,
        color: birdDogTokens.colors.midnight,
        '& .MuiAlert-icon': {
          color: birdDogTokens.colors.sun,
        },
      },
      standardInfo: {
        backgroundColor: `${birdDogTokens.colors.water}15`,
        color: birdDogTokens.colors.midnight,
        '& .MuiAlert-icon': {
          color: birdDogTokens.colors.water,
        },
      },
    },
  },

  // Skeleton Component
  MuiSkeleton: {
    styleOverrides: {
      root: {
        backgroundColor: birdDogTokens.colors.sand,
        '&::after': {
          background: `linear-gradient(90deg, transparent, ${birdDogTokens.colors.white}, transparent)`,
        },
      },
    },
  },

  // LinearProgress Component
  MuiLinearProgress: {
    styleOverrides: {
      root: {
        borderRadius: 4,
        height: 6,
        backgroundColor: birdDogTokens.colors.sand,
      },
      bar: {
        borderRadius: 4,
      },
    },
  },

  // Stepper Component
  MuiStepLabel: {
    styleOverrides: {
      label: {
        fontSize: '0.875rem',
        fontWeight: 500,
        '&.Mui-active': {
          fontWeight: 600,
        },
        '&.Mui-completed': {
          fontWeight: 500,
        },
      },
    },
  },

  // Menu Component
  MuiMenu: {
    styleOverrides: {
      paper: {
        borderRadius: 8,
        boxShadow: birdDogTokens.shadows.lg,
        border: '1px solid rgba(0, 0, 0, 0.08)',
        marginTop: 4,
      },
    },
  },

  // MenuItem Component
  MuiMenuItem: {
    styleOverrides: {
      root: {
        fontSize: '0.875rem',
        minHeight: 40,
        '&:hover': {
          backgroundColor: 'rgba(255, 75, 0, 0.04)',
        },
        '&.Mui-selected': {
          backgroundColor: 'rgba(255, 75, 0, 0.08)',
          '&:hover': {
            backgroundColor: 'rgba(255, 75, 0, 0.12)',
          },
        },
      },
    },
  },
};
