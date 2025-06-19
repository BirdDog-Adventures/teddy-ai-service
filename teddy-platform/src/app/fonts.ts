import { Inter } from 'next/font/google';
import localFont from 'next/font/local';

// Inter font from Google Fonts
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  weight: ['300', '400', '500', '600', '700'],
});

// Obviously font from local files
export const obviously = localFont({
  src: [
    {
      path: './fonts/Obviously-Light.otf',
      weight: '300',
      style: 'normal',
    },
    {
      path: './fonts/Obviously-Regular.otf',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/Obviously-Medium.otf',
      weight: '500',
      style: 'normal',
    },
    {
      path: './fonts/Obviously-Semibold.otf',
      weight: '600',
      style: 'normal',
    },
    {
      path: './fonts/Obviously-Bold.otf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-obviously',
  display: 'block',
});

// Font class names for use in components
export const fontClassNames = `${obviously.variable} ${inter.variable}`;

// Export variables for easy access
export const obviouslyVariable = '--font-obviously';
export const interVariable = '--font-inter';
