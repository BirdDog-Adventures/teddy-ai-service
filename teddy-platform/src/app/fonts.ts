import { Inter } from 'next/font/google';

// Inter font from Google Fonts
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  weight: ['300', '400', '500', '600', '700'],
});

// Font class names for use in components
// Note: Obviously font will be loaded when font files are added to src/app/fonts/
export const fontClassNames = `${inter.variable}`;

// Export a placeholder for Obviously font variable
export const obviouslyVariable = '--font-obviously';
