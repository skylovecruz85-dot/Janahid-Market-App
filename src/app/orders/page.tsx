
"use client";

import { useMemo, useEffect, useState } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Package, 
  ChevronRight, 
  Calendar, 
  Star, 
  MapPin, 
  ShoppingBag,
  Loader2,
  MessageSquareQuote
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, orderBy, addDoc, doc, updateDoc, increment } from "firebase/firestore";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function OrdersPage() {
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const userId = user?.uid;

  const [reviewItem, setReviewItem] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const ordersQuery = useMemo(() => {
    if (!db || !userId) return null;
    return query(
      collection(db, "users", userId, "orders"),
      orderBy("createdAt", "desc")
    );
  }, [db, userId]);

  const { data: orders, loading } = useCollection(ordersQuery);

  const handleSubmitReview = async () => {
    if (!db || !userId || !reviewItem) return;
    setIsSubmitting(true);

    try {
      // 1. Add review to product
      await addDoc(collection(db, "products", reviewItem.productId, "reviews"), {
        productId: reviewItem.productId,
        buyerId: userId,
        buyerName: user?.displayName || "Anonymous",
        rating,
        comment,
        createdAt: new Date().toISOString()
      });

      // 2. Update Seller Reputation (Simplified average simulation)
      await updateDoc(doc(db, "users", reviewItem.sellerId), {
        reviewCount: increment(1),
        // In real app, you'd trigger a cloud function to re-calculate average
      });

      toast({ title: "Review Submitted", description: "Thanks for helping the community!" });
      setReviewItem(null);
      setComment("");
    } catch (err) {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold uppercase tracking-tighter flex items-center gap-3">
            <Package className="w-8 h-8 text-primary" /> Purchase History
          </h1>
          <Badge variant="outline" className="border-primary/20 text-primary uppercase tracking-widest text-[9px] font-black h-6 px-4">
            {orders?.length || 0} Total Orders
          </Badge>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Fetching your orders...</p>
          </div>
        ) : orders && orders.length > 0 ? (
          <div className="space-y-6">
            {orders.map((order: any) => (
              <Card key={order.id} className="p-0 border-[#2A2A35] bg-[#1A1A22] rounded-[24px] overflow-hidden group hover:border-primary/30 transition-all shadow-xl">
                <div className="p-4 border-b border-[#2A2A35] bg-[#0A0A0F]/30 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-6">
                    <div className="space-y-1">
                      <div className="text-[9px] text-[#B0B0B8] font-bold uppercase tracking-widest">Order ID</div>
                      <div className="text-xs font-black text-white">{order.id.substring(0, 12).toUpperCase()}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] text-[#B0B0B8] font-bold uppercase tracking-widest">Date</div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-primary" /> 
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-secondary/10 text-secondary border-secondary/20 font-black text-[9px] tracking-widest uppercase px-4 h-6">
                    {order.status || 'Success'}
                  </Badge>
                </div>

                <div className="p-6">
                  {order.items?.map((item: any, idx: number) => (
                    <div key={idx} className="flex gap-4 items-center py-4 first:pt-0 last:pb-0 border-b last:border-0 border-white/5">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#2A2A35] shrink-0">
                        <Image 
                          src={item.imageUrl || "https://picsum.photos/seed/placeholder/200/200"} 
                          alt={item.title} 
                          fill 
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm text-white truncate">{item.title}</h3>
                        <div className="text-[10px] text-[#B0B0B8] font-medium flex items-center gap-1 uppercase tracking-wider mt-1">
                          <MapPin className="w-3 h-3 text-primary" /> {item.location || 'Kampala'}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="text-primary font-black text-sm">USH {item.price?.toLocaleString()}</div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 text-[9px] font-black uppercase border-secondary/40 text-secondary hover:bg-secondary/10 rounded-full"
                          onClick={() => setReviewItem(item)}
                        >
                          <Star className="w-2.5 h-2.5 mr-1 fill-current" /> RATE ITEM
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t border-[#2A2A35] bg-[#0A0A0F]/20 flex justify-between items-center">
                  <div className="text-xs font-bold text-[#B0B0B8] uppercase tracking-widest">
                    Total Amount
                  </div>
                  <div className="rainbow-text text-xl font-black tracking-tighter">
                    USH {order.totalAmount?.toLocaleString()}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-20 text-center bg-[#1A1A22] border-[#2A2A35] rounded-[40px] border-dashed flex flex-col items-center">
            <ShoppingBag className="w-20 h-20 text-[#2A2A35] mb-8" />
            <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">No purchases yet</h2>
            <p className="text-[#B0B0B8] mb-10 max-w-xs mx-auto text-sm font-medium leading-relaxed opacity-60">
              When you buy items, they will appear here for you to track and manage.
            </p>
            <Link href="/">
              <Button className="neon-gradient px-12 h-14 font-black rounded-full shadow-2xl transition-all active:scale-95">
                DISCOVER DEALS
              </Button>
            </Link>
          </Card>
        )}

        <Dialog open={!!reviewItem} onOpenChange={() => setReviewItem(null)}>
          <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-2">
                <MessageSquareQuote className="text-secondary" /> Buyer Feedback
              </DialogTitle>
              <DialogDescription className="text-[#B0B0B8] text-xs font-bold uppercase">Rate your experience with {reviewItem?.title}</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-6">
              <div className="flex justify-center gap-4">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRating(s)} className="transition-transform active:scale-90">
                    <Star className={`w-8 h-8 ${rating >= s ? 'text-yellow-500 fill-yellow-500' : 'text-[#2A2A35]'}`} />
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-[#B0B0B8]">Tell us more</Label>
                <Textarea 
                  placeholder="How was the item? Was the seller professional?"
                  className="bg-[#0A0A0F] border-[#2A2A35] text-white rounded-xl min-h-[100px]"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                className="w-full h-14 neon-gradient text-white font-black text-lg rounded-xl"
                onClick={handleSubmitReview}
                disabled={isSubmitting || !comment}
              >
                {isSubmitting ? <Loader2 className="animate-spin" /> : "POST REVIEW"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
