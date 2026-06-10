
import type {Metadata, Viewport} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { BottomNav } from "@/components/bottom-nav";
import { ThemeProvider } from "@/components/theme-provider";
import { FirebaseProvider } from "@/firebase/provider";
import { NotificationToastListener } from "@/components/notification-toast-listener";
import { OfflineGuard } from "@/components/offline-guard";
import { FloatingAIAdvisor } from "@/components/floating-ai-advisor";

export const metadata: Metadata = {
  title: 'Janahid Market | Buy & Sell Everything in Uganda',
  description: 'High-speed AI-powered marketplace for products, property, and services in Uganda. Post ads for free and get cinematic AI promotions.',
  keywords: ['marketplace Uganda', 'buy and sell Kampala', 'Janahid Market', 'online shopping Uganda', 'cars for sale Uganda', 'property for sale Kampala'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Janahid Market',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: 'Janahid Market | Smart AI Marketplace',
    description: 'Buy and sell with AI-optimized listings and visual search in Uganda.',
    url: 'https://janahid-market.firebaseapp.com',
    siteName: 'Janahid Market',
    images: [
      {
        url: 'https://picsum.photos/seed/logo1/1200/630',
        width: 1200,
        height: 630,
        alt: 'Janahid Market Preview',
      },
    ],
    locale: 'en_UG',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0A0A0F',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="https://picsum.photos/seed/logo1/180/180" />
      </head>
      <body className="font-body antialiased bg-background text-foreground min-h-screen pb-20 md:pb-0">
        <FirebaseProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <OfflineGuard>
              <NotificationToastListener />
              {children}
              <FloatingAIAdvisor />
              <BottomNav />
              <Toaster />
            </OfflineGuard>
          </ThemeProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
