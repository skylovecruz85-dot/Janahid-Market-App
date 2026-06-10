"use client";

import { useState, useMemo } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Zap, CheckCircle2, ShieldCheck, 
  Rocket, Loader2,
  Smartphone, CreditCard, Wallet,
  PhoneForwarded, CheckCircle, Fingerprint,
  Shield, Lock, AlertCircle
} from "lucide-react";
import { useFirestore, useUser, useDoc } from "@/firebase";
import { doc, setDoc, addDoc, collection, increment } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { PaymentProvider } from "@/services/payment-service";
import { executePaymentAction } from "@/app/actions/payment-actions";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function PremiumPage() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'selection' | 'waiting' | 'success'>('selection');
  const [paymentMethod, setPaymentMethod] = useState<PaymentProvider>('MTN');
  const [currency, setCurrency] = useState<'UGX' | 'USD'>('UGX');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [enteredAmount, setEnteredAmount] = useState('');
  
  // PIN Simulation State
  const [isPinDialogOpen, setIsPinDialogOpen] = useState(false);
  const [pin, setPin] = useState("");
  
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const userRef = useMemo(() => (db && user?.uid ? doc(db, "users", user.uid) : null), [db, user?.uid]);
  const { data: userProfile } = useDoc(userRef);

  const PRICE_UGX = 26000;
  const PRICE_USD = 7;

  const handleStartUpgrade = () => {
    const targetPrice = currency === 'UGX' ? PRICE_UGX : PRICE_USD;
    
    // 1. Zero Balance / Insufficient Funds Check for Wallet
    if (paymentMethod === 'WALLET') {
      const currentBalance = userProfile?.balance || 0;
      if (currentBalance === 0) {
        toast({ title: "Zero Balance", description: "Your shop wallet is empty. Please use MoMo or Card.", variant: "destructive" });
        return;
      }
      if (currentBalance < targetPrice) {
        toast({ title: "Insufficient Funds", description: `You need USH ${targetPrice.toLocaleString()} but only have USH ${currentBalance.toLocaleString()}.`, variant: "destructive" });
        return;
      }
    }

    // 2. Mandatory Amount Verification (Must enter 26,000)
    if (parseFloat(enteredAmount) !== targetPrice) {
      toast({ title: "Incorrect Amount", description: `Please enter exactly ${targetPrice.toLocaleString()} to authorize upgrade.`, variant: "destructive" });
      return;
    }

    // 3. Trigger Flow
    if (paymentMethod === 'MTN' || paymentMethod === 'AIRTEL' || paymentMethod === 'WALLET') {
      if (paymentMethod !== 'WALLET' && !phoneNumber) {
        toast({ title: "Phone Required", description: "Enter your mobile money number.", variant: "destructive" });
        return;
      }
      setIsPinDialogOpen(true);
    } else {
      processUpgradeFinal();
    }
  };

  const processUpgradeFinal = async () => {
    if (!db || !user?.uid) return;
    
    setIsProcessing(true);
    setIsPinDialogOpen(false);
    if (paymentMethod !== 'PAYPAL' && paymentMethod !== 'WALLET') setPaymentStep('waiting');

    try {
      const result = await executePaymentAction(paymentMethod, {
        amount: currency === 'UGX' ? PRICE_UGX : PRICE_USD,
        currency: currency,
        orderId: `UPGRADE-${user.uid}-${Date.now()}`,
        phoneNumber: phoneNumber || '0700000000', 
      });

      if (result.success) {
        if (paymentMethod === 'WALLET') {
          await setDoc(doc(db, "users", user.uid), { balance: increment(-PRICE_UGX) }, { merge: true });
        }

        await addDoc(collection(db, "users", user.uid, "orders"), {
          orderId: result.transactionId || `UPG-${Date.now()}`,
          title: "PRO Seller Upgrade",
          totalAmount: currency === 'UGX' ? PRICE_UGX : PRICE_USD,
          status: 'Completed',
          paymentMethod,
          createdAt: new Date().toISOString()
        });

        await setDoc(doc(db, "users", user.uid), {
          isPremium: true,
          premiumSince: new Date().toISOString(),
          premiumExpiry: new Date(Date.now() + 58 * 24 * 60 * 60 * 1000).toISOString()
        }, { merge: true });

        setPaymentStep('success');
      } else {
        setPaymentStep('selection');
        toast({ title: "Payment Failed", description: result.message, variant: "destructive" });
      }
    } catch (err) {
      setPaymentStep('selection');
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  if (paymentStep === 'waiting') {
    return (
      <div className="bg-[#0A0A0F] min-h-screen text-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-10 bg-[#1A1A22] border-[#2A2A35] rounded-[40px] text-center shadow-2xl relative overflow-hidden">
          <PhoneForwarded className="w-16 h-16 text-primary animate-bounce mx-auto mb-6" />
          <h2 className="text-2xl font-black uppercase tracking-tighter mb-4">Finalizing PRO Status</h2>
          <p className="text-[#B0B0B8] text-xs font-bold uppercase mb-8">Authorizing with <span className="text-primary">{paymentMethod} HUB</span>...</p>
          <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />
        </Card>
      </div>
    );
  }

  if (paymentStep === 'success') {
    return (
      <div className="bg-[#0A0A0F] min-h-screen text-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-12 bg-[#1A1A22] border-[#2A2A35] rounded-[40px] text-center shadow-2xl overflow-hidden">
          <CheckCircle className="w-16 h-16 text-secondary mx-auto mb-8" />
          <h2 className="text-3xl font-black uppercase tracking-tighter mb-4">PRO Activated</h2>
          <p className="text-[#B0B0B8] text-sm mb-10">Welcome to Janahid PRO. Your 15-ad limit is now removed.</p>
          <Button onClick={() => router.push('/seller/dashboard')} className="w-full h-16 neon-gradient font-black text-lg rounded-2xl neon-glow">ENTER DASHBOARD</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      <main className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="text-center mb-16">
          <Badge className="neon-gradient text-[10px] font-black tracking-[4px] px-6 h-7 uppercase mb-6 shadow-xl">JANAHID REVENUE HUB</Badge>
          <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter mb-4">Activate <span className="rainbow-text">Pro</span> Mode</h1>
          <p className="text-[#B0B0B8] text-lg font-medium max-w-2xl mx-auto">Upgrade for one month and 28 days. Centralized secure processing via Janahid HQ.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <h2 className="text-2xl font-black uppercase tracking-tight">PRO Benefits</h2>
            <div className="space-y-4">
              {["Unlimited Ad Listings", "Verified PRO Badge", "Top Priority Ranking", "Unlimited AI Video Promos"].map((f, i) => (
                <div key={i} className="flex items-center gap-4 group">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span className="text-sm font-bold text-[#B0B0B8] group-hover:text-white transition-colors">{f}</span>
                </div>
              ))}
            </div>
            <Card className="p-6 bg-secondary/5 border border-secondary/20 rounded-2xl">
               <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase text-[#B0B0B8]">Shop Balance</span>
                  <span className="text-lg font-black text-white">USH {(userProfile?.balance || 0).toLocaleString()}</span>
               </div>
            </Card>
          </div>

          <Card className="p-10 bg-[#1A1A22] border-primary/30 rounded-[40px] shadow-2xl">
            <div className="text-center mb-8">
              <div className="text-5xl font-black mb-1">{currency === 'UGX' ? `USH ${PRICE_UGX.toLocaleString()}` : `$${PRICE_USD}`}</div>
              <div className="text-[10px] font-black uppercase tracking-[2px] text-primary">1 Month & 28 Days</div>
            </div>

            <div className="space-y-6 mb-10">
              <div className="grid grid-cols-1 gap-3">
                {['MTN', 'AIRTEL', 'WALLET', 'PAYPAL'].map((method) => (
                  <button key={method} onClick={() => setPaymentMethod(method as PaymentProvider)} className={cn("p-5 rounded-2xl border flex items-center justify-between transition-all", paymentMethod === method ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]')}>
                    <span className="text-[10px] font-black uppercase">{method === 'PAYPAL' ? 'Card' : method} Gateway</span>
                    {paymentMethod === method && <CheckCircle2 className="w-4 h-4 text-primary" />}
                  </button>
                ))}
              </div>

              <div className="space-y-4 bg-[#0A0A0F]/50 p-6 rounded-3xl border border-[#2A2A35]">
                 <div className="space-y-2">
                   <Label className="text-[10px] text-[#B0B0B8] uppercase font-bold">Enter Amount ({currency})</Label>
                   <Input type="number" placeholder={PRICE_UGX.toString()} className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl text-lg font-black" value={enteredAmount} onChange={(e) => setEnteredAmount(e.target.value)} />
                   <p className="text-[8px] text-primary font-bold uppercase italic">Security: Enter exactly {currency === 'UGX' ? '26000' : '7'}.</p>
                 </div>

                 {paymentMethod !== 'PAYPAL' && paymentMethod !== 'WALLET' && (
                   <div className="space-y-2 pt-2">
                     <Label className="text-[10px] text-[#B0B0B8] uppercase font-bold">Phone Number</Label>
                     <Input placeholder="07XX XXXXXX" className="bg-[#0A0A0F] border-[#2A2A35] text-white h-12 rounded-xl" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                   </div>
                 )}
              </div>
            </div>

            <Button className="w-full h-20 neon-gradient text-white font-black text-xl rounded-2xl neon-glow shadow-2xl" disabled={isProcessing} onClick={handleStartUpgrade}>
              {isProcessing ? <Loader2 className="animate-spin" /> : "UPGRADE NOW"}
            </Button>
          </Card>
        </div>
      </main>

      <Dialog open={isPinDialogOpen} onOpenChange={setIsPinDialogOpen}>
        <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px] max-w-sm">
          <DialogHeader><DialogTitle className="text-2xl font-black uppercase text-center">Auth Required</DialogTitle></DialogHeader>
          <div className="py-8 flex flex-col items-center">
            <Fingerprint className="w-16 h-16 text-primary mb-8 animate-pulse" />
            <Input type="password" maxLength={5} placeholder="••••" className="h-16 bg-[#0A0A0F] border-[#2A2A35] text-center text-4xl font-black tracking-[10px] rounded-2xl" value={pin} onChange={(e) => setPin(e.target.value)} />
            <p className="mt-4 text-[9px] font-black uppercase text-secondary tracking-widest"><Shield className="inline w-3 h-3 mr-1" /> Encrypted Hub Connection</p>
          </div>
          <Button onClick={processUpgradeFinal} disabled={pin.length < 4} className="w-full h-16 neon-gradient font-black text-lg rounded-2xl">CONFIRM PAYMENT</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}