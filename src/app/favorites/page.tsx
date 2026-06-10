
"use client";

import { useMemo, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingBag, ArrowRight, HeartOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, orderBy } from "firebase/firestore";
import { useRouter } from "next/navigation";

export default function FavoritesPage() {
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const userId = user?.uid;

  // Protect route
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const favoritesQuery = useMemo(() => {
    if (!db || !userId) return null;
    return query(
      collection(db, "users", userId, "favorites"),
      orderBy("addedAt", "desc")
    );
  }, [db, userId]);

  const { data: favorites, loading } = useCollection(favoritesQuery);

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-12">
          <div>
            <h1 className="text-3xl font-bold uppercase tracking-tighter flex items-center gap-3">
              <Heart className="w-8 h-8 text-primary fill-primary animate-pulse" /> Saved Items
            </h1>
            <p className="text-[#B0B0B8] mt-1 text-sm uppercase tracking-widest font-bold opacity-60">Products you're interested in</p>
          </div>
          <Link href="/">
            <Button variant="ghost" className="text-primary font-bold hover:bg-primary/10 rounded-full px-6">
              Back to Marketplace <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Loading your collection...</p>
          </div>
        ) : favorites && favorites.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {favorites.map((product: any) => (
              <ProductCard 
                key={product.id}
                id={product.id}
                title={product.title}
                price={product.price}
                location={product.location}
                imageUrl={product.imageUrl}
                imageHint={product.title}
                isPremium={product.isPremium}
              />
            ))}
          </div>
        ) : (
          <Card className="p-20 text-center bg-[#1A1A22] border-[#2A2A35] rounded-[40px] border-dashed flex flex-col items-center">
            <div className="w-24 h-24 bg-[#0A0A0F] rounded-full flex items-center justify-center mb-8 border border-[#2A2A35] shadow-inner">
              <HeartOff className="w-10 h-10 text-[#2A2A35]" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 uppercase tracking-tight">Your wishlist is empty</h2>
            <p className="text-[#B0B0B8] mb-10 max-w-xs mx-auto text-sm leading-relaxed">
              Found something you like? Tap the heart icon on any ad to save it here for later.
            </p>
            <Link href="/">
              <Button className="neon-gradient px-12 h-14 font-bold rounded-full shadow-2xl shadow-primary/20 hover:scale-105 transition-all">
                EXPLORE DEALS
              </Button>
            </Link>
          </Card>
        )}

        <div className="mt-24 mb-12">
          <h2 className="text-xs font-bold text-[#B0B0B8] uppercase tracking-[4px] mb-8 text-center opacity-50">Activity Highlights</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl flex items-center gap-5 hover:border-primary/30 transition-all group">
              <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center group-hover:bg-primary/20 transition-all">
                <ShoppingBag className="w-7 h-7 text-primary" />
              </div>
              <div>
                <div className="text-white font-bold text-lg">{favorites?.length || 0} Items</div>
                <div className="text-xs text-[#B0B0B8] uppercase tracking-wider font-bold">In your wishlist</div>
              </div>
            </Card>
            <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl flex items-center gap-5 hover:border-accent/30 transition-all group">
              <div className="w-14 h-14 bg-accent/10 rounded-2xl flex items-center justify-center group-hover:bg-accent/20 transition-all">
                <Heart className="w-7 h-7 text-accent" />
              </div>
              <div>
                <div className="text-white font-bold text-lg">Price Monitoring</div>
                <div className="text-xs text-[#B0B0B8] uppercase tracking-wider font-bold">Automatic alerts active</div>
              </div>
            </Card>
            <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl flex items-center gap-5 hover:border-secondary/30 transition-all group">
              <div className="w-14 h-14 bg-secondary/10 rounded-2xl flex items-center justify-center group-hover:bg-secondary/20 transition-all">
                <ArrowRight className="w-7 h-7 text-secondary" />
              </div>
              <div>
                <div className="text-white font-bold text-lg">New Deals</div>
                <div className="text-xs text-[#B0B0B8] uppercase tracking-wider font-bold">Matching your taste</div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
