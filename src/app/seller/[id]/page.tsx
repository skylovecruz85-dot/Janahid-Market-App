
"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { ProductCard } from "@/components/product-card";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useCollection, useDoc } from "@/firebase";
import { collection, query, where, orderBy, doc } from "firebase/firestore";
import { MapPin, CheckCircle2, ShoppingBag, Loader2, ArrowLeft, Calendar, ShieldCheck, Zap, Star, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SellerProfilePage() {
  const params = useParams();
  const db = useFirestore();
  const sellerId = params.id as string;

  const sellerRef = useMemo(() => {
    if (!db || !sellerId) return null;
    return doc(db, "users", sellerId);
  }, [db, sellerId]);

  const { data: sellerProfile, loading: profileLoading } = useDoc(sellerRef);

  const sellerProductsQuery = useMemo(() => {
    if (!db || !sellerId) return null;
    return query(
      collection(db, "products"),
      where("sellerId", "==", sellerId),
      where("status", "==", "active"),
      orderBy("createdAt", "desc")
    );
  }, [db, sellerId]);

  const { data: listings, loading: listingsLoading } = useCollection(sellerProductsQuery);

  const joinedYear = useMemo(() => {
    if (!sellerProfile?.joinedAt) return new Date().getFullYear();
    return new Date(sellerProfile.joinedAt).getFullYear();
  }, [sellerProfile]);

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      {/* Banner Section for Pro Sellers */}
      <div className="h-[240px] md:h-[340px] w-full relative overflow-hidden bg-[#1A1A22]">
        {sellerProfile?.bannerUrl ? (
          <img src={sellerProfile.bannerUrl} alt="Store Banner" className="w-full h-full object-cover opacity-60" />
        ) : (
          <div className="w-full h-full neon-gradient opacity-20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] via-transparent to-transparent" />
        {sellerProfile?.isPremium && (
          <Badge className="absolute top-8 right-8 neon-gradient text-[10px] font-black uppercase tracking-widest px-6 h-8 shadow-2xl">PRO STORE</Badge>
        )}
      </div>

      <main className="container mx-auto px-4 relative -mt-32 md:-mt-40 z-10 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Profile Info */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-[32px] text-center shadow-2xl relative overflow-hidden">
              <div className="relative">
                <div className="w-32 h-32 mx-auto rounded-[24px] neon-gradient p-1.5 neon-glow mb-6">
                  <div className="w-full h-full rounded-[22px] bg-[#1A1A22] flex items-center justify-center text-5xl font-black">
                    {sellerProfile?.photoURL ? (
                      <img src={sellerProfile.photoURL} alt="Seller" className="w-full h-full object-cover rounded-[22px]" />
                    ) : (
                      sellerProfile?.shopName?.charAt(0) || sellerProfile?.displayName?.charAt(0) || "S"
                    )}
                  </div>
                </div>
                {sellerProfile?.isIdentityVerified && (
                  <div className="absolute bottom-6 right-8 w-8 h-8 bg-blue-500 rounded-full border-4 border-[#1A1A22] flex items-center justify-center shadow-lg">
                    <ShieldCheck className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              
              <h1 className="text-2xl font-black uppercase tracking-tighter">
                {sellerProfile?.shopName || sellerProfile?.displayName || "Marketplace Seller"}
              </h1>
              
              <div className="flex flex-col items-center gap-3 mt-4">
                 <div className="flex items-center gap-1.5 px-4 py-1.5 bg-primary/10 rounded-full border border-primary/20">
                   <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                   <span className="text-xs font-black text-white">{sellerProfile?.rating || "5.0"}</span>
                   <span className="text-[10px] text-[#B0B0B8] uppercase font-bold">({sellerProfile?.reviewCount || 0} Reviews)</span>
                 </div>
                 {sellerProfile?.isPremium && (
                   <Badge className="bg-secondary/10 text-secondary border-none text-[8px] font-black uppercase tracking-[2px]">FAST RESPONDER</Badge>
                 )}
              </div>
              
              {sellerProfile?.bio && (
                <p className="mt-8 text-xs text-[#B0B0B8] font-medium leading-relaxed italic border-t border-[#2A2A35] pt-6">
                  "{sellerProfile.bio}"
                </p>
              )}

              <div className="mt-10 space-y-4 text-left">
                <div className="flex items-center gap-3 text-[10px] font-bold text-[#B0B0B8] uppercase tracking-wider">
                  <MapPin className="w-4 h-4 text-primary" />
                  {sellerProfile?.location || "Kampala, Uganda"}
                </div>
                <div className="flex items-center gap-3 text-[10px] font-bold text-[#B0B0B8] uppercase tracking-wider">
                  <Calendar className="w-4 h-4 text-primary" />
                  Partner since {joinedYear}
                </div>
                <div className="flex items-center gap-3 text-[10px] font-bold text-[#B0B0B8] uppercase tracking-wider">
                  <ShoppingBag className="w-4 h-4 text-primary" />
                  {listings?.length || 0} Products Online
                </div>
              </div>

              <div className="mt-10 pt-10 border-t border-[#2A2A35] grid grid-cols-2 gap-2">
                 <Button className="neon-gradient text-white h-12 rounded-xl text-[10px] font-black uppercase"><MessageCircle className="mr-2 w-4 h-4" /> CHAT</Button>
                 <Button variant="outline" className="border-[#2A2A35] text-white h-12 rounded-xl text-[10px] font-black uppercase"><Phone className="mr-2 w-4 h-4" /> CALL</Button>
              </div>
            </Card>

            <Card className="p-6 bg-primary/5 border border-dashed border-primary/20 rounded-[24px]">
              <h3 className="text-[10px] font-black uppercase tracking-[3px] text-primary mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4" /> Verified Trade
              </h3>
              <p className="text-[10px] text-[#B0B0B8] leading-relaxed font-bold uppercase tracking-widest opacity-60">
                This store has been checked by Janahid AI for safety and reliability.
              </p>
            </Card>
          </div>

          {/* Main Listings Area */}
          <div className="lg:col-span-3 pt-12 md:pt-16">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-3xl font-black uppercase tracking-tighter">
                Shop <span className="text-primary">Inventory</span>
              </h2>
              <Badge variant="outline" className="border-[#2A2A35] text-[#B0B0B8] font-black px-6 h-8">
                {listings?.length || 0} ACTIVE ADS
              </Badge>
            </div>

            {listingsLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" /></div>
            ) : listings && listings.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 lg:gap-6">
                {listings.map((product: any) => (
                  <ProductCard 
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    price={product.price}
                    location={product.location}
                    imageUrl={product.imageUrl}
                    imageHint={product.category}
                    isPremium={product.isPremium}
                  />
                ))}
              </div>
            ) : (
              <Card className="p-24 text-center bg-[#1A1A22] border-[#2A2A35] rounded-[40px] border-dashed">
                 <ShoppingBag className="w-20 h-20 text-[#2A2A35] mx-auto mb-6" />
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Inventory Empty</h3>
                 <p className="text-[#B0B0B8] text-sm mt-2 font-medium">This seller currently has no items for sale.</p>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
