
"use client";

import { useEffect, useState } from "react";

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onFinish, 500);
    }, 6000);
    return () => clearTimeout(timer);
  }, [onFinish]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[999] bg-[#0A0A0F] flex flex-col items-center justify-center transition-opacity duration-500">
      <div className="animate-fade-in flex flex-col items-center gap-6">
        <div className="relative w-32 h-32 bg-[#1A1A22] border border-[#2A2A35] rounded-[24px] flex items-center justify-center shadow-2xl neon-glow">
          <div className="flex flex-col items-center justify-center">
            <svg 
              width="64" 
              height="64" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-[0_0_12px_rgba(93,64,55,0.4)]"
            >
              <path 
                d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C14.1565 21 16.126 20.2435 17.6534 18.9813C12.8711 18.9813 9 15.1102 9 10.3279C9 8.24303 9.73453 6.32975 10.9622 4.82348C11.3023 4.40698 12.016 3 12 3Z" 
                fill="#5D4037" 
              />
              <path 
                d="M17 5L17.6 6.8H19.4L17.9 7.9L18.5 9.7L17 8.6L15.5 9.7L16.1 7.9L14.6 6.8H16.4L17 5Z" 
                fill="#00C9FF" 
                className="animate-pulse"
              />
            </svg>
          </div>
        </div>
        
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tighter font-headline text-white uppercase">
            JANAHID <span className="text-primary">MARKET</span>
          </h1>
          <p className="text-[#B0B0B8] text-[8px] font-bold tracking-[4px] uppercase mt-2 opacity-60">
            Premium Marketplace
          </p>
        </div>
      </div>
    </div>
  );
}
