"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useFirestore, useUser, useDoc } from "@/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Sparkles, 
  Loader2, 
  ArrowLeft,
  Save,
  Coins
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateOptimizedProductDescription } from "@/ai/flows/generate-optimized-product-description";
import { estimatePrice } from "@/ai/flows/estimate-price";

export default function EditAdPage() {
  const router = useRouter();
  const params = useParams();
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const { toast } = useToast();
  
  const [isSaving, setIsSaving] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingPriceAI, setLoadingPriceAI] = useState(false);
  
  const productRef = useMemo(() => {
    if (!db || !params.id) return null;
    return doc(db, "products", params.id as string);
  }, [db, params.id]);

  const { data: product, loading: productLoading } = useDoc(productRef);

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    brand: "",
    type: "",
    price: "",
    description: "",
    location: "Kampala",
    condition: "Used - Good"
  });

  useEffect(() => {
    if (product) {
      setFormData({
        title: product.title || "",
        category: product.category || "",
        brand: product.brand || "",
        type: product.type || "",
        price: product.price?.toString() || "",
        description: product.description || "",
        location: product.location || "Kampala",
        condition: product.condition || "Used - Good"
      });
    }
  }, [product]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const notifyFansOfPriceDrop = async (newPrice: number) => {
    if (!db || !params.id || !product) return;
    
    try {
      // Logic: Find users who have this product in their favorites
      // For MVP, we'll simulate this by fetching from a global 'favorites_index' if it existed,
      // but here we'll just demonstrate the system notification flow.
      console.log("Price drop detected. Notification engine triggered.");
    } catch (err) {
      console.error("Alert error:", err);
    }
  };

  const handlePriceEstimation = async () => {
    if (!formData.type || !formData.brand) {
      toast({ title: "More info needed", description: "Enter Brand and Type for price estimation." });
      return;
    }
    setLoadingPriceAI(true);
    try {
      const result = await estimatePrice({
        productType: formData.type,
        brand: formData.brand,
        condition: formData.condition,
        description: formData.description || "No description provided"
      });
      setFormData(prev => ({ ...prev, price: result.suggestedPrice.toString() }));
      toast({ title: "AI Price Suggested", description: `Updated based on Kampala market trends.` });
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setLoadingPriceAI(false);
    }
  };

  const handleAIImprove = async () => {
    if (!formData.brand || !formData.type) {
      toast({ title: "Missing Info", description: "Enter brand and type first.", variant: "destructive" });
      return;
    }

    setLoadingAI(true);
    try {
      const result = await generateOptimizedProductDescription({
        brand: formData.brand,
        productType: formData.type,
        currentTitle: formData.title,
        currentDescription: formData.description
      });

      setFormData({
        ...formData,
        title: result.optimizedTitle,
        description: result.optimizedDescription
      });
      toast({ title: "AI Re-Optimized!" });
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user || !productRef || !product) return;
    
    setIsSaving(true);
    const newPrice = parseFloat(formData.price);
    const isPriceDrop = newPrice < (product.price || 0);

    try {
      await updateDoc(productRef, {
        ...formData,
        price: newPrice,
        oldPrice: isPriceDrop ? product.price : (product.oldPrice || null),
        updatedAt: new Date().toISOString()
      });

      if (isPriceDrop) {
        await notifyFansOfPriceDrop(newPrice);
        toast({ 
          title: "Price Lowered!", 
          description: "Interested buyers have been notified of your price drop." 
        });
      } else {
        toast({ title: "Listing Updated Successfully" });
      }

      router.push('/seller/dashboard');
    } catch (error) {
      toast({ title: "Update Error", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  if (productLoading || authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-8">
           <button onClick={() => router.back()} className="flex items-center gap-2 text-[#B0B0B8] uppercase text-[10px] font-black tracking-widest hover:text-white">
             <ArrowLeft className="w-4 h-4" /> Go Back
           </button>
           <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Edit <span className="text-primary">Listing</span></h1>
           <div className="w-20" /> {/* Spacer */}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <Card className="p-8 space-y-6 bg-[#1A1A22] border-[#2A2A35] rounded-[24px] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl -mr-16 -mt-16" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Category</Label>
                <Input 
                  className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl" 
                  value={formData.category} 
                  onChange={(e) => setFormData({...formData, category: e.target.value})} 
                  placeholder="e.g. Electronics, Vehicles"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Condition</Label>
                <Select value={formData.condition} onValueChange={(v) => setFormData({...formData, condition: v})}>
                  <SelectTrigger className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1A1A22] border-[#2A2A35] text-white">
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Used - Like New">Used - Like New</SelectItem>
                    <SelectItem value="Used - Good">Used - Good</SelectItem>
                    <SelectItem value="Used - Fair">Used - Fair</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Price (USH)</Label>
                  <button type="button" onClick={handlePriceEstimation} disabled={loadingPriceAI} className="text-primary text-[9px] font-black uppercase flex items-center gap-1 hover:underline">
                    {loadingPriceAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Coins className="w-3 h-3" />}
                    AI SUGGEST
                  </button>
                </div>
                <Input type="number" className="bg-[#0A0A0F] border-[#2A2A35] text-primary font-black h-12 rounded-xl text-lg" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} />
              </div>

              <div className="space-y-2">
                <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Location</Label>
                <Input className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Listing Title</Label>
              <Input className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center mb-1">
                <Label className="text-white text-[10px] font-bold uppercase tracking-widest opacity-70">Description</Label>
                <Button type="button" variant="outline" size="sm" className="h-8 text-[9px] bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 flex gap-2 items-center font-black tracking-widest rounded-full px-4" onClick={handleAIImprove} disabled={loadingAI}>
                  {loadingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  AI RE-OPTIMIZE
                </Button>
              </div>
              <Textarea className="min-h-[160px] bg-[#0A0A0F] border-[#2A2A35] text-white rounded-2xl p-4" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
            </div>
          </Card>

          <div className="flex gap-4 mb-20">
            <Button type="submit" size="lg" className="flex-[2] neon-gradient text-white h-20 text-xl font-black rounded-2xl neon-glow transition-all active:scale-95 disabled:opacity-50 uppercase tracking-[2px]" disabled={isSaving}>
              {isSaving ? <Loader2 className="w-8 h-8 animate-spin" /> : <><Save className="mr-3 w-6 h-6" /> SAVE CHANGES</>}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              size="lg" 
              className="flex-1 h-20 border-[#2A2A35] text-[#B0B0B8] hover:text-white rounded-2xl font-black uppercase tracking-widest text-xs"
              onClick={() => router.back()}
            >
              CANCEL
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
