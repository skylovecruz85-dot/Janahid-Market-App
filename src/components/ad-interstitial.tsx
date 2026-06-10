
"use client";

import { X, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";

export function AdInterstitial({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#1A1A22] border border-[#2A2A35] rounded-[24px] w-full max-w-md overflow-hidden relative shadow-2xl animate-fade-in">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors border border-white/10"
        >
          <X className="w-6 h-6" />
        </button>
        
        <div className="relative aspect-video w-full group">
           <Image 
             src="https://picsum.photos/seed/janahid_ad/600/400" 
             alt="Advertisement"
             fill
             className="object-cover group-hover:scale-105 transition-transform duration-[2000ms]"
             data-ai-hint="luxury shopping advertisement"
           />
           <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A22] to-transparent" />
           <Badge className="absolute bottom-4 left-4 bg-primary text-black font-black uppercase text-[10px] tracking-widest px-4">SPONSORED</Badge>
        </div>

        <div className="p-8 text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center neon-glow">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Grow Your Shop Today</h2>
          <p className="text-[#B0B0B8] text-sm leading-relaxed font-medium">
            Janahid Ads help you reach 10x more buyers. Verified sellers see a 65% increase in sales within 48 hours.
          </p>
          
          <div className="pt-4 space-y-3">
            <Button 
              className="w-full neon-gradient h-14 text-white font-black rounded-xl neon-glow text-lg uppercase tracking-widest active:scale-95 transition-all flex gap-2"
              onClick={onClose}
            >
              BOOST MY BUSINESS <ExternalLink className="w-5 h-5" />
            </Button>
            <button 
              className="text-[10px] text-[#B0B0B8] hover:text-white font-bold uppercase tracking-[2px] transition-colors"
              onClick={onClose}
            >
              Skip in 5 seconds
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
