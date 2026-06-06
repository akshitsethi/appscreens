import type { Metadata } from 'next';
import { GOOGLE_FONTS_HREF } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'App Screens — Screenshot Maker',
  description: 'Create App Store & Google Play screenshots',
};

// Apply the saved theme before paint to avoid a flash. Dark is the default.
const themeScript = `try{if(localStorage.getItem('app-screens:theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
