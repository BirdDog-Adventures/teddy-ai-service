import type { Metadata } from "next";
import { fontClassNames } from './fonts';
import { ThemeRegistry } from './ThemeRegistry';
import "./globals.css";

export const metadata: Metadata = {
  title: "Teddy Platform | BirdDog",
  description: "Next-generation landowner platform for property management, agricultural leases, and revenue optimization.",
  keywords: "landowner, property management, agricultural leases, farm leases, land optimization",
  authors: [{ name: "BirdDog" }],
  viewport: "width=device-width, initial-scale=1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={fontClassNames}>
        <ThemeRegistry>
          {children}
        </ThemeRegistry>
      </body>
    </html>
  );
}
