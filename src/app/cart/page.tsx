"use client";

import { useState, useMemo, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdBanner } from "@/components/ad-banner";
import { 
  Trash2, ShoppingBag, MapPin, 
  CreditCard, Smartphone, Loader2,
  CheckCircle2, ArrowRight, ShieldCheck,
  ShieldAlert, SmartphoneNfc, PhoneForwarded,
  XCircle, CheckCircle, Lock, Calendar, 
  CreditCard as CardIcon, Shield, Fingerprint,
  Zap
} from "lucide-react";
import Image from "next/image";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, doc, deleteDoc, addDoc, writeBatch } from "firebase/firestore";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { useRouter } from "next/navigation";
import { NotificationService } from "@/services/notification-service";
import { PaymentProvider } from "@/services/payment-service";
import { executePaymentAction } from "@/app/actions/payment-actions";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function CartPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const router = useRouter();
  const { user, loading: authLoading } = useUser();
  const userId = user?.uid;
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'cart' | 'waiting' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentProvider>('MTN');
  const [currency, setCurrency] = useState<'UGX' | 'USD'>('UGX');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [lastOrderId, setLastOrderId] = useState("");
  
  // PIN Simulation State
  const [isPinDialogOpen, setIsPinDialogOpen] = useState(false);
  const [pin, setPin] = useState("");

  // PayPal Card States
  const [cardData, setCardData] = useState({
    number: "",
    expiry: "",
    cvv: "",
    name: ""
  });

  const UGX_TO_USD = 1 / 3700;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const cartQuery = useMemo(() => {
    if (!db || !userId) return null;
    return collection(db, "users", userId, "cart");
  }, [db, userId]);

  const { data: cartItems, loading } = useCollection(cartQuery);

  const totalUGX = useMemo(() => {
    if (!cartItems) return 0;
    return cartItems.reduce((acc, item: any) => acc + (item.price || 0), 0);
  }, [cartItems]);

  const totalUSD = useMemo(() => {
    return Math.round(totalUGX * UGX_TO_USD * 100) / 100;
  }, [totalUGX]);

  const finalTotal = currency === 'UGX' ? totalUGX : totalUSD;

  const removeItem = (id: string) => {
    if (!db || !userId) return;
    const itemRef = doc(db, "users", userId, "cart", id);
    
    deleteDoc(itemRef).catch(async (error) => {
      const permissionError = new FirestorePermissionError({
        path: itemRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };

  const handleStartCheckout = () => {
    if ((paymentMethod === 'MTN' || paymentMethod === 'AIRTEL')) {
      if (!phoneNumber) {
        toast({ title: "Phone Required", description: "Please enter your MoMo number.", variant: "destructive" });
        return;
      }
      setIsPinDialogOpen(true);
    } else {
      processCheckoutFinal();
    }
  };

  const processCheckoutFinal = async () => {
    if (!db || !cartItems || cartItems.length === 0 || !userId) return;

    if (paymentMethod === 'PAYPAL' && (!cardData.number || !cardData.expiry || !cardData.cvv)) {
      toast({
        title: "Incomplete Card",
        description: "Please provide your card details to process payment via PayPal hub.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setIsPinDialogOpen(false);
    if (paymentMethod !== 'PAYPAL') setPaymentStep('waiting');
    
    try {
      const result = await executePaymentAction(paymentMethod, {
        amount: finalTotal,
        currency: currency,
        phoneNumber: phoneNumber,
        orderId: `ORD-${Date.now()}`,
      });

      if (result.success) {
        const orderId = `ORD-${Date.now()}`;
        setLastOrderId(orderId);
        
        const orderData = {
          orderId,
          buyerId: userId,
          buyerName: user?.displayName || "Janahid Buyer",
          items: cartItems.map(item => ({
            productId: item.productId || item.id,
            sellerId: item.sellerId,
            title: item.title,
            price: item.price,
            imageUrl: item.imageUrl,
            location: item.location
          })),
          totalAmount: totalUGX,
          totalPaid: finalTotal,
          currency,
          paymentMethod,
          status: 'Paid',
          createdAt: new Date().toISOString()
        };
        
        await addDoc(collection(db, "users", userId, "orders"), orderData);

        const uniqueSellers = Array.from(new Set(cartItems.map(i => i.sellerId)));
        for (const sId of uniqueSellers) {
          if (!sId) continue;
          const sellerItems = cartItems.filter(i => i.sellerId === sId);
          await addDoc(collection(db, "users", sId, "sales"), {
            ...orderData,
            items: sellerItems,
            totalAmount: sellerItems.reduce((acc, i) => acc + i.price, 0)
          });

          await addDoc(collection(db, "users", sId, "notifications"), {
            title: "Item Sold! 💰",
            message: `You received an order for "${sellerItems[0].title}".`,
            read: false,
            type: "alert",
            createdAt: new Date().toISOString()
          });
        }

        const batch = writeBatch(db);
        cartItems.forEach(item => {
          batch.delete(doc(db, "users", userId, "cart", item.id));
        });
        await batch.commit();

        await addDoc(collection(db, "users", userId, "notifications"), {
          title: "Order Successful!",
          message: `Your payment of ${currency} ${finalTotal.toLocaleString()} was successful.`,
          read: false,
          type: "system",
          createdAt: new Date().toISOString()
        });

        NotificationService.triggerOrderConfirmationEmail(user?.email || "", orderId, totalUGX);
        setPaymentStep('success');
      } else {
        setPaymentStep('cart');
        toast({ title: "Payment Error", description: result.message || "Something went wrong.", variant: "destructive" });
      }
    } catch (err) {
      setPaymentStep('cart');
      toast({ title: "Error", description: "An unexpected error occurred during checkout.", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  if (paymentStep === 'waiting') {
    return (
      <div className="bg-[#0A0A0F] min-h-screen text-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-10 bg-[#1A1A22] border-[#2A2A35] rounded-[40px] text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 neon-gradient animate-pulse" />
          <div className="relative mb-8">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
               <PhoneForwarded className="w-10 h-10 text-primary animate-bounce" />
            </div>
            <div className="absolute inset-0 bg-primary/20 blur-3xl animate-pulse" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tighter mb-4">Verifying Auth</h2>
          <p className="text-[#B0B0B8] text-sm leading-relaxed mb-8">
            Contacting <span className="text-white font-bold">{paymentMethod} HUB</span> to finalize your encrypted authorization.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <p className="text-[8px] font-black uppercase tracking-[3px] text-[#444]">SECURE GATEWAY ACTIVE</p>
          </div>
        </Card>
      </div>
    );
  }

  if (paymentStep === 'success') {
    return (
      <div className="bg-[#0A0A0F] min-h-screen text-white flex items-center justify-center p-4">
        <Card className="w-full max-w-lg p-10 bg-[#1A1A22] border-[#2A2A35] rounded-[40px] text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 blur-3xl -mr-16 -mt-16" />
          <div className="w-20 h-20 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-8 neon-glow">
            <CheckCircle className="w-10 h-10 text-secondary" />
          </div>
          <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">Order <span className="text-secondary">Confirmed</span></h2>
          <p className="text-[#B0B0B8] text-sm uppercase tracking-widest font-bold opacity-60">ID: {lastOrderId}</p>
          
          <div className="my-10 p-8 bg-[#0A0A0F] border border-[#2A2A35] rounded-3xl space-y-4">
             <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider">
               <span className="text-[#444]">Total Paid</span>
               <span className="text-white">{currency} {finalTotal.toLocaleString()}</span>
             </div>
             <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider">
               <span className="text-[#444]">Method</span>
               <span className="text-primary">{paymentMethod} HUB</span>
             </div>
             <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider">
               <span className="text-[#444]">Status</span>
               <Badge className="bg-secondary/10 text-secondary border-none text-[8px] font-black uppercase tracking-widest h-5 px-3">VERIFIED</Badge>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button onClick={() => router.push('/orders')} className="h-14 rounded-2xl bg-white/5 border border-white/10 text-white font-black text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all">VIEW ORDERS</Button>
            <Button onClick={() => router.push('/')} className="h-14 rounded-2xl neon-gradient text-white font-black text-[10px] uppercase tracking-widest neon-glow">CONTINUE SHOPPING</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8 flex items-center gap-3 uppercase tracking-tighter">
          <ShoppingBag className="w-8 h-8 text-primary" /> Checkout Hub
        </h1>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
        ) : cartItems && cartItems.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="space-y-4">
                {cartItems.map((item: any) => (
                  <Card key={item.id} className="p-4 border-[#2A2A35] bg-[#1A1A22] shadow-sm flex gap-4 overflow-hidden group rounded-[12px]">
                    <div className="relative w-24 h-24 rounded-[8px] overflow-hidden shrink-0 border border-[#2A2A35]">
                      <Image 
                        src={item.imageUrl || "https://picsum.photos/seed/p1/200/200"} 
                        alt={item.title} 
                        fill 
                        className="object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold text-sm text-white group-hover:text-primary transition-colors">{item.title}</h3>
                        </div>
                        <div className="text-[10px] text-[#B0B0B8] flex items-center gap-1 uppercase tracking-wider mt-1">
                          <MapPin className="w-3 h-3 text-primary" /> {item.location}
                        </div>
                      </div>
                      <div className="flex justify-between items-end mt-2">
                        <div className="rainbow-text font-bold text-lg">USH {item.price.toLocaleString()}</div>
                        <button 
                          className="text-red-400 hover:text-red-500 text-[10px] font-bold uppercase flex items-center gap-1"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="w-3 h-3" /> REMOVE
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              <AdBanner className="w-full" />
            </div>

            <div className="space-y-6">
              <Card className="p-6 border-[#2A2A35] bg-[#1A1A22] rounded-[16px] shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-sm font-bold text-[#B0B0B8] uppercase tracking-[2px]">Summary</h2>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#B0B0B8]">Items ({cartItems.length})</span>
                    <span className="font-bold text-white">
                      {currency === 'UGX' ? `USH ${totalUGX.toLocaleString()}` : `$${totalUSD.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="pt-4 border-t border-[#2A2A35] flex justify-between items-center">
                    <span className="text-lg font-bold">Total</span>
                    <span className="text-2xl font-bold rainbow-text">
                      {currency === 'UGX' ? `USH ${totalUGX.toLocaleString()}` : `$${totalUSD.toLocaleString()}`}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <Label className="text-xs font-bold text-[#B0B0B8] uppercase">Select Payment Mode</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <button 
                      onClick={() => setPaymentMethod('MTN')}
                      className={`p-3 rounded-[8px] border flex flex-col items-center gap-1 transition-all ${paymentMethod === 'MTN' ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]/50'}`}
                    >
                      <Smartphone className="w-5 h-5 text-[#FFCC00]" />
                      <span className="text-[8px] font-bold">MTN</span>
                    </button>
                    <button 
                      onClick={() => setPaymentMethod('AIRTEL')}
                      className={`p-3 rounded-[8px] border flex flex-col items-center gap-1 transition-all ${paymentMethod === 'AIRTEL' ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]/50'}`}
                    >
                      <Smartphone className="w-5 h-5 text-red-500" />
                      <span className="text-[8px] font-bold">AIRTEL</span>
                    </button>
                    <button 
                      onClick={() => setPaymentMethod('PAYPAL')}
                      className={`p-3 rounded-[8px] border flex flex-col items-center gap-1 transition-all ${paymentMethod === 'PAYPAL' ? 'border-primary bg-primary/10' : 'border-[#2A2A35] bg-[#0A0A0F]/50'}`}
                    >
                      <CreditCard className="w-5 h-5 text-blue-400" />
                      <span className="text-[8px] font-bold">CARD</span>
                    </button>
                  </div>

                  {(paymentMethod === 'MTN' || paymentMethod === 'AIRTEL') && (
                    <div className="space-y-1 animate-fade-in">
                      <Label className="text-[10px] text-[#B0B0B8] uppercase">Phone Number</Label>
                      <Input 
                        placeholder="07XX XXXXXX"
                        className="bg-[#0A0A0F] border-[#2A2A35] text-white h-10"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                      />
                    </div>
                  )}

                  {paymentMethod === 'PAYPAL' && (
                    <div className="space-y-4 animate-fade-in p-4 bg-black/20 rounded-xl border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <Lock className="w-3 h-3 text-secondary" />
                        <span className="text-[9px] font-black uppercase text-secondary tracking-widest">Centralized Secure Hub</span>
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-[9px] text-[#B0B0B8] uppercase font-bold">Card Number</Label>
                        <div className="relative">
                          <Input 
                            placeholder="XXXX XXXX XXXX XXXX"
                            className="bg-[#0A0A0F] border-[#2A2A35] text-white h-10 pl-10 text-xs"
                            value={cardData.number}
                            onChange={(e) => setCardData({...cardData, number: e.target.value})}
                          />
                          <CardIcon className="absolute left-3 top-2.5 w-4 h-4 text-[#444]" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                         <div className="space-y-1">
                            <Label className="text-[9px] text-[#B0B0B8] uppercase font-bold">Expiry</Label>
                            <Input 
                              placeholder="MM/YY"
                              className="bg-[#0A0A0F] border-[#2A2A35] text-white h-10 text-xs"
                              value={cardData.expiry}
                              onChange={(e) => setCardData({...cardData, expiry: e.target.value})}
                            />
                         </div>
                         <div className="space-y-1">
                            <Label className="text-[9px] text-[#B0B0B8] uppercase font-bold">CVV</Label>
                            <Input 
                              placeholder="123"
                              type="password"
                              className="bg-[#0A0A0F] border-[#2A2A35] text-white h-10 text-xs"
                              value={cardData.cvv}
                              onChange={(e) => setCardData({...cardData, cvv: e.target.value})}
                            />
                         </div>
                      </div>
                    </div>
                  )}
                </div>

                <Button 
                  className="w-full neon-gradient text-white py-6 text-lg font-bold rounded-[12px] neon-glow active:scale-95 disabled:opacity-50"
                  onClick={handleStartCheckout}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> PROCESSING...</>
                  ) : (
                    `PAY ${currency} ${finalTotal.toLocaleString()}`
                  )}
                </Button>
                
                <p className="text-center text-[8px] text-[#B0B0B8] mt-4 flex items-center justify-center gap-1 uppercase tracking-tight opacity-60">
                  <ShieldCheck className="w-3 h-3 text-primary" /> Funds routed to Janahid HQ
                </p>
              </Card>
            </div>
          </div>
        ) : (
          <Card className="p-16 text-center border-[#2A2A35] bg-[#1A1A22] rounded-[24px]">
            <ShoppingBag className="w-24 h-24 text-[#2A2A35] mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
            <Button onClick={() => router.push('/')} className="neon-gradient px-16 font-bold py-6 rounded-full mt-6">START BROWSING</Button>
          </Card>
        )}
      </main>

      {/* PIN Prompt Modal */}
      <Dialog open={isPinDialogOpen} onOpenChange={setIsPinDialogOpen}>
        <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-[32px] max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-center">SIM Auth Required</DialogTitle>
            <DialogDescription className="text-center text-[#B0B0B8] text-xs font-bold uppercase">Enter your {paymentMethod} PIN to authorize</DialogDescription>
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
                   className="h-16 bg-[#0A0A0F] border-[#2A2A35] text-center text-4xl font-black tracking-[10px] focus-visible:ring-primary/40 rounded-2xl"
                   value={pin}
                   onChange={(e) => setPin(e.target.value)}
                 />
                 <Lock className="absolute left-4 top-5.5 w-5 h-5 text-[#444]" />
               </div>
               
               <div className="flex items-center justify-center gap-2 text-[9px] font-black uppercase text-secondary tracking-widest">
                 <Shield className="w-3 h-3" /> End-to-End Encrypted Session
               </div>
            </div>
          </div>
          <Button 
            onClick={processCheckoutFinal} 
            disabled={pin.length < 4}
            className="w-full h-16 neon-gradient font-black text-lg rounded-2xl neon-glow uppercase tracking-widest"
          >
            CONFIRM PAYMENT
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}