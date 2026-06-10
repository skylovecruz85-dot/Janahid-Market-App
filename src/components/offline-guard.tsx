
'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { WifiOff, Home, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function OfflineGuard({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!mounted) return <>{children}</>;

  // Home page is exempt from the offline lock
  const isHome = pathname === '/';
  const shouldLock = !isOnline && !isHome;

  return (
    <>
      {children}
      
      {shouldLock && (
        <div className="fixed inset-0 z-[9999] bg-[#0A0A0F]/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
          <Card className="w-full max-w-sm p-8 bg-[#1A1A22] border-[#2A2A35] rounded-[32px] text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-red-500/50 animate-pulse" />
            
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <WifiOff className="w-10 h-10 text-red-500" />
            </div>
            
            <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">No Connection</h2>
            <p className="text-[#B0B0B8] text-sm font-medium leading-relaxed mb-8">
              This feature requires an active internet connection. Please check your network and try again later.
            </p>
            
            <div className="flex flex-col gap-3">
              <Button 
                onClick={() => router.push('/')}
                className="w-full neon-gradient text-white h-14 font-black rounded-xl shadow-lg flex gap-2"
              >
                <Home className="w-5 h-5" /> RETURN TO HOME
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => window.location.reload()}
                className="w-full text-[#B0B0B8] hover:text-white font-bold uppercase tracking-widest text-[10px]"
              >
                <RefreshCw className="w-3 h-3 mr-2" /> TRY AGAIN
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
