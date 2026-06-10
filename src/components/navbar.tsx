
"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, User, X, Bell, Camera, Loader2, Sparkles, TrendingUp, Mic, Languages, History, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, orderBy, limit, doc, updateDoc } from "firebase/firestore";
import { visualSearch } from "@/ai/flows/visual-search";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { VoiceSearch } from "./voice-search";

export function Navbar() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();
  const userId = user?.uid;
  const [searchQuery, setSearchQuery] = useState("");
  const [isVisualSearching, setIsVisualSearching] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [lang, setLang] = useState<'EN' | 'LG'>('EN');
  const [history, setHistory] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem('janahid_lang') as 'EN' | 'LG';
    if (savedLang) setLang(savedLang);

    const savedHistory = localStorage.getItem('janahid_search_history');
    if (savedHistory) {
      try { setHistory(JSON.parse(savedHistory)); } catch (e) {}
    }
  }, []);

  const toggleLanguage = () => {
    const newLang = lang === 'EN' ? 'LG' : 'EN';
    setLang(newLang);
    localStorage.setItem('janahid_lang', newLang);
    window.location.reload();
  };

  const notificationsQuery = useMemo(() => {
    if (!db || !userId) return null;
    return query(
      collection(db, "users", userId, "notifications"),
      orderBy("createdAt", "desc"),
      limit(5)
    );
  }, [db, userId]);

  const { data: notifications } = useCollection(notificationsQuery);
  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  const handleSearch = (e?: React.FormEvent, term?: string) => {
    e?.preventDefault();
    const finalTerm = term || searchQuery;
    if (finalTerm.trim()) {
      const newHistory = [finalTerm, ...history.filter(h => h !== finalTerm)].slice(0, 5);
      setHistory(newHistory);
      localStorage.setItem('janahid_search_history', JSON.stringify(newHistory));
      
      setIsSearchFocused(false);
      router.push(`/search?q=${encodeURIComponent(finalTerm)}`);
    }
  };

  const handleVisualSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsVisualSearching(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      try {
        const result = await visualSearch({ photoDataUri: base64 });
        router.push(`/search?q=${encodeURIComponent(result.keywords)}&isVisual=true`);
      } catch (err) {
        toast({ title: "Visual Search Error", description: "Could not identify item.", variant: "destructive" });
      } finally {
        setIsVisualSearching(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const markAsRead = async (id: string) => {
    if (!db || !userId) return;
    const notifRef = doc(db, "users", userId, "notifications", id);
    updateDoc(notifRef, { read: true });
  };

  const t = (en: string, lg: string) => (lang === 'LG' ? lg : en);

  return (
    <div className="sticky top-0 z-50 w-full flex flex-col">
      <nav className="w-full bg-[#1A1A22]/90 backdrop-blur-xl text-white border-b border-[#2A2A35] shadow-2xl">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3 shrink-0 group">
              <div className="w-10 h-10 bg-[#0A0A0F] border border-[#2A2A35] rounded-[10px] flex items-center justify-center group-hover:scale-105 transition-all neon-glow overflow-hidden">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C14.1565 21 16.126 20.2435 17.6534 18.9813C12.8711 18.9813 9 15.1102 9 10.3279C9 8.24303 9.73453 6.32975 10.9622 4.82348C11.3023 4.40698 12.016 3 12 3Z" fill="#5D4037" />
                  <path d="M17 5L17.6 6.8H19.4L17.9 7.9L18.5 9.7L17 8.6L15.5 9.7L16.1 7.9L14.6 6.8H16.4L17 5Z" fill="#00C9FF" />
                </svg>
              </div>
              <span className="text-xl font-bold font-headline tracking-tighter hidden lg:block">
                {t('JANAHID', 'JANAHID')} <span className="text-primary">{t('MARKET', 'AKATALE')}</span>
              </span>
            </Link>

            <div className="flex-1 max-w-xl relative mx-2 sm:mx-4 group">
              <div className="flex items-center gap-2">
                <form onSubmit={handleSearch} className="relative flex-1">
                  <Input 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                    placeholder={t('Search market...', 'Noonya mu katale...')} 
                    className="w-full bg-[#0A0A0F] border-[#2A2A35] text-white placeholder:text-[#B0B0B8]/60 pl-11 pr-10 h-11 rounded-full focus:ring-1 focus:ring-primary/40 focus:border-primary/50 transition-all shadow-inner"
                  />
                  <Search className="absolute left-4 top-3 h-5 w-5 text-[#B0B0B8]/60 group-focus-within:text-primary transition-colors" />
                  {searchQuery && (
                    <button type="button" onClick={() => setSearchQuery("")} className="absolute right-3 top-3 text-[#B0B0B8] hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  {isSearchFocused && history.length > 0 && !searchQuery && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl shadow-2xl overflow-hidden animate-fade-in z-[60]">
                       <div className="p-3 border-b border-[#2A2A35] bg-[#0A0A0F]/50 flex items-center gap-2 text-[10px] font-black uppercase text-[#B0B0B8] tracking-widest">
                         <History className="w-3 h-3" /> Recent Searches
                       </div>
                       {history.map((h, i) => (
                         <button key={i} onClick={() => handleSearch(undefined, h)} className="w-full p-4 text-left text-xs font-bold hover:bg-white/5 flex items-center justify-between border-b border-[#2A2A35] last:border-0 transition-colors">
                           {h} <ArrowRight className="w-3 h-3 text-[#444]" />
                         </button>
                       ))}
                    </div>
                  )}
                </form>
                <div className="hidden sm:flex items-center gap-1 shrink-0">
                  <VoiceSearch onResult={(text) => { setSearchQuery(text); handleSearch(undefined, text); }} />
                  <button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isVisualSearching}
                    className="w-10 h-10 flex items-center justify-center text-[#B0B0B8] hover:text-primary hover:bg-white/5 rounded-full transition-colors disabled:opacity-50"
                  >
                    {isVisualSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                  </button>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleVisualSearch} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleLanguage}
                className="hidden md:flex items-center gap-2 text-primary font-black text-[10px] uppercase border border-primary/20 rounded-full px-3 h-9"
              >
                <Languages className="w-3.5 h-3.5" /> {lang}
              </Button>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-white hover:bg-white/5 relative rounded-full">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-[#1A1A22] animate-bounce">{unreadCount}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0 bg-[#1A1A22] border-[#2A2A35] rounded-xl overflow-hidden shadow-2xl">
                  <div className="p-4 border-b border-[#2A2A35] bg-[#0A0A0F]/50 flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-widest text-white">{t('Recent Alerts', 'Ebipya')}</span>
                    <Link href="/notifications" className="text-[10px] text-primary font-black uppercase hover:underline">{t('View All', 'Laba Byonna')}</Link>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto no-scrollbar">
                    {notifications && notifications.length > 0 ? (
                      notifications.map((n: any) => (
                        <div key={n.id} onClick={() => { markAsRead(n.id); router.push('/notifications'); }} className={cn("p-4 border-b border-[#2A2A35] last:border-0 hover:bg-white/5 cursor-pointer transition-all", !n.read && 'bg-primary/5')}>
                          <div className="font-bold text-xs text-white mb-1">{n.title}</div>
                          <div className="text-[10px] text-[#B0B0B8] leading-relaxed line-clamp-1">{n.message}</div>
                        </div>
                      ))
                    ) : (
                      <div className="p-10 text-center opacity-30">
                        <Bell className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-[10px] font-bold uppercase tracking-widest">{t('No new alerts', 'Waliwo bupya')}</p>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>

              <Link href="/requests" className="hidden sm:flex">
                <Button variant="outline" className="border-secondary/20 text-secondary font-black text-[9px] uppercase h-9 rounded-full px-4 hover:bg-secondary/5">
                  {t('REQUESTS', 'OKWETAAGA')}
                </Button>
              </Link>
              
              <Link href="/settings">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/5 rounded-full">
                  <User className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/seller/post" className="hidden lg:flex">
                <Button className="neon-gradient text-white font-bold rounded-full px-8 h-11 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all active:scale-95">
                  {t('POST AN AD', 'TEKAWO AKALANGO')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
