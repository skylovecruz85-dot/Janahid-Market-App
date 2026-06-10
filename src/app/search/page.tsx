
"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState, Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { ProductCard } from "@/components/product-card";
import { AdBanner } from "@/components/ad-banner";
import { Button } from "@/components/ui/button";
import { 
  Filter, SlidersHorizontal, Search as SearchIcon, 
  ArrowLeft, Loader2, BellRing, ChevronDown, X,
  Camera, Sparkles
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, limit, addDoc, where, orderBy } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

type SortOption = 'newest' | 'price_low' | 'price_high' | 'pro_boost';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();
  const searchTerm = searchParams.get("q") || "";
  const isVisual = searchParams.get("isVisual") === "true";
  
  const [creatingAlert, setCreatingAlert] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('pro_boost');
  const [priceRange, setPriceRange] = useState([0, 50000000]); 
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const userId = user?.uid || "guest";

  const searchQuery = useMemo(() => {
    if (!db) return null;
    return query(
      collection(db, "products"),
      where("status", "==", "active"),
      orderBy("isPremium", "desc"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
  }, [db]);

  const { data: allProducts, loading } = useCollection(searchQuery);

  const filteredResults = useMemo(() => {
    if (!allProducts) return [];
    
    let results = allProducts.filter((p: any) => {
      const matchesSearch = !searchTerm || (
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      const matchesPrice = (p.price || 0) >= priceRange[0] && (p.price || 0) <= priceRange[1];
      const matchesCondition = selectedConditions.length === 0 || selectedConditions.includes(p.condition);

      return matchesSearch && matchesPrice && matchesCondition;
    });

    if (sortBy === 'price_low') {
      results.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price_high') {
      results.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'newest') {
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      results.sort((a, b) => {
        if (a.isPremium && !b.isPremium) return -1;
        if (!a.isPremium && b.isPremium) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    return results;
  }, [allProducts, searchTerm, sortBy, priceRange, selectedConditions]);

  const handleCreateAlert = async () => {
    if (!db || !searchTerm || !user) {
      toast({ title: "Login Required", description: "Please sign in to create search alerts.", variant: "destructive" });
      return;
    }
    setCreatingAlert(true);
    
    try {
      await addDoc(collection(db, "users", userId, "alerts"), {
        query: searchTerm,
        createdAt: new Date().toISOString(),
        active: true
      });
      toast({
        title: "Alert Created!",
        description: `We'll notify you when new "${searchTerm}" items arrive.`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Could not create search alert.",
        variant: "destructive"
      });
    } finally {
      setCreatingAlert(false);
    }
  };

  const toggleCondition = (condition: string) => {
    setSelectedConditions(prev => 
      prev.includes(condition) 
        ? prev.filter(c => c !== condition) 
        : [...prev, condition]
    );
  };

  const resetFilters = () => {
    setPriceRange([0, 50000000]);
    setSelectedConditions([]);
  };

  const sortLabels: Record<SortOption, string> = {
    newest: 'Newest Arrivals',
    price_low: 'Price: Low to High',
    price_high: 'Price: High to Low',
    pro_boost: 'AI Pro Boost (Recommended)'
  };

  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl pb-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="flex items-center gap-6">
             <Link href="/">
               <Button variant="ghost" size="icon" className="text-[#B0B0B8] hover:text-white hover:bg-white/5 rounded-full w-12 h-12">
                 <ArrowLeft className="w-6 h-6" />
               </Button>
             </Link>
             <div>
               <h1 className="text-4xl font-black uppercase tracking-tighter">
                 Search <span className="text-primary">Results</span>
               </h1>
               <div className="flex items-center gap-2 mt-1">
                 {isVisual && <Camera className="w-4 h-4 text-primary animate-pulse" />}
                 <p className="text-[#B0B0B8] text-xs font-bold uppercase tracking-widest opacity-60">
                   {loading ? "Browsing Marketplace..." : `Found ${filteredResults.length} items matching `}
                   <span className="text-primary italic">&quot;{searchTerm || "Everything"}&quot;</span>
                 </p>
               </div>
             </div>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-2xl px-6 h-12 hover:border-primary/50 transition-all font-black text-[10px] uppercase tracking-widest">
                  Sort: {sortLabels[sortBy]} <ChevronDown className="ml-2 w-4 h-4 text-primary" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#1A1A22] border-[#2A2A35] text-white">
                <DropdownMenuItem onClick={() => setSortBy('pro_boost')}>AI Pro Boost (Recommended)</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('newest')}>Newest Arrivals</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('price_low')}>Price: Low to High</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('price_high')}>Price: High to Low</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-2xl px-8 h-12 hover:border-primary/50 transition-all font-black text-[10px] uppercase tracking-widest relative">
                  <SlidersHorizontal className="w-4 h-4 mr-2 text-primary" /> 
                  ADVANCED FILTERS
                  {(selectedConditions.length > 0 || priceRange[0] > 0) && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-black rounded-full flex items-center justify-center text-[8px] font-black animate-pulse shadow-lg shadow-primary/40">
                      !
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent className="bg-[#0A0A0F] border-l border-[#2A2A35] text-white w-full sm:max-w-md">
                <SheetHeader className="mb-10">
                  <SheetTitle className="text-2xl font-black uppercase tracking-tighter">Filter <span className="text-primary">Inventory</span></SheetTitle>
                  <SheetDescription className="text-[#B0B0B8] text-xs font-bold uppercase tracking-widest">Narrow down your hunt for the perfect deal.</SheetDescription>
                </SheetHeader>

                <div className="space-y-12">
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <Label className="text-[10px] font-black uppercase tracking-[2px] text-white opacity-60">Price Range (USH)</Label>
                      <div className="text-[10px] font-black text-primary">
                        {priceRange[0].toLocaleString()} - {priceRange[1].toLocaleString()}
                      </div>
                    </div>
                    <Slider
                      defaultValue={[0, 50000000]}
                      max={50000000}
                      step={50000}
                      value={priceRange}
                      onValueChange={setPriceRange}
                      className="py-4"
                    />
                  </div>

                  <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-[2px] text-white opacity-60">Condition</Label>
                    <div className="grid grid-cols-1 gap-3">
                      {['New', 'Used - Like New', 'Used - Good', 'Used - Fair'].map((condition) => (
                        <div key={condition} className="flex items-center space-x-3 bg-[#1A1A22] p-4 rounded-xl border border-[#2A2A35] hover:border-primary/30 transition-all">
                          <Checkbox 
                            id={condition} 
                            checked={selectedConditions.includes(condition)}
                            onCheckedChange={() => toggleCondition(condition)}
                            className="border-primary data-[state=checked]:bg-primary"
                          />
                          <Label htmlFor={condition} className="text-xs font-bold cursor-pointer flex-1">{condition}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <SheetFooter className="absolute bottom-0 left-0 right-0 p-8 bg-[#0A0A0F] border-t border-[#2A2A35] flex gap-4">
                  <Button variant="ghost" onClick={resetFilters} className="flex-1 font-black uppercase tracking-widest text-[10px] h-14 border border-[#2A2A35] rounded-xl">RESET</Button>
                  <Button onClick={() => setIsFilterOpen(false)} className="flex-[2] neon-gradient font-black uppercase tracking-widest text-[10px] h-14 rounded-xl neon-glow">APPLY FILTERS</Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <p className="text-[10px] font-black uppercase tracking-[4px] text-[#B0B0B8] animate-pulse">Filtering Database...</p>
          </div>
        ) : filteredResults.length > 0 ? (
          <div className="space-y-12">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
              {filteredResults.map((product: any, idx: number) => (
                <div key={product.id} className="contents">
                  <div className={cn("animate-fade-in", `stagger-${(idx % 5) + 1}`)}>
                    <ProductCard 
                      id={product.id}
                      title={product.title}
                      price={product.price}
                      location={product.location}
                      imageUrl={product.imageUrl}
                      imageHint={product.category}
                      isPremium={product.isPremium}
                    />
                  </div>
                  {idx === 4 && (
                    <Card className="col-span-full border-[#2A2A35] bg-[#1A1A22] p-4 flex items-center justify-center min-h-[100px] rounded-[16px]">
                       <AdBanner className="w-full" />
                    </Card>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-32 text-center bg-[#1A1A22] rounded-[40px] border border-dashed border-[#2A2A35] max-w-4xl mx-auto">
            <div className="w-24 h-24 bg-[#0A0A0F] border border-[#2A2A35] rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
              <SearchIcon className="w-10 h-10 text-[#2A2A35]" />
            </div>
            <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">No items found</h2>
            <p className="text-[#B0B0B8] max-w-sm mx-auto text-sm font-medium leading-relaxed opacity-60">
              We couldn't find any matches for your current filters. Try adjusting the price range or condition settings.
            </p>
            <div className="mt-12 flex justify-center gap-4">
              <Button onClick={resetFilters} variant="outline" className="px-12 h-14 rounded-full border-[#2A2A35] font-black uppercase tracking-widest text-[10px]">CLEAR FILTERS</Button>
              <Link href="/">
                <Button className="neon-gradient text-white font-black px-12 h-14 rounded-full shadow-2xl transition-all">GO BACK HOME</Button>
              </Link>
            </div>
          </div>
        )}

        {searchTerm && (
          <div className="mt-24 p-12 rounded-[40px] bg-primary/5 border-2 border-dashed border-primary/20 text-center backdrop-blur-md relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 blur-[100px] -mr-24 -mt-24 group-hover:bg-primary/20 transition-all" />
            <div className="flex flex-col items-center gap-2 mb-8">
              <BellRing className="w-12 h-12 text-primary animate-bounce" />
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Stay ahead of the market</h3>
              <p className="text-[#B0B0B8] max-w-md mx-auto text-xs font-bold uppercase tracking-widest opacity-60">
                Create an alert for <span className="text-primary italic">&quot;{searchTerm}&quot;</span> and we'll notify you the moment a matching product is posted.
              </p>
            </div>
            <Button 
              onClick={handleCreateAlert}
              disabled={creatingAlert}
              className="neon-gradient text-white font-black rounded-full px-16 h-16 text-lg shadow-2xl shadow-primary/20 hover:scale-105 transition-all active:scale-95 uppercase tracking-[2px]"
            >
              {creatingAlert ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : "ACTIVATE SEARCH ALERT"}
            </Button>
          </div>
        )}
    </main>
  );
}

export default function SearchResultsPage() {
  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center py-32 gap-6">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      }>
        <SearchResultsContent />
      </Suspense>
    </div>
  );
}
