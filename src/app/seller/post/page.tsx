
"use client";

import { useState, useRef, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useFirestore, useUser, useDoc } from "@/firebase";
import { collection, addDoc, doc } from "firebase/firestore";
import { 
  Camera, 
  Plus, 
  Sparkles, 
  Loader2, 
  ImagePlus,
  Trash2,
  Coins,
  BrainCircuit,
  Tag
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateOptimizedProductDescription } from "@/ai/flows/generate-optimized-product-description";
import { estimatePrice } from "@/ai/flows/estimate-price";
import { visualSearch } from "@/ai/flows/visual-search";
import { AdInterstitial } from "@/components/ad-interstitial";

function PostAdForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isPosting, setIsPosting] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingPriceAI, setLoadingPriceAI] = useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [showInterstitial, setShowInterstitial] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    brand: "",
    type: "",
    price: "",
    description: "",
    location: "Kampala",
    status: "active",
    condition: "Used - Good",
    sellerPhone: ""
  });

  const [images, setImages] = useState<string[]>([]);

  const userId = user?.uid;

  const userRef = useMemo(() => (db && userId ? doc(db, "users", userId) : null), [db, userId]);
  const { data: userProfile } = useDoc(userRef);

  useEffect(() => {
    // Handle category auto-fill from home screen shortcuts
    const cat = searchParams.get('category');
    if (cat) {
      setFormData(prev => ({ ...prev, category: cat.charAt(0).toUpperCase() + cat.slice(1) }));
    }
  }, [searchParams]);

  useEffect(() => {
    if (userProfile && !formData.sellerPhone) {
      setFormData(prev => ({ ...prev, sellerPhone: userProfile.phoneNumber || "" }));
    }
  }, [userProfile, formData.sellerPhone]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const handlePriceEstimation = async () => {
    if (!formData.title) {
      toast({ title: "Enter Title First", variant: "destructive" });
      return;
    }
    setLoadingPriceAI(true);
    try {
      const result = await estimatePrice({
        productType: formData.title,
        brand: formData.brand || "General",
        condition: formData.condition,
        description: formData.description || "Listing"
      });
      setFormData(prev => ({ ...prev, price: result.suggestedPrice.toString() }));
      toast({ title: "AI Price Estimated" });
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setLoadingPriceAI(false);
    }
  };

  const handleAIImprove = async () => {
    if (!formData.title) {
      toast({ title: "Enter Title First", variant: "destructive" });
      return;
    }

    setLoadingAI(true);
    try {
      const result = await generateOptimizedProductDescription({
        brand: formData.brand || "Standard",
        productType: formData.title,
      });

      setFormData({
        ...formData,
        title: result.optimizedTitle,
        description: result.optimizedDescription
      });
      toast({ title: "Listing AI Optimized!" });
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setLoadingAI(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUri = reader.result as string;
          setImages(prev => [...prev, dataUri]);

          // Trigger AI Analysis for the first image uploaded to auto-fill title
          if (index === 0 && images.length === 0) {
            analyzeUploadedImage(dataUri);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const analyzeUploadedImage = async (dataUri: string) => {
    setIsAnalyzingImage(true);
    toast({ title: "AI Vision Active", description: "Identifying product from photo..." });
    
    try {
      const result = await visualSearch({ photoDataUri: dataUri });
      if (result) {
        setFormData(prev => ({
          ...prev,
          title: result.keywords
        }));
        toast({ title: "Title Auto-Filled!", description: `Identified as: ${result.keywords}` });
      }
    } catch (err) {
      console.error("AI Auto-fill failed:", err);
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;
    
    if (!formData.title || !formData.price || !formData.category) {
      toast({ title: "Required Fields Missing", variant: "destructive" });
      return;
    }

    setIsPosting(true);
    try {
      await addDoc(collection(db, "products"), {
        ...formData,
        price: parseFloat(formData.price),
        sellerId: user.uid,
        sellerName: user.displayName || "Seller",
        imageUrl: images[0] || "https://picsum.photos/seed/p1/600/400",
        createdAt: new Date().toISOString(),
        isPremium: false,
      });

      setShowInterstitial(true);
    } catch (error) {
      toast({ title: "Posting Error", variant: "destructive" });
    } finally {
      setIsPosting(false);
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen font-headline">
      <Navbar />
      {showInterstitial && <AdInterstitial onClose={() => router.push('/')} />}
      
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Create Listing</h1>
          <p className="text-[#B0B0B8] mt-1 text-sm font-medium uppercase tracking-widest opacity-60">High-speed marketplace entry</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6 pb-24">
          <Card className="p-6 bg-[#1A1A22] border-[#2A2A35] rounded-[24px] shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xs font-black flex items-center gap-2 text-[#B0B0B8] uppercase tracking-[3px]">
                <Camera className="w-4 h-4 text-primary" /> Photos
              </h2>
              {isAnalyzingImage && (
                <div className="flex items-center gap-2 px-4 py-1.5 bg-primary/10 rounded-full border border-primary/20">
                  <Loader2 className="w-3 h-3 text-primary animate-spin" />
                  <span className="text-[9px] font-black text-primary uppercase tracking-widest">AI Analyzing...</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {images.map((src, i) => (
                <div key={i} className="relative aspect-square rounded-[12px] overflow-hidden border border-[#2A2A35] group">
                  <img src={src} className="w-full h-full object-cover" alt="Upload" />
                  <button type="button" onClick={() => setImages(images.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-[12px] border-2 border-dashed border-[#2A2A35] flex flex-col items-center justify-center gap-1 hover:bg-white/5 transition-all text-[#B0B0B8] hover:border-primary/50 group">
                <Plus className="w-6 h-6 group-hover:text-primary" />
                <span className="text-[9px] font-bold group-hover:text-primary">UPLOAD</span>
              </button>
            </div>
            <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleImageUpload} />
          </Card>

          <Card className="p-8 space-y-6 bg-[#1A1A22] border-[#2A2A35] rounded-[24px] shadow-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-white text-[10px] font-black uppercase tracking-widest opacity-70">Category</Label>
                <div className="relative">
                  <Input 
                    className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl pl-10" 
                    value={formData.category} 
                    onChange={(e) => setFormData({...formData, category: e.target.value})} 
                    placeholder="e.g. Electronics, Vehicles"
                  />
                  <Tag className="absolute left-3.5 top-4 w-4 h-4 text-[#444]" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-white text-[10px] font-black uppercase tracking-widest opacity-70">Price (USH)</Label>
                  <button type="button" onClick={handlePriceEstimation} disabled={loadingPriceAI} className="text-primary text-[9px] font-black uppercase flex items-center gap-1 hover:underline">
                    {loadingPriceAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Coins className="w-3 h-3" />} AI ESTIMATE
                  </button>
                </div>
                <Input type="number" className="bg-[#0A0A0F] border-[#2A2A35] text-primary font-black h-12 rounded-xl text-lg" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-white text-[10px] font-black uppercase tracking-widest opacity-70">Ad Title</Label>
              <div className="relative">
                <Input 
                  className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl" 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})} 
                  placeholder={isAnalyzingImage ? "AI detecting product..." : "e.g. Samsung S23 Ultra"}
                />
                {isAnalyzingImage && <BrainCircuit className="absolute right-4 top-3.5 w-5 h-5 text-primary animate-pulse" />}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center mb-1">
                <Label className="text-white text-[10px] font-black uppercase tracking-widest opacity-70">Description</Label>
                <Button type="button" variant="outline" size="sm" className="h-8 text-[9px] bg-primary/10 text-primary border-primary/20 font-black tracking-widest rounded-full px-4" onClick={handleAIImprove} disabled={loadingAI}>
                  {loadingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} AI OPTIMIZE
                </Button>
              </div>
              <Textarea className="min-h-[160px] bg-[#0A0A0F] border-[#2A2A35] text-white rounded-2xl p-4" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
            </div>
          </Card>

          <Button type="submit" size="lg" className="neon-gradient text-white h-20 text-xl font-black rounded-2xl neon-glow uppercase tracking-[2px]" disabled={isPosting}>
            {isPosting ? <Loader2 className="w-8 h-8 animate-spin" /> : "PUBLISH NOW"}
          </Button>
        </form>
      </main>
    </div>
  );
}

export default function PostAdPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
      <PostAdForm />
    </Suspense>
  );
}
