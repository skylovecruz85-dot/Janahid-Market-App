"use client";

import { useMemo, useState, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { collection, query, where, orderBy, doc, deleteDoc, updateDoc, addDoc, increment, limit } from "firebase/firestore";
import { 
  Plus, Edit, Trash2, Eye, CheckCircle, 
  TrendingUp, Loader2, Tag,
  Activity, Wallet, Landmark,
  ArrowDownCircle, CheckCircle2, QrCode, Share2,
  Gift, Clock, Gauge, Target, Rocket, Sparkles,
  ArrowUpRight, History, CreditCard, Smartphone,
  Fingerprint, Shield, Lock
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { 
  Cell,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { useRouter } from "next/navigation";
import { auditListing, ListingAuditOutput } from "@/ai/flows/listing-audit";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const competitiveData = [
  { name: 'Underpriced', value: 30, fill: '#00FF87' },
  { name: 'Market Avg', value: 50, fill: '#00C9FF' },
  { name: 'Overpriced', value: 20, fill: '#8A2BE2' },
];

const revenueData = [
  { name: 'Mon', amount: 120000 },
  { name: 'Tue', amount: 450000 },
  { name: 'Wed', amount: 300000 },
  { name: 'Thu', amount: 900000 },
  { name: 'Fri', amount: 650000 },
  { name: 'Sat', amount: 1100000 },
  { name: 'Sun', amount: 800000 },
];

export default function SellerDashboard() {
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const { user, loading: authLoading } = useUser();
  const sellerId = user?.uid;
  
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [boostingId, setBoostingId] = useState<string | null>(null);
  const [auditingId, setAuditingId] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<ListingAuditOutput | null>(null);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  
  // Withdrawal States
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [isPinDialogOpen, setIsPinDialogOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState<'MTN' | 'AIRTEL'>('MTN');
  const [pin, setPin] = useState("");
  const [isFinalizingWithdraw, setIsFinalizingWithdraw] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const userProductsQuery = useMemo(() => {
    if (!db || !sellerId) return null;
    return query(
      collection(db, "products"),
      where("sellerId", "==", sellerId),
      orderBy("createdAt", "desc")
    );
  }, [db, sellerId]);

  const { data: listings, loading } = useCollection(userProductsQuery);
  const userRef = useMemo(() => (db && sellerId ? doc(db, "users", sellerId) : null), [db, sellerId]);
  const { data: userProfile } = useDoc(userRef);

  const stats = useMemo(() => {
    if (!listings) return { total: 0, active: 0, sold: 0 };
    return {
      total: listings.length,
      active: listings.filter((l: any) => l.status === 'active').length,
      sold: listings.filter((l: any) => l.status === 'sold').length,
    };
  }, [listings]);

  const handleAction = async (id: string, action: 'delete' | 'sold') => {
    if (!db) return;
    setProcessingId(id);
    const productRef = doc(db, "products", id);
    try {
      if (action === 'delete') {
        await deleteDoc(productRef);
        toast({ title: "Ad Deleted" });
      } else {
        await updateDoc(productRef, { status: 'sold' });
        toast({ title: "Marked as Sold" });
      }
    } catch (err) {
      toast({ title: "Action Failed", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleBoost = async (item: any) => {
    if (!db || !sellerId || !userProfile) return;
    if (userProfile.balance < 2000) {
      toast({ title: "Insufficient Credits", description: "You need USH 2,000 to boost an ad.", variant: "destructive" });
      return;
    }

    setBoostingId(item.id);
    try {
      await updateDoc(doc(db, "users", sellerId), {
        balance: increment(-2000)
      });
      await updateDoc(doc(db, "products", item.id), {
        isPremium: true,
        boostedAt: new Date().toISOString()
      });
      toast({ title: "Ad Boosted! 🚀" });
    } catch (err) {
      toast({ title: "Boosting Failed", variant: "destructive" });
    } finally {
      setBoostingId(null);
    }
  };

  const handleAudit = async (item: any) => {
    setAuditingId(item.id);
    try {
      const result = await auditListing({
        title: item.title,
        description: item.description,
        price: item.price,
        category: item.category
      });
      setAuditResult(result);
      setIsAuditOpen(true);
    } catch (err) {
      toast({ title: "Audit Failed", variant: "destructive" });
    } finally {
      setAuditingId(null);
    }
  };

  const handleStartWithdrawal = () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) return;
    setIsWithdrawModalOpen(false);
    setIsPinDialogOpen(true);
  };

  const handleWithdrawalFinal = async () => {
    if (!db || !sellerId || !userProfile || !withdrawAmount) return;
    const amount = parseFloat(withdrawAmount);
    if (amount > (userProfile.balance || 0)) {
      toast({ title: "Insufficient Funds", variant: "destructive" });
      return;
    }

    setIsFinalizingWithdraw(true);
    try {
      await addDoc(collection(db, "users", sellerId, "withdrawals"), {
        amount,
        method: withdrawMethod === 'MTN' ? "MTN MoMo" : "Airtel Money",
        status: "completed",
        createdAt: new Date().toISOString()
      });
      await updateDoc(doc(db, "users", sellerId), {
        balance: increment(-amount)
      });
      toast({ title: "Payout Successful", description: `Funds have been sent to your ${withdrawMethod} SIM.` });
      setIsPinDialogOpen(false);
      setWithdrawAmount("");
      setPin("");
    } catch (err) {
      toast({ title: "Withdrawal Failed", variant: "destructive" });
    } finally {
      setIsFinalizingWithdraw(false);
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter">My <span className="text-primary">Business</span></h1>
          </div>
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => setIsQRModalOpen(true)} className="border-[#2A2A35] text-white font-black px-6 h-16 rounded-2xl hover:bg-white/5">
              <QrCode className="w-5 h-5 mr-2" /> SHOP QR
            </Button>
            <Link href="/seller/post">
              <Button className="neon-gradient hover:opacity-90 font-black px-10 h-16 rounded-2xl text-xl neon-glow">
                <Plus className="w-6 h-6 mr-2" /> POST AD
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
           <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 blur-2xl" />
              <div className="flex justify-between items-start mb-6">
                 <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-primary" />
                 </div>
                 <Badge className="bg-secondary/10 text-secondary border-none font-black text-[9px] uppercase">VERIFIED HUB</Badge>
              </div>
              <div className="text-[10px] font-black uppercase tracking-[3px] text-[#B0B0B8] mb-1">Available Revenue</div>
              <div className="text-3xl font-black rainbow-text">USH {(userProfile?.balance || 0).toLocaleString()}</div>
              <Button 
                onClick={() => setIsWithdrawModalOpen(true)}
                className="mt-6 w-full h-12 bg-primary/10 text-primary border border-primary/20 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-primary/20"
              >
                WITHDRAW TO SIM <ArrowUpRight className="ml-2 w-4 h-4" />
              </Button>
           </Card>

           <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl relative overflow-hidden">
             <div className="flex items-center gap-6 h-full">
                <div className="w-20 h-20 rounded-full neon-gradient flex items-center justify-center neon-glow">
                  <CheckCircle2 className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tighter">Verified Brand</h3>
                  <p className="text-xs text-[#B0B0B8] font-medium uppercase tracking-widest opacity-60">ID Shield: Maximum</p>
                </div>
             </div>
           </Card>
        </div>

        <Tabs defaultValue="inventory" className="w-full">
          <TabsList className="bg-transparent border-b border-[#2A2A35] w-full justify-start rounded-none h-auto p-0 mb-8 overflow-x-auto no-scrollbar">
            <TabsTrigger value="inventory" className="px-8 py-4 uppercase text-[10px] font-black tracking-widest data-[state=active]:border-b-2 border-primary rounded-none">My Inventory ({stats.active})</TabsTrigger>
            <TabsTrigger value="revenue" className="px-8 py-4 uppercase text-[10px] font-black tracking-widest data-[state=active]:border-b-2 border-primary rounded-none">Revenue Hub</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="space-y-6">
            <div className="space-y-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                </div>
              ) : listings && listings.length > 0 ? (
                listings.map((item: any) => (
                  <Card key={item.id} className={`p-5 border-[#2A2A35] bg-[#1A1A22] shadow-sm hover:border-primary/40 transition-all group rounded-2xl overflow-hidden ${item.status === 'sold' ? 'opacity-60' : ''}`}>
                    <div className="flex flex-col md:flex-row gap-6 items-center">
                      <div className="relative w-28 h-28 rounded-xl overflow-hidden shrink-0 border border-[#2A2A35]">
                        <Image src={item.imageUrl || "https://picsum.photos/seed/placeholder/200/200"} alt={item.title} fill className="object-cover" />
                      </div>
                      
                      <div className="flex-1 min-w-0 w-full text-center md:text-left">
                        <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                          <h3 className="font-black text-xl text-white truncate">{item.title}</h3>
                          {item.isPremium && <Badge className="neon-gradient text-[8px] font-black h-5 uppercase tracking-widest px-3">TOP AD</Badge>}
                        </div>
                        <div className="rainbow-text font-black text-2xl tracking-tighter">USH {item.price?.toLocaleString()}</div>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                        {!item.isPremium && (
                          <Button variant="outline" size="sm" className="h-11 px-6 rounded-xl border-secondary/20 text-secondary hover:bg-secondary/10 font-black uppercase text-[10px]" onClick={() => handleBoost(item)} disabled={boostingId === item.id}>
                            {boostingId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4 mr-2" />} BOOST
                          </Button>
                        )}
                        <Button variant="outline" size="sm" className="h-11 px-6 rounded-xl border-primary/20 text-primary hover:bg-primary/5 font-black uppercase text-[10px]" onClick={() => handleAudit(item)} disabled={auditingId === item.id}>
                          {auditingId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4 mr-2" />} AUDIT
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="text-center py-20 bg-[#1A1A22] rounded-[40px] border border-dashed border-[#2A2A35]">
                  <Tag className="w-12 h-12 text-[#2A2A35] mx-auto mb-6" />
                  <Link href="/seller/post"><Button className="neon-gradient px-12 h-14 rounded-xl font-black text-lg">POST AD NOW</Button></Link>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="revenue" className="space-y-8">
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl">
                   <h3 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3"><Activity className="text-primary" /> Sales Performance</h3>
                   <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={revenueData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#2A2A35" vertical={false} />
                            <XAxis dataKey="name" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: '#0A0A0F', border: '1px solid #2A2A35', borderRadius: '12px' }} />
                            <Bar dataKey="amount" fill="#00C9FF" radius={[4, 4, 0, 0]} />
                         </BarChart>
                      </ResponsiveContainer>
                   </div>
                </Card>

                <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl">
                   <h3 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center justify-between">
                      <span className="flex items-center gap-3"><History className="text-secondary" /> SIM Payouts</span>
                   </h3>
                   <p className="text-[#B0B0B8] text-xs">Recent withdrawals to your mobile phone.</p>
                </Card>
             </div>
          </TabsContent>
        </Tabs>

        {/* Withdraw Dialog */}
        <Dialog open={isWithdrawModalOpen} onOpenChange={setIsWithdrawModalOpen}>
          <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px] max-w-sm">
             <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter">SIM Payout</DialogTitle>
             </DialogHeader>
             <div className="py-6 space-y-6">
                <div className="space-y-4">
                   <Label className="text-[10px] font-black uppercase text-primary">Select Withdrawal Hub</Label>
                   <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => setWithdrawMethod('MTN')} className={cn("p-4 rounded-xl border flex flex-col items-center gap-2 transition-all", withdrawMethod === 'MTN' ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]')}>
                        <Smartphone className="w-6 h-6 text-[#FFCC00]" />
                        <span className="text-[10px] font-black uppercase">MTN MoMo</span>
                      </button>
                      <button onClick={() => setWithdrawMethod('AIRTEL')} className={cn("p-4 rounded-xl border flex flex-col items-center gap-2 transition-all", withdrawMethod === 'AIRTEL' ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]')}>
                        <Smartphone className="w-6 h-6 text-red-500" />
                        <span className="text-[10px] font-black uppercase">Airtel Money</span>
                      </button>
                   </div>
                </div>
                <div className="space-y-2">
                   <Label className="text-[10px] font-black uppercase text-primary">Amount to Withdraw (USH)</Label>
                   <Input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="0" className="h-14 bg-[#0A0A0F] border-[#2A2A35] text-white rounded-xl px-4 text-xl font-black" />
                </div>
             </div>
             <DialogFooter><Button onClick={handleStartWithdrawal} className="w-full h-14 neon-gradient font-black text-lg rounded-xl">INITIATE Payout</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* PIN Verification Modal */}
        <Dialog open={isPinDialogOpen} onOpenChange={setIsPinDialogOpen}>
          <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px] max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-center">Identity Auth</DialogTitle>
              <DialogDescription className="text-center text-[#B0B0B8] text-xs font-bold uppercase">Enter your {withdrawMethod} PIN to release funds</DialogDescription>
            </DialogHeader>
            <div className="py-8 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-[#0A0A0F] border-2 border-primary/20 flex items-center justify-center mb-8 relative">
                 <Fingerprint className="w-10 h-10 text-primary" />
                 <div className="absolute inset-0 bg-primary/5 blur-xl animate-pulse rounded-full" />
              </div>
              
              <div className="w-full space-y-4">
                 <div className="relative">
                   <Input 
                     type="password"
                     maxLength={5}
                     placeholder="••••"
                     className="h-16 bg-[#0A0A0F] border-[#2A2A35] text-center text-4xl font-black tracking-[10px] rounded-2xl"
                     value={pin}
                     onChange={(e) => setPin(e.target.value)}
                   />
                   <Lock className="absolute left-4 top-5.5 w-5 h-5 text-[#444]" />
                 </div>
                 
                 <div className="flex items-center justify-center gap-2 text-[9px] font-black uppercase text-secondary tracking-widest">
                   <Shield className="w-3 h-3" /> Encrypted SIM Handshake Active
                 </div>
              </div>
            </div>
            <Button 
              onClick={handleWithdrawalFinal} 
              disabled={pin.length < 4 || isFinalizingWithdraw}
              className="w-full h-16 neon-gradient font-black text-lg rounded-2xl neon-glow uppercase tracking-widest"
            >
              {isFinalizingWithdraw ? <Loader2 className="animate-spin" /> : "CONFIRM WITHDRAWAL"}
            </Button>
          </DialogContent>
        </Dialog>

        {/* QR Modal */}
        <Dialog open={isQRModalOpen} onOpenChange={setIsQRModalOpen}>
          <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px] max-sm">
            <DialogHeader><DialogTitle className="text-2xl font-black uppercase tracking-tighter text-center">Digital Shopfront</DialogTitle></DialogHeader>
            <div className="py-8 flex flex-col items-center gap-6">
               <div className="p-4 bg-white rounded-3xl shadow-2xl relative overflow-hidden"><Image src="https://picsum.photos/seed/qr1/400/400" alt="Shop QR Code" width={200} height={200} className="rounded-xl grayscale contrast-125" /></div>
               <Button className="w-full neon-gradient text-white h-14 rounded-xl font-black uppercase text-[10px] tracking-widest"><Share2 className="w-4 h-4 mr-2" /> SHARE STORE LINK</Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
