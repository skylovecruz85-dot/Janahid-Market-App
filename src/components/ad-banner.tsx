
"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";

interface AdBannerProps {
  type?: 'horizontal' | 'vertical';
  className?: string;
}

export function AdBanner({ type = 'horizontal', className }: AdBannerProps) {
  return (
    <Card className={`relative overflow-hidden group cursor-pointer border-[#2A2A35] bg-[#1A1A22] rounded-[16px] ${className}`}>
      <div className={`relative ${type === 'horizontal' ? 'h-32 md:h-40' : 'h-64'}`}>
        <Image 
          src={`https://picsum.photos/seed/${type === 'horizontal' ? 'h_ad' : 'v_ad'}/1200/400`}
          alt="Sponsored Advertisement"
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-700 opacity-80"
          data-ai-hint="advertisement banner"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent flex flex-col justify-center p-6">
          <Badge className="w-fit mb-2 bg-primary/20 text-primary border-primary/30 text-[8px] font-black uppercase tracking-widest">
            Sponsored
          </Badge>
          <h4 className="text-white font-black text-sm md:text-lg uppercase tracking-tighter mb-1">
            Boost Your Business with Janahid Ads
          </h4>
          <p className="text-[#B0B0B8] text-[10px] md:text-xs font-medium max-w-md line-clamp-1">
            Reach 100k+ daily shoppers in Uganda. Start your first campaign today.
          </p>
          <div className="flex items-center gap-2 mt-3 text-primary text-[10px] font-black uppercase tracking-widest group-hover:translate-x-1 transition-transform">
            Learn More <ExternalLink className="w-3 h-3" />
          </div>
        </div>
      </div>
    </Card>
  );
}
