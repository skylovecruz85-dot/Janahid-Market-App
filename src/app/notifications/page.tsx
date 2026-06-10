"use client";

import { useMemo, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, 
  MessageSquare, 
  ShoppingBag, 
  AlertTriangle,
  Clock,
  Trash2,
  CheckCircle2,
  Loader2,
  ArrowLeft
} from "lucide-react";
import { useFirestore, useCollection, useUser } from "@/firebase";
import { collection, query, orderBy, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const userId = user?.uid;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const notificationsQuery = useMemo(() => {
    if (!db || !userId) return null;
    return query(
      collection(db, "users", userId, "notifications"),
      orderBy("createdAt", "desc")
    );
  }, [db, userId]);

  const { data: notifications, loading } = useCollection(notificationsQuery);

  const deleteNotification = async (id: string) => {
    if (!db || !userId) return;
    await deleteDoc(doc(db, "users", userId, "notifications", id));
  };

  const markRead = async (id: string) => {
    if (!db || !userId) return;
    await updateDoc(doc(db, "users", userId, "notifications", id), { read: true });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'message': return <MessageSquare className="w-5 h-5 text-primary" />;
      case 'alert': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'system': return <CheckCircle2 className="w-5 h-5 text-secondary" />;
      default: return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
             <Link href="/">
               <Button variant="ghost" size="icon" className="text-[#B0B0B8] hover:text-white rounded-full">
                 <ArrowLeft />
               </Button>
             </Link>
             <h1 className="text-3xl font-black uppercase tracking-tighter">Market <span className="text-primary">Alerts</span></h1>
          </div>
          <Badge variant="outline" className="border-primary/20 text-primary font-black uppercase text-[10px] tracking-widest px-4 h-6">
            {notifications?.filter(n => !n.read).length || 0} NEW
          </Badge>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-[10px] font-black uppercase tracking-widest">Checking Server...</p>
          </div>
        ) : notifications && notifications.length > 0 ? (
          <div className="space-y-4">
            {notifications.map((n: any) => (
              <Card 
                key={n.id} 
                onClick={() => markRead(n.id)}
                className={cn(
                  "p-5 bg-[#1A1A22] border-[#2A2A35] rounded-2xl transition-all cursor-pointer group hover:border-primary/40 relative overflow-hidden",
                  !n.read && "border-primary/30 shadow-[0_0_15px_rgba(0,201,255,0.05)]"
                )}
              >
                {!n.read && <div className="absolute top-0 left-0 w-1 h-full bg-primary" />}
                
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0A0A0F] flex items-center justify-center border border-[#2A2A35]">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className={cn("font-bold text-sm text-white", !n.read && "text-primary")}>{n.title}</h3>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteNotification(n.id); }}
                        className="opacity-0 group-hover:opacity-100 text-[#444] hover:text-red-500 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#B0B0B8] leading-relaxed line-clamp-2">{n.message}</p>
                    <div className="flex items-center gap-2 mt-3 text-[9px] font-black uppercase tracking-widest text-[#444]">
                      <Clock className="w-3 h-3" />
                      {new Date(n.createdAt).toLocaleDateString()} at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="py-32 text-center bg-[#1A1A22] border border-dashed border-[#2A2A35] rounded-[40px] flex flex-col items-center">
            <div className="w-20 h-20 bg-[#0A0A0F] rounded-full flex items-center justify-center mb-6 border border-[#2A2A35]">
              <Bell className="w-8 h-8 text-[#2A2A35]" />
            </div>
            <h2 className="text-xl font-black text-white uppercase tracking-tighter">Your inbox is clear</h2>
            <p className="text-[#B0B0B8] text-sm mt-2 opacity-60">We'll notify you here when you receive messages or orders.</p>
            <Link href="/" className="mt-8">
              <Button className="neon-gradient px-10 h-14 font-black rounded-full shadow-2xl">CONTINUE BROWSING</Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
