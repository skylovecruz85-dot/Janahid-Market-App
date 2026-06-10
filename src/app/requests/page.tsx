
"use client";

import { useState, useMemo } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Search, Plus, Filter, MessageCircle, 
  MapPin, Clock, Banknote, Tag, Loader2,
  ChevronRight, ArrowLeft, HeartPulse, ShoppingBag,
  Info, Sparkles, BrainCircuit
} from "lucide-react";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, orderBy, limit, addDoc } from "firebase/firestore";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

export default function BuyerRequestsPage() {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isPosting, setIsPosting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemWanted: "",
    budget: "",
    category: "electronics",
    details: "",
    location: "Kampala"
  });

  const requestsQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, "buyer_requests"), orderBy("createdAt", "desc"), limit(50));
  }, [db]);

  const { data: requests, loading } = useCollection(requestsQuery);

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) {
      toast({ title: "Login Required", description: "You must be signed in to post a request.", variant: "destructive" });
      return;
    }

    setIsPosting(true);
    try {
      await addDoc(collection(db, "buyer_requests"), {
        ...formData,
        budget: parseFloat(formData.budget),
        buyerId: user.uid,
        buyerName: user.displayName || "Janahid Buyer",
        status: "open",
        createdAt: new Date().toISOString()
      });

      toast({ title: "Request Posted! 🚀", description: "Sellers will see your request in the hub." });
      setIsModalOpen(false);
      setFormData({ itemWanted: "", budget: "", category: "electronics", details: "", location: "Kampala" });
    } catch (err) {
      toast({ title: "Error Posting", variant: "destructive" });
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter">Buyer <span className="text-secondary">Requests</span></h1>
            <p className="text-[#B0B0B8] text-xs font-bold uppercase tracking-widest mt-1 opacity-60">Sellers are browsing these looking for leads</p>
          </div>
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button className="neon-gradient text-white font-black px-8 h-14 rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 transition-all">
                <Plus className="w-5 h-5 mr-2" /> POST WHAT YOU NEED
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px]">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
                   <Sparkles className="text-secondary" /> New Request
                </DialogTitle>
                <DialogDescription className="text-[#B0B0B8] text-xs font-bold uppercase tracking-widest">Tell sellers exactly what you are looking for.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePostRequest} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-[#B0B0B8]">I am looking for...</Label>
                  <Input 
                    placeholder="e.g. iPhone 15 Pro Max 256GB" 
                    value={formData.itemWanted}
                    onChange={(e) => setFormData({...formData, itemWanted: e.target.value})}
                    className="bg-[#0A0A0F] border-[#2A2A35] h-12 rounded-xl"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-secondary">My Budget (USH)</Label>
                    <Input 
                      type="number" 
                      placeholder="e.g. 4,000,000" 
                      value={formData.budget}
                      onChange={(e) => setFormData({...formData, budget: e.target.value})}
                      className="bg-[#0A0A0F] border-secondary/20 h-12 rounded-xl text-secondary font-black"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-[#B0B0B8]">Category</Label>
                    <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                      <SelectTrigger className="bg-[#0A0A0F] border-[#2A2A35] h-12 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1A1A22] border-[#2A2A35] text-white">
                        <SelectItem value="electronics">Electronics</SelectItem>
                        <SelectItem value="vehicles">Vehicles</SelectItem>
                        <SelectItem value="property">Property</SelectItem>
                        <SelectItem value="home">Home</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-[#B0B0B8]">Extra Details</Label>
                  <Textarea 
                    placeholder="Condition, color, specific brand, etc." 
                    value={formData.details}
                    onChange={(e) => setFormData({...formData, details: e.target.value})}
                    className="bg-[#0A0A0F] border-[#2A2A35] rounded-xl"
                  />
                </div>
                <Button type="submit" className="w-full h-14 neon-gradient font-black text-lg rounded-xl" disabled={isPosting}>
                  {isPosting ? <Loader2 className="animate-spin" /> : "PUBLISH REQUEST"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-full flex flex-col items-center justify-center py-20 opacity-50">
               <Loader2 className="w-10 h-10 animate-spin text-secondary mb-4" />
               <p className="text-[10px] font-black uppercase tracking-widest">Scanning Network...</p>
            </div>
          ) : requests && requests.length > 0 ? (
            requests.map((req: any) => (
              <Card key={req.id} className="p-6 bg-[#1A1A22] border-[#2A2A35] rounded-3xl relative overflow-hidden group hover:border-secondary/40 transition-all">
                <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/5 blur-2xl -mr-12 -mt-12" />
                <div className="flex justify-between items-start mb-6">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                         <ShoppingBag className="w-5 h-5 text-secondary" />
                      </div>
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-[#B0B0B8]">Looking For</div>
                        <h3 className="font-black text-lg text-white group-hover:text-secondary transition-colors">{req.itemWanted}</h3>
                      </div>
                   </div>
                   <Badge className="bg-secondary/10 text-secondary border-none font-black text-[9px] uppercase tracking-widest h-5 px-3">ACTIVE</Badge>
                </div>

                <div className="flex flex-wrap gap-4 mb-6">
                   <div className="flex items-center gap-2 bg-[#0A0A0F] px-4 py-2 rounded-full border border-white/5">
                      <Banknote className="w-4 h-4 text-secondary" />
                      <span className="text-xs font-black text-secondary">USH {req.budget?.toLocaleString()}</span>
                   </div>
                   <div className="flex items-center gap-2 bg-[#0A0A0F] px-4 py-2 rounded-full border border-white/5">
                      <MapPin className="w-4 h-4 text-[#444]" />
                      <span className="text-[10px] font-bold text-[#B0B0B8] uppercase">{req.location || 'Kampala'}</span>
                   </div>
                   <div className="flex items-center gap-2 bg-[#0A0A0F] px-4 py-2 rounded-full border border-white/5">
                      <Clock className="w-4 h-4 text-[#444]" />
                      <span className="text-[10px] font-bold text-[#B0B0B8] uppercase">{new Date(req.createdAt).toLocaleDateString()}</span>
                   </div>
                </div>

                {req.details && (
                  <p className="text-xs text-[#B0B0B8] leading-relaxed italic mb-8 border-l-2 border-secondary/20 pl-4">
                    "{req.details}"
                  </p>
                )}

                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                   <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#0A0A0F] flex items-center justify-center text-xs font-black text-secondary border border-white/5">
                        {req.buyerName?.charAt(0)}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#444]">{req.buyerName}</span>
                   </div>
                   <Button 
                    onClick={() => router.push(`/chat?with=${req.buyerId}`)}
                    className="h-10 px-6 rounded-xl bg-white/5 hover:bg-secondary hover:text-black text-white font-black text-[10px] uppercase tracking-widest border border-white/10 transition-all"
                   >
                     OFFER ITEM <MessageCircle className="w-3.5 h-3.5 ml-2" />
                   </Button>
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-32 text-center bg-[#1A1A22] border border-dashed border-[#2A2A35] rounded-[40px]">
               <BrainCircuit className="w-16 h-16 text-[#2A2A35] mx-auto mb-6" />
               <h3 className="text-2xl font-black text-white uppercase tracking-tighter">No Active Requests</h3>
               <p className="text-[#B0B0B8] mt-2 max-w-xs mx-auto text-sm">Be the first to tell sellers what you need. It's free!</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
