"use client";

import { useEffect, useState } from "react";
import { Activity, TrendingUp, ShoppingBag, MessageSquare, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const SIMULATED_EVENTS = [
  { text: "John in Kampala just inquired about an iPhone 15 Pro", icon: MessageSquare, color: "text-primary" },
  { text: "New Premium Listing: Toyota Harrier in Kira", icon: Zap, color: "text-secondary" },
  { text: "Item Sold: Luxury Sofa in Entebbe", icon: ShoppingBag, color: "text-accent" },
  { text: "5 buyers are looking for 'Modern Apartments'", icon: TrendingUp, color: "text-primary" },
  { text: "Sarah just verified her identity shield", icon: Activity, color: "text-secondary" },
];

export function MarketplacePulse() {
  const [mounted, setMounted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % SIMULATED_EVENTS.length);
        setIsVisible(true);
      }, 500);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (!mounted) return <div className="mb-8 w-full h-10 bg-[#1A1A22]/40 rounded-full border border-[#2A2A35]" />;

  const event = SIMULATED_EVENTS[currentIndex];

  return (
    <div className="mb-8 w-full bg-[#1A1A22]/40 backdrop-blur-md border border-[#2A2A35] h-10 rounded-full flex items-center px-6 overflow-hidden relative">
      <div className="flex items-center gap-3 shrink-0 mr-4">
        <div className="relative">
          <Activity className="w-4 h-4 text-primary animate-pulse" />
          <div className="absolute inset-0 bg-primary/20 blur-lg animate-pulse" />
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-[#B0B0B8]">MARKET PULSE:</span>
      </div>

      <div className={cn(
        "flex items-center gap-3 transition-all duration-500",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
      )}>
        <event.icon className={cn("w-3.5 h-3.5", event.color)} />
        <span className="text-[11px] font-bold text-white/90 truncate uppercase tracking-tight">
          {event.text}
        </span>
      </div>

      <div className="ml-auto hidden sm:flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
        <span className="text-[9px] font-black text-secondary uppercase tracking-[2px]">LIVE</span>
      </div>
    </div>
  );
}
