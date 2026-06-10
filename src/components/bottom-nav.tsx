
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Heart, 
  MessageSquare, 
  Plus, 
  LayoutDashboard,
  Home
} from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();

  // Navigation is now always visible since mandatory registration was removed
  const navItems = [
    { icon: Home, label: "Home", href: "/" },
    { icon: MessageSquare, label: "Chat", href: "/chat" },
    { icon: Plus, label: "Post", href: "/seller/post", isCenter: true },
    { icon: Heart, label: "Saved", href: "/favorites" },
    { icon: LayoutDashboard, label: "My Ads", href: "/seller/dashboard" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0A0F]/95 backdrop-blur-2xl border-t border-[#2A2A35] px-2 h-20 md:hidden flex justify-around items-center">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        
        if (item.isCenter) {
          return (
            <div key={item.href} className="relative -top-6 flex flex-col items-center">
              <Link 
                href={item.href}
                className="w-16 h-16 rounded-full neon-gradient flex items-center justify-center transition-transform active:scale-90 border-[6px] border-[#0A0A0F] shadow-[0_0_20px_rgba(0,201,255,0.4)]"
              >
                <item.icon className="w-8 h-8 text-white" strokeWidth={3} />
              </Link>
              <span className="text-[10px] font-bold text-primary mt-1 uppercase tracking-tighter">SELL</span>
            </div>
          );
        }

        return (
          <Link 
            key={item.href} 
            href={item.href} 
            className={cn(
              "flex flex-col items-center gap-1 transition-all duration-300 min-w-[64px]",
              isActive ? "text-primary scale-110" : "text-[#B0B0B8] hover:text-white"
            )}
          >
            <item.icon className={cn("w-6 h-6", isActive && "drop-shadow-[0_0_8px_rgba(0,201,255,0.5)]")} />
            <span className="text-[9px] font-bold uppercase tracking-widest">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
