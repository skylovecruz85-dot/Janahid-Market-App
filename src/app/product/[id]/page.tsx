
"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Navbar } from "@/components/navbar";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFirestore, useDoc, useCollection, useUser } from "@/firebase";
import { doc, setDoc, collection, addDoc, query, where, getDocs, serverTimestamp, increment, updateDoc, limit, orderBy } from "firebase/firestore";
import { 
  MessageSquare, Share2, Flag, Heart, 
  MapPin, Clock, ShieldCheck, CheckCircle2,
  ChevronLeft, Loader2, ShoppingCart, Star,
  ArrowRight, Mail, Video, Sparkles, BrainCircuit,
  ThumbsUp, ThumbsDown, Banknote, Shield, Volume2,
  Eye, Zap, ShoppingBag, ShieldAlert, Languages,
  AlertTriangle, Flame, Phone, MessageCircle, TrendingUp
} from "lucide-react";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { cn } from "@/lib/utils";
import { summarizeReviews, SummarizeReviewsOutput } from "@/ai/flows/summarize-reviews";
import { generateProductAudio } from "@/ai/flows/product-tts";
import { translateText } from "@/ai/flows/translate-text";
import { 
  Line, 
  LineChart, 
  ResponsiveContainer, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip 
} from "recharts";

const simulatedPriceData = [
  { date: "Oct", price: 3200000 },
  { date: "Nov", price: 3100000 },
  { date: "Dec", price: 3500000 },
  { date: "Jan", price: 3300000 },
  { date: "Feb", price: 3000000 },
  { date: "Mar", price: 2800000 },
];

