'use client';

import React from 'react';
import {
  Button as MuiButton,
  ButtonProps as MuiButtonProps,
} from '@mui/material';
import { styled } from '@mui/material/styles';

// Extended props interface
export interface ButtonProps extends Omit<MuiButtonProps, 'variant'> {
  /**
   * The variant of the button
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary' | 'outlined' | 'text';
  /**
   * The size of the button
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * Whether the button should take full width
   * @default false
   */
  fullWidth?: boolean;
  /**
   * Whether the button is in a loading state
   * @default false
   */
  loading?: boolean;
  /**
   * Icon to display before the button text
   */
  startIcon?: React.ReactNode;
  /**
   * Icon to display after the button text
   */
  endIcon?: React.ReactNode;
}

// Styled button with BirdDog theme integration
const StyledButton = styled(MuiButton)(() => ({
  // Base styles are handled by our theme overrides
  // Additional custom styles can be added here if needed

  '&.loading': {
    pointerEvents: 'none',
    opacity: 0.7,
  },
}));

/**
 * Button component with BirdDog styling and enhanced functionality
 *
 * @example
 * ```tsx
 * <Button variant="primary" size="medium">
 *   Click me
 * </Button>
 * ```
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled,
  children,
  className,
  startIcon,
  endIcon,
  ...props
}) => {
  // Map our custom variants to MUI variants
  const getMuiVariant = (
    variant: ButtonProps['variant']
  ): MuiButtonProps['variant'] => {
    switch (variant) {
      case 'primary':
        return 'contained';
      case 'secondary':
        return 'contained';
      case 'outlined':
        return 'outlined';
      case 'text':
        return 'text';
      default:
        return 'contained';
    }
  };

  // Map our custom variants to MUI colors
  const getMuiColor = (
    variant: ButtonProps['variant']
  ): MuiButtonProps['color'] => {
    switch (variant) {
      case 'primary':
        return 'primary';
      case 'secondary':
        return 'secondary';
      case 'outlined':
        return 'primary';
      case 'text':
        return 'primary';
      default:
        return 'primary';
    }
  };

  return (
    <StyledButton
      variant={getMuiVariant(variant)}
      color={getMuiColor(variant)}
      size={size}
      disabled={disabled || loading}
      className={`${loading ? 'loading' : ''} ${className || ''}`}
      startIcon={loading ? undefined : startIcon}
      endIcon={loading ? undefined : endIcon}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </StyledButton>
  );
};

export default Button;
