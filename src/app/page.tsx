"use client";

import { useState, useMemo, useEffect } from "react";
import { SplashScreen } from "@/components/splash-screen";
import { Navbar } from "@/components/navbar";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdBanner } from "@/components/ad-banner";
import { MarketplacePulse } from "@/components/marketplace-pulse";
import { Card } from "@/components/ui/card";
import { useFirestore, useCollection, useDoc, useUser } from "@/firebase";
import { collection, query, orderBy, limit, where, doc } from "firebase/firestore";
import { 
  Smartphone, Car, Home, Sofa, Scissors, Droplet,
  Zap, Flame, Search, LayoutGrid, ShieldCheck, Rocket, History
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

const categories = [
  { name: "Vehicles", icon: Car, color: "bg-orange-500/20 text-orange-400", slug: "vehicles" },
  { name: "Property", icon: Home, color: "bg-blue-500/20 text-blue-400", slug: "property" },
  { name: "Electronics", icon: Smartphone, color: "bg-purple-500/20 text-purple-400", slug: "electronics" },
  { name: "Home & Garden", icon: Sofa, color: "bg-green-500/20 text-green-400", slug: "home" },
  { name: "Fashion", icon: Scissors, color: "bg-pink-500/20 text-pink-400", slug: "fashion" },
  { name: "Plumbing", icon: Droplet, color: "bg-blue-600/20 text-blue-300", slug: "plumbing" },
];

export default function Marketplace() {
  const [showSplash, setShowSplash] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [recentViews, setRecentViews] = useState<any[]>([]);
  
  const db = useFirestore();
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.uid;

  useEffect(() => {
    const hasSeenSplash = sessionStorage.getItem('janahid_splash_seen');
    if (!hasSeenSplash) setShowSplash(true);
    setIsReady(true);
    
    const savedViews = localStorage.getItem('janahid_recent_views');
    if (savedViews) {
      try { setRecentViews(JSON.parse(savedViews)); } catch (e) {}
    }
  }, []);

  const handleSplashFinish = () => {
    setShowSplash(false);
    sessionStorage.setItem('janahid_splash_seen', 'true');
  };

  const productsQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, "products"), where("status", "==", "active"), orderBy("isPremium", "desc"), orderBy("createdAt", "desc"), limit(20));
  }, [db]);

  const { data: products, loading } = useCollection(productsQuery);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) router.push(`/search?q=${encodeURIComponent(searchVal)}`);
  };

  if (!isReady) return null;
  if (showSplash) return <SplashScreen onFinish={handleSplashFinish} />;

  return (
    <div className="flex flex-col min-h-screen bg-[#0A0A0F]">
      <Navbar />
      
      <section className="relative h-[460px] md:h-[520px] flex items-center justify-center overflow-hidden border-b border-[#2A2A35]">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-30" />
        <div className="container relative z-10 px-4 text-center">
          <Badge className="neon-gradient text-[10px] font-black tracking-[4px] px-6 h-8 uppercase mb-6 shadow-2xl">EAST AFRICA'S FASTEST MARKET</Badge>
          <h1 className="text-5xl md:text-8xl font-black uppercase tracking-tighter mb-4">SELL IT. <span className="rainbow-text">FAST.</span></h1>
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto relative mt-12">
            <div className="p-2 bg-[#1A1A22]/80 backdrop-blur-2xl border border-[#2A2A35] rounded-3xl flex gap-2 shadow-2xl">
               <div className="flex-1 relative">
                 <Search className="absolute left-4 top-4 text-primary w-5 h-5" />
                 <Input value={searchVal} onChange={(e) => setSearchVal(e.target.value)} placeholder="What are you looking for today?" className="h-14 bg-transparent border-none text-white pl-12 text-lg focus-visible:ring-0" />
               </div>
               <Button type="submit" className="neon-gradient h-14 px-10 rounded-2xl font-black text-white hover:opacity-90 shadow-xl">SEARCH</Button>
            </div>
          </form>
        </div>
      </section>

      <main className="flex-1 container mx-auto px-4 py-8">
        <MarketplacePulse />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-16">
          <div className="lg:col-span-3">
             <div className="mb-16">
                <div className="flex justify-between items-center mb-8">
                   <h2 className="text-xs font-black uppercase tracking-[3px] text-[#B0B0B8] flex items-center gap-3"><Zap className="w-4 h-4 text-primary" /> FAST SELL CATEGORIES</h2>
                   <Link href="/categories" className="text-[10px] font-black uppercase text-primary hover:underline">VIEW ALL</Link>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-6">
                  {categories.map((cat) => (
                    <button key={cat.name} onClick={() => router.push(`/seller/post?category=${cat.slug}`)} className="flex flex-col items-center gap-3 group transition-all">
                      <div className={cn(`w-full aspect-square rounded-3xl flex items-center justify-center shadow-lg transition-all border`, `${cat.color} border-white/5 group-hover:scale-110`)}>
                        <cat.icon className="w-8 h-8" />
                      </div>
                      <span className="text-[10px] font-bold text-center uppercase tracking-widest text-[#B0B0B8] group-hover:text-white">{cat.name}</span>
                    </button>
                  ))}
                </div>
             </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
             <Card className="p-8 bg-primary/5 border-2 border-dashed border-primary/20 rounded-[32px] text-center">
                <ShieldCheck className="w-12 h-12 text-primary mx-auto mb-4" />
                <h3 className="font-black uppercase tracking-tighter text-white">Trust Janahid</h3>
                <p className="text-[10px] text-[#B0B0B8] uppercase mt-2">Identity shielding active for every transaction.</p>
             </Card>
          </div>
        </div>

        {recentViews.length > 0 && (
          <div className="mb-16">
             <h2 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3"><History className="text-primary" /> Recently Viewed</h2>
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {recentViews.map((p: any) => (
                  <ProductCard key={p.id} id={p.id} title={p.title} price={p.price} location={p.location} imageUrl={p.imageUrl} imageHint={p.title} />
                ))}
             </div>
          </div>
        )}

        <div className="mb-12">
          <h2 className="text-[18px] font-bold uppercase tracking-[1px] text-white mb-8">FEATURED LISTINGS</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-[16px]">
            {loading ? [...Array(10)].map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl bg-[#1A1A22]" />) : products?.map((product: any) => (
              <ProductCard key={product.id} id={product.id} title={product.title} price={product.price} location={product.location} imageUrl={product.imageUrl} imageHint={product.category} isPremium={product.isPremium} />
            ))}
          </div>
        </div>

        <AdBanner className="mb-12" />
      </main>
    </div>
  );
}