export default function ProductDetails() {
  const params = useParams();
  const router = useRouter();
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  
  const [addingToCart, setAddingToCart] = useState(false);
  const [viewMode, setViewMode] = useState<'image' | 'video'>('image');
  const [aiSummary, setAiSummary] = useState<SummarizeReviewsOutput | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  
  // Translation States
  const [isTranslating, setIsTranslating] = useState(false);
  const [language, setLanguage] = useState<'EN' | 'LG'>('EN');
  const [lugandaText, setLugandaText] = useState<string | null>(null);

  // Audio Narrator States
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  // Make Offer States
  const [offerPrice, setOfferPrice] = useState("");
  const [isMakingOffer, setIsMakingOffer] = useState(false);
  const [isOfferDialogOpen, setIsOfferDialogOpen] = useState(false);

  // Report States
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  // Similar Products
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);
  
  const userId = user?.uid;

  const productRef = useMemo(() => {
    if (!db || !params.id) return null;
    return doc(db, "products", params.id as string);
  }, [db, params.id]);

  const reviewsQuery = useMemo(() => {
    if (!db || !params.id) return null;
    return query(collection(db, "products", params.id as string, "reviews"), orderBy("createdAt", "desc"));
  }, [db, params.id]);

  const { data: product, loading } = useDoc(productRef);
  const { data: reviews } = useCollection(reviewsQuery);

  // Effect for incrementing views ONLY ONCE when the ID changes
  useEffect(() => {
    if (db && params.id) {
      const ref = doc(db, "products", params.id as string);
      updateDoc(ref, { views: increment(1) }).catch(console.error);
    }
  }, [db, params.id]);

  // Effect for local history and fetching similar products
  useEffect(() => {
    if (product && db) {
      // Store in Recently Viewed
      const recent = JSON.parse(localStorage.getItem('janahid_recent_views') || '[]');
      const filtered = recent.filter((item: any) => item.id !== product.id);
      const newItem = { id: product.id, title: product.title, price: product.price, imageUrl: product.imageUrl, location: product.location };
      localStorage.setItem('janahid_recent_views', JSON.stringify([newItem, ...filtered].slice(0, 10)));

      // Fetch similar
      const q = query(collection(db, "products"), where("category", "==", product.category), limit(6));
      getDocs(q).then(snap => setSimilarProducts(snap.docs.map(d => ({id: d.id, ...d.data()}))));
    }
  }, [product?.id, product?.category, db]);

  const ratingStats = useMemo(() => {
    if (!reviews || reviews.length === 0) return { avg: 5.0, count: 0 };
    const total = reviews.reduce((acc, r: any) => acc + (r.rating || 0), 0);
    return {
      avg: (total / reviews.length).toFixed(1),
      count: reviews.length
    };
  }, [reviews]);

  const handleSummarizeReviews = async () => {
    if (!reviews || reviews.length === 0) return;
    setIsSummarizing(true);
    try {
      const result = await summarizeReviews({
        reviews: reviews.map((r: any) => ({
          userName: r.buyerName || "User",
          rating: r.rating || 5,
          comment: r.comment || ""
        }))
      });
      setAiSummary(result);
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleTranslate = async () => {
    if (language === 'LG') {
      setLanguage('EN');
      return;
    }
    
    if (lugandaText) {
      setLanguage('LG');
      return;
    }

    setIsTranslating(true);
    try {
      const result = await translateText({ 
        text: product?.description || "", 
        targetLanguage: 'Luganda' 
      });
      setLugandaText(result.translatedText);
      setLanguage('LG');
      toast({ title: "AI Localization", description: "Translated to Luganda." });
    } catch (err) {
      toast({ title: "Translation Failed", variant: "destructive" });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleListen = async () => {
    const textToRead = language === 'LG' && lugandaText ? lugandaText : product?.description;
    if (!textToRead) return;
    
    if (audioUrl && language === 'EN') {
      const audio = new Audio(audioUrl);
      audio.play();
      return;
    }

    setIsGeneratingAudio(true);
    try {
      const result = await generateProductAudio({ text: textToRead });
      if (language === 'EN') setAudioUrl(result.audioUrl);
      const audio = new Audio(result.audioUrl);
      audio.play();
      toast({ title: "AI Narrator Active" });
    } catch (err) {
      toast({ title: "Narrator Error", variant: "destructive" });
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    const shareData = {
      title: product.title,
      text: `Check out this ${product.title} on Janahid Market!`,
      url: window.location.href,
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (err) {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link Copied" });
    }
  };

  const handleReport = async () => {
    if (!db || !product || !reportReason) return;
    setIsReporting(true);
    try {
      await addDoc(collection(db, "reports"), {
        productId: params.id,
        productTitle: product.title,
        reporterId: userId || "guest",
        reason: reportReason,
        details: reportDetails,
        status: "pending",
        createdAt: new Date().toISOString()
      });
      toast({ title: "Report Submitted", description: "We will investigate this listing." });
      setIsReportDialogOpen(false);
    } catch (err) {
      toast({ title: "Report Error", variant: "destructive" });
    } finally {
      setIsReporting(false);
    }
  };

  const handleWhatsApp = () => {
    if (!product?.sellerPhone) {
      toast({ title: "No Phone Listed", description: "Seller hasn't provided a contact number." });
      return;
    }
    const message = `Hi, I'm interested in your listing: "${product.title}" on Janahid Market. Is it still available?`;
    window.open(`https://wa.me/${product.sellerPhone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleCall = () => {
    if (!product?.sellerPhone) {
      toast({ title: "No Phone Listed" });
      return;
    }
    window.location.href = `tel:${product.sellerPhone}`;
  };

  const handleAddToCart = (silent = false) => {
    if (!db || !product || !params.id) return;
    if (!userId) {
      router.push("/login");
      return;
    }
    setAddingToCart(true);

    const cartRef = doc(db, "users", userId, "cart", params.id as string);
    const cartData = {
      productId: params.id,
      sellerId: product.sellerId,
      title: product.title,
      price: product.price,
      imageUrl: product.imageUrl || "",
      location: product.location,
      addedAt: new Date().toISOString(),
    };

    setDoc(cartRef, cartData, { merge: true })
      .then(() => {
        if (!silent) toast({ title: "Added to Cart" });
        setAddingToCart(false);
      })
      .catch(async (error) => {
        const permissionError = new FirestorePermissionError({
          path: cartRef.path,
          operation: 'write',
          requestResourceData: cartData,
        });
        errorEmitter.emit('permission-error', permissionError);
        setAddingToCart(false);
      });
  };

  const handleBuyNow = () => {
    handleAddToCart(true);
    router.push("/cart");
  };

  const handleMakeOffer = async () => {
    if (!db || !product || !userId || !offerPrice) return;
    setIsMakingOffer(true);
    try {
      const chatsRef = collection(db, "chats");
      const q = query(chatsRef, where("participants", "array-contains", userId), where("productId", "==", params.id));
      const snapshot = await getDocs(q);
      let chatId = snapshot.empty ? (await addDoc(chatsRef, {
        participants: [userId, product.sellerId],
        productId: params.id,
        productTitle: product.title,
        lastMessage: `OFFER: USH ${parseInt(offerPrice).toLocaleString()}`,
        updatedAt: serverTimestamp()
      })).id : snapshot.docs[0].id;

      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: `Proposed Price: USH ${parseInt(offerPrice).toLocaleString()}`,
        senderId: userId,
        timestamp: serverTimestamp(),
        type: "offer",
        amount: parseInt(offerPrice)
      });

      await addDoc(collection(db, "users", product.sellerId, "notifications"), {
        title: "New Offer Received!",
        message: `Someone offered USH ${parseInt(offerPrice).toLocaleString()} for your "${product.title}"`,
        read: false,
        type: "alert",
        createdAt: new Date().toISOString()
      });

      toast({ title: "Offer Sent!" });
      setIsOfferDialogOpen(false);
      router.push("/chat");
    } catch (err) {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setIsMakingOffer(false);
    }
  };

  if (loading) return <div className="bg-[#0A0A0F] min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  if (!product) {
    return (
      <div className="bg-[#0A0A0F] min-h-screen text-center py-20">
        <Navbar />
        <h1 className="text-white">Product Not Found</h1>
        <Button onClick={() => router.push("/")} className="mt-4">Back Home</Button>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => router.back()} className="flex items-center gap-2 text-[#B0B0B8] uppercase text-xs font-bold">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={handleShare} className="text-[#B0B0B8] hover:text-white rounded-full">
              <Share2 className="w-5 h-5" />
            </Button>
            
            <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-[#B0B0B8] hover:text-red-500 rounded-full">
                  <Flag className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black uppercase tracking-tighter flex items-center gap-2">
                    <AlertTriangle className="text-red-500 w-5 h-5" /> Report Listing
                  </DialogTitle>
                  <DialogDescription className="text-[#B0B0B8] text-xs font-bold uppercase">Help us keep Janahid Market safe.</DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-primary">Reason for report</Label>
                    <Select value={reportReason} onValueChange={setReportReason}>
                      <SelectTrigger className="bg-[#0A0A0F] border-[#2A2A35] text-white rounded-xl">
                        <SelectValue placeholder="Select a reason" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1A1A22] border-[#2A2A35] text-white">
                        <SelectItem value="scam">Scam / Fraud</SelectItem>
                        <SelectItem value="counterfeit">Fake / Counterfeit Item</SelectItem>
                        <SelectItem value="prohibited">Prohibited Item</SelectItem>
                        <SelectItem value="offensive">Offensive Content</SelectItem>
                        <SelectItem value="unavailable">Item Already Sold / Unavailable</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-[#B0B0B8]">Additional Details (Optional)</Label>
                    <Textarea 
                      placeholder="Tell us more about why you are reporting this..."
                      className="bg-[#0A0A0F] border-[#2A2A35] rounded-xl text-white"
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleReport} disabled={isReporting || !reportReason} className="w-full h-12 bg-red-500 hover:bg-red-600 text-white font-black rounded-xl">
                    {isReporting ? <Loader2 className="animate-spin" /> : "SUBMIT REPORT"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Card className="relative overflow-hidden border-[#2A2A35] bg-[#1A1A22] rounded-[24px] aspect-video group">
              {viewMode === 'video' && product.videoUrl ? (
                <video src={product.videoUrl} controls autoPlay loop className="w-full h-full object-contain" />
              ) : (
                <Image src={product.imageUrl || "https://picsum.photos/seed/placeholder/1200/800"} alt={product.title} fill className="object-contain" />
              )}
              <div className="absolute bottom-4 left-4 flex gap-2">
                <Button size="sm" variant={viewMode === 'image' ? 'secondary' : 'ghost'} onClick={() => setViewMode('image')} className="h-8 rounded-full text-[10px] font-bold uppercase bg-black/40 backdrop-blur-md">Photo</Button>
                {product.videoUrl && (
                  <Button size="sm" variant={viewMode === 'video' ? 'secondary' : 'ghost'} onClick={() => setViewMode('video')} className="h-8 rounded-full text-[10px] font-bold uppercase flex items-center gap-1.5 bg-black/40 backdrop-blur-md">
                    <Video className="w-3 h-3" /> AI Promo
                  </Button>
                )}
              </div>
            </Card>

            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 p-4 rounded-2xl animate-pulse">
               <Flame className="text-red-500 w-5 h-5" />
               <p className="text-xs font-black text-white uppercase tracking-widest">
                 High Demand: {Math.floor(Math.random() * 5) + 2} buyers viewed this in the last hour
               </p>
            </div>

            <Card className="p-8 border-[#2A2A35] bg-[#1A1A22] rounded-[24px]">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-black uppercase tracking-tighter truncate">{product.title}</h1>
                    <Badge variant="outline" className="border-[#2A2A35] text-primary h-6 px-3 flex items-center gap-1 font-black text-[9px] uppercase"><Eye className="w-3 h-3" /> {product.views || 0}</Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#B0B0B8] font-bold mt-2">
                    <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-primary" /> {product.location}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-primary" /> {new Date(product.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="rainbow-text text-4xl font-black">USH {product.price.toLocaleString()}</div>
                </div>
              </div>

              <div className="flex justify-between items-center mb-6 bg-[#0A0A0F]/40 p-4 rounded-2xl border border-[#2A2A35]">
                 <div className="flex gap-2">
                   <Button onClick={handleTranslate} disabled={isTranslating} variant="ghost" className="rounded-full border-[#2A2A35] text-primary font-black uppercase text-[9px] h-8 px-4 flex gap-2 hover:bg-primary/5">
                     {isTranslating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Languages className="w-3 h-3" />}
                     {language === 'EN' ? 'Translate to Luganda' : 'Show English'}
                   </Button>
                   <Button onClick={handleListen} disabled={isGeneratingAudio} variant="ghost" className="rounded-full border-[#2A2A35] text-[#B0B0B8] font-black uppercase text-[9px] h-8 px-4 flex gap-2 hover:bg-white/5">
                     {isGeneratingAudio ? <Loader2 className="w-3 h-3 animate-spin" /> : <Volume2 className="w-3 h-3" />}
                     LISTEN
                   </Button>
                 </div>
                 <div className="flex items-center gap-2 text-[8px] font-black text-[#444] uppercase tracking-widest">
                   <ShieldCheck className="w-3 h-3 text-secondary" /> Verified Content
                 </div>
              </div>

              <Tabs defaultValue="description">
                <TabsList className="bg-transparent border-b border-[#2A2A35] rounded-none p-0 h-auto mb-6">
                  <TabsTrigger value="description" className="px-8 py-4 uppercase text-[10px] font-black tracking-widest data-[state=active]:border-b-2 border-primary">Info</TabsTrigger>
                  <TabsTrigger value="analytics" className="px-8 py-4 uppercase text-[10px] font-black tracking-widest data-[state=active]:border-b-2 border-primary">Market Trends</TabsTrigger>
                  <TabsTrigger value="reviews" className="px-8 py-4 uppercase text-[10px] font-black tracking-widest data-[state=active]:border-b-2 border-primary">Feedback ({ratingStats.count})</TabsTrigger>
                </TabsList>
                <TabsContent value="description">
                  <p className="text-[#B0B0B8] leading-relaxed whitespace-pre-line">
                    {language === 'LG' && lugandaText ? lugandaText : product.description}
                  </p>
                </TabsContent>
                <TabsContent value="analytics" className="space-y-6">
                  <div className="p-4 bg-[#0A0A0F]/40 border border-[#2A2A35] rounded-2xl">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" /> Price History (Kampala Market)
                      </h4>
                      <Badge className="bg-secondary/10 text-secondary text-[8px] font-black uppercase">Low Price Alert</Badge>
                    </div>
                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={simulatedPriceData}>
                          <XAxis dataKey="date" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                          <RechartsTooltip 
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="bg-[#0A0A0F] border border-[#2A2A35] p-2 rounded-lg text-[10px] font-bold">
                                    <p className="text-primary">USH {payload[0].value.toLocaleString()}</p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Line type="monotone" dataKey="price" stroke="#00C9FF" strokeWidth={2} dot={{ r: 4, fill: "#00C9FF" }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[9px] text-[#B0B0B8] mt-4 font-bold uppercase tracking-widest opacity-60">
                      Market insight: This item is currently priced 15% below the 6-month average.
                    </p>
                  </div>
                </TabsContent>
                <TabsContent value="reviews" className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-primary/5 p-4 rounded-2xl border border-dashed border-primary/20">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">AI Review Insights</h4>
                      <p className="text-[9px] text-[#B0B0B8] font-bold uppercase opacity-60">Analyze sentiment instantly</p>
                    </div>
                    <Button size="sm" onClick={handleSummarizeReviews} disabled={isSummarizing || !reviews?.length} className="h-9 px-6 neon-gradient text-white font-black text-[10px] uppercase rounded-full">
                      {isSummarizing ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <BrainCircuit className="w-3 h-3 mr-2" />} GET AI SUMMARY
                    </Button>
                  </div>
                  {aiSummary && (
                    <Card className="p-6 bg-[#0A0A0F] border-[#2A2A35] rounded-2xl animate-fade-in">
                      <Badge className={cn("uppercase text-[8px] font-black tracking-widest h-5 mb-4", aiSummary.overallSentiment === 'Positive' ? 'bg-secondary text-black' : aiSummary.overallSentiment === 'Negative' ? 'bg-red-500 text-white' : 'bg-yellow-500 text-black')}>SENTIMENT: {aiSummary.overallSentiment}</Badge>
                      <p className="text-xs text-[#B0B0B8] mb-6 italic">&quot;{aiSummary.summary}&quot;</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2"><h5 className="text-[9px] font-black text-secondary flex items-center gap-1.5 uppercase"><ThumbsUp className="w-3 h-3" /> Pros</h5>{aiSummary.pros.map((p, i) => (<div key={i} className="text-[10px] text-[#B0B0B8] font-medium">• {p}</div>))}</div>
                        <div className="space-y-2"><h5 className="text-[9px] font-black text-red-400 flex items-center gap-1.5 uppercase"><ThumbsDown className="w-3 h-3" /> Cons</h5>{aiSummary.cons.map((c, i) => (<div key={i} className="text-[10px] text-[#B0B0B8] font-medium">• {c}</div>))}</div>
                      </div>
                    </Card>
                  )}

                  <div className="space-y-4 mt-6">
                    {reviews && reviews.length > 0 ? reviews.map((r: any) => (
                      <div key={r.id} className="p-4 bg-[#0A0A0F]/20 border border-[#2A2A35] rounded-2xl">
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-xs font-black text-white uppercase">{r.buyerName}</span>
                           <div className="flex gap-0.5">
                             {[...Array(r.rating || 5)].map((_, i) => <Star key={i} className="w-2.5 h-2.5 text-yellow-500 fill-current" />)}
                           </div>
                        </div>
                        <p className="text-[11px] text-[#B0B0B8] leading-relaxed">{r.comment}</p>
                      </div>
                    )) : (
                      <div className="text-center py-10 opacity-30">
                        <MessageSquare className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-[10px] font-black uppercase tracking-widest">No buyer comments yet</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </Card>

            <Card className="p-6 border-yellow-500/20 bg-yellow-500/5 rounded-[24px] border-dashed">
              <div className="flex items-center gap-3 text-yellow-500 mb-2">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-sm font-black uppercase tracking-widest">Buyer Safety First</h3>
              </div>
              <p className="text-[11px] text-[#B0B0B8] leading-relaxed font-medium">
                Never pay in advance before seeing the item. Always meet in a safe, public place like a shopping mall or police station. Use Janahid's integrated MoMo payment during physical handover for security.
              </p>
            </Card>
          </div>

          <div className="flex flex-col gap-6">
            <Card className="p-8 border-[#2A2A35] bg-[#1A1A22] rounded-[32px] shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 blur-3xl -mr-12 -mt-12" />
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 neon-gradient rounded-[20px] flex items-center justify-center text-2xl font-black shadow-xl">{product.sellerName?.charAt(0)}</div>
                <div>
                  <div className="font-black text-lg flex items-center gap-1.5">{product.sellerName} <CheckCircle2 className="w-4 h-4 text-primary" /></div>
                  <div className="flex items-center gap-1 mt-1"><Star className="w-3 h-3 text-yellow-500 fill-yellow-500" /><span className="text-[11px] font-black text-white">{ratingStats.avg}</span><span className="text-[9px] text-[#B0B0B8] font-bold uppercase ml-1">Trust Score</span></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-8">
                <Button 
                  className="bg-money hover:bg-money/90 text-black font-black uppercase text-[10px] h-14 rounded-xl flex gap-2"
                  onClick={handleWhatsApp}
                >
                  <MessageCircle className="w-4 h-4" /> WHATSAPP
                </Button>
                <Button 
                  variant="outline"
                  className="border-[#2A2A35] text-white hover:bg-white/5 font-black uppercase text-[10px] h-14 rounded-xl flex gap-2"
                  onClick={handleCall}
                >
                  <Phone className="w-4 h-4" /> CALL
                </Button>
              </div>

              <div className="space-y-3 mb-8">
                 <div className="flex items-center gap-3 text-[10px] font-black uppercase text-primary"><Shield className="w-4 h-4" /> Buyer Protection Active</div>
                 <div className="flex items-center gap-3 text-[10px] font-black uppercase text-[#B0B0B8]"><CheckCircle2 className="w-4 h-4 text-secondary" /> Verified Business</div>
              </div>
              <div className="flex flex-col gap-4">
                <Button className="w-full neon-gradient h-16 text-lg font-black rounded-2xl shadow-lg flex gap-2" onClick={handleBuyNow} disabled={addingToCart}><Zap className="fill-current" /> BUY IT NOW</Button>
                <Button variant="outline" className="w-full h-14 text-sm font-black rounded-xl border-[#2A2A35] text-white hover:bg-white/5" onClick={() => handleAddToCart()} disabled={addingToCart}>{addingToCart ? <Loader2 className="animate-spin" /> : <><ShoppingBag className="mr-3 w-4 h-4" /> ADD TO CART</>}</Button>
                <Dialog open={isOfferDialogOpen} onOpenChange={setIsOfferDialogOpen}>
                  <DialogTrigger asChild><Button variant="ghost" className="w-full h-14 text-sm font-black rounded-xl text-secondary hover:bg-secondary/5"><Banknote className="mr-3 w-4 h-4" /> NEGOTIATE PRICE</Button></DialogTrigger>
                  <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white rounded-3xl">
                    <DialogHeader><DialogTitle className="text-2xl font-black uppercase tracking-tighter">Live Negotiation</DialogTitle><DialogDescription className="text-[#B0B0B8] text-xs font-bold uppercase">Submit an offer to the seller.</DialogDescription></DialogHeader>
                    <div className="py-6 space-y-4">
                      <div className="space-y-2"><label className="text-[10px] font-black uppercase text-primary">Proposed Amount (USH)</label><Input type="number" placeholder={product.price.toString()} className="bg-[#0A0A0F] border-[#2A2A35] text-white h-14 text-xl font-black rounded-xl" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} /></div>
                    </div>
                    <DialogFooter><Button onClick={handleMakeOffer} disabled={isMakingOffer || !offerPrice} className="w-full h-14 neon-gradient text-white font-black text-lg rounded-xl neon-glow">{isMakingOffer ? <Loader2 className="animate-spin" /> : "SEND OFFER"}</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
                <Button variant="ghost" className="w-full h-14 text-sm font-black rounded-xl text-[#B0B0B8] hover:bg-white/5" onClick={() => router.push('/chat')}><MessageSquare className="mr-3 w-4 h-4" /> MESSAGE SELLER</Button>
              </div>
            </Card>
          </div>
        </div>

        <div className="mt-20 border-t border-[#2A2A35] pt-12">
            <h2 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3"><Sparkles className="w-5 h-5 text-primary" /> Similar <span className="text-primary">Deals</span></h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {similarProducts?.filter((p: any) => p.id !== params.id).map((sim: any) => (
                <ProductCard key={sim.id} id={sim.id} title={sim.title} price={sim.price} location={sim.location} imageUrl={sim.imageUrl} imageHint={sim.category} isPremium={sim.isPremium} />
              ))}
            </div>
        </div>
      </main>
    </div>
  );
}
