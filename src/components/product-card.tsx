"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Heart, Star, Video, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useUser } from "@/firebase";
import { doc, setDoc, deleteDoc, onSnapshot } from "firebase/firestore";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  id: string;
  title: string;
  price: number;
  location: string;
  imageUrl: string;
  imageHint: string;
  isPremium?: boolean;
  videoUrl?: string;
  views?: number;
}

export function ProductCard({ id, title, price, location, imageUrl, imageHint, isPremium, videoUrl, views }: ProductCardProps) {
  const [mounted, setMounted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const userId = user?.uid;

  useEffect(() => {
    setMounted(true);
    if (!db || !id || !userId) return;
    const favRef = doc(db, "users", userId, "favorites", id);
    const unsubscribe = onSnapshot(favRef, (doc) => {
      setIsSaved(doc.exists());
    });
    return () => unsubscribe();
  }, [db, id, userId]);

  const toggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!db || !userId) {
      toast({ title: "Authentication Required", description: "Please login to save items.", variant: "destructive" });
      return;
    }

    const favRef = doc(db, "users", userId, "favorites", id);

    try {
      if (isSaved) {
        await deleteDoc(favRef);
        toast({ title: "Removed from Favorites" });
      } else {
        await setDoc(favRef, { id, title, price, location, imageUrl, addedAt: new Date().toISOString() });
        toast({ title: "Added to Favorites" });
      }
    } catch (err) {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  if (!mounted) return <div className="aspect-square bg-[#1A1A22] rounded-xl animate-pulse" />;

  return (
    <Link 
      href={`/product/${id}`} 
      className="block h-full group"
      onMouseEnter={() => { setIsHovered(true); videoRef.current?.play(); }}
      onMouseLeave={() => { setIsHovered(false); videoRef.current?.pause(); if (videoRef.current) videoRef.current.currentTime = 0; }}
    >
      <Card className="overflow-hidden h-full transition-all duration-500 bg-[#1A1A22] border border-[#2A2A35] rounded-xl group-hover:border-primary/50 group-hover:shadow-[0_15px_40px_rgba(0,201,255,0.2)] relative flex flex-col">
        <div className="relative aspect-square overflow-hidden bg-[#0A0A0F]">
          <Image 
            src={imageUrl || "https://picsum.photos/seed/placeholder/400/400"} 
            alt={title}
            fill
            className={`object-cover transition-all duration-700 ease-out group-hover:scale-110 ${isHovered && videoUrl ? 'opacity-0' : 'opacity-100'}`}
            data-ai-hint={imageHint}
          />
          
          {videoUrl && (
            <video ref={videoRef} src={videoUrl} muted loop playsInline className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />
          )}

          {isPremium && (
            <Badge className="absolute top-3 left-3 neon-gradient border-none font-black text-[9px] tracking-[2px] uppercase neon-glow text-white h-5 shadow-lg z-20">TOP</Badge>
          )}

          <button 
            onClick={toggleSave}
            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all duration-300 hover:scale-110 z-20 active:scale-90 ${
              isSaved ? "bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]" : "bg-black/30 text-white/80 hover:bg-black/60 border border-white/10"
            }`}
          >
            <Heart className={cn("w-4 h-4 transition-all", isSaved && "fill-current scale-110")} />
          </button>
        </div>
        <CardContent className="p-4 flex flex-col flex-1 gap-1">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-500 fill-yellow-500" /><span className="text-[10px] font-bold text-white">4.8</span></div>
            {views !== undefined && <div className="flex items-center gap-1 text-[9px] text-[#B0B0B8] font-bold uppercase tracking-widest"><Eye className="w-3 h-3" /> {views}</div>}
          </div>
          <h3 className="font-bold text-sm line-clamp-2 min-h-[40px] leading-tight text-white/90 group-hover:text-primary transition-colors">{title}</h3>
          <div className="rainbow-text font-black text-xl mt-1 tracking-tighter">USH {price.toLocaleString()}</div>
          <div className="flex items-center text-[10px] text-[#B0B0B8] mt-1 uppercase font-black tracking-[2px] opacity-60"><MapPin className="w-3 h-3 mr-1 text-primary" />{location}</div>
        </CardContent>
      </Card>
    </Link>
  );
}
