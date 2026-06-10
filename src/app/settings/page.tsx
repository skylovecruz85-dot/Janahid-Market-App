
"use client";

import { useEffect, useState, useMemo } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  LogOut, MapPin, CreditCard, ShoppingBag, 
  Moon, TrendingUp, Users, Diamond, Smile, 
  BarChart3, PhoneCall, ShieldCheck, Mail, 
  Phone, BellRing, Trash2, Search as SearchIcon,
  Loader2, Camera, Store, Image as ImageIcon,
  Languages, Package, Wallet, Plus, Zap,
  ShieldAlert, HelpCircle, FileText, Bell,
  ArrowRight
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useFirestore, useAuth, useDoc, useUser, useCollection } from "@/firebase";
import { doc, setDoc, deleteDoc, collection } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const db = useFirestore();
  const auth = useAuth();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  
  const userId = user?.uid;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const userRef = useMemo(() => {
    if (!db || !userId) return null;
    return doc(db, "users", userId);
  }, [db, userId]);

  const { data: userProfile, loading: profileLoading } = useDoc(userRef);

  const alertsQuery = useMemo(() => {
    if (!db || !userId) return null;
    return collection(db, "users", userId, "alerts");
  }, [db, userId]);

  const { data: alerts } = useCollection(alertsQuery);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  
  const [editFormData, setEditFormData] = useState({
    displayName: "",
    shopName: "",
    bio: "",
    phoneNumber: "",
    location: "Kampala, Uganda"
  });

  useEffect(() => {
    setMounted(true);
    if (userProfile) {
      setEditFormData({
        displayName: userProfile.displayName || user?.displayName || "Janahid User",
        shopName: userProfile.shopName || "",
        bio: userProfile.bio || "",
        phoneNumber: userProfile.phoneNumber || "",
        location: userProfile.location || "Kampala, Uganda"
      });
    }
  }, [userProfile, user]);

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      toast({ title: "Signed Out" });
      router.push("/");
    } catch (err) {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !userId) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, "users", userId), editFormData, { merge: true });
      toast({ title: "Profile Updated" });
      setIsEditDialogOpen(false);
    } catch (err) {
      toast({ title: "Update Failed", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAlert = async (id: string) => {
    if (!db || !userId) return;
    try {
      await deleteDoc(doc(db, "users", userId, "alerts", id));
      toast({ title: "Alert Removed" });
    } catch (err) {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  const startVerification = async () => {
    setIsVerifying(true);
    // Simulate ID verification
    setTimeout(async () => {
      if (!db || !userId) return;
      await setDoc(doc(db, "users", userId), { isIdentityVerified: true }, { merge: true });
      toast({ title: "Identity Verified!", description: "You now have the blue verification shield." });
      setIsVerifying(false);
    }, 2000);
  };

  if (!mounted || authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-5xl pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-10 bg-[#1A1A22] border-[#2A2A35] rounded-[32px] flex flex-col items-center text-center shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-24 neon-gradient opacity-10" />
              <div className="relative group mb-6 z-10">
                <div className="w-28 h-28 rounded-[24px] neon-gradient p-1.5 neon-glow shadow-2xl overflow-hidden">
                  <div className="w-full h-full rounded-[20px] bg-[#1A1A22] flex items-center justify-center text-4xl font-black relative overflow-hidden">
                    {userProfile?.photoURL ? (<img src={userProfile.photoURL} alt="Profile" className="w-full h-full object-cover" />) : (userProfile?.displayName?.charAt(0) || user?.displayName?.charAt(0) || "J")}
                  </div>
                </div>
                {userProfile?.isIdentityVerified && (
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-500 rounded-full border-4 border-[#1A1A22] flex items-center justify-center shadow-lg">
                    <ShieldCheck className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-black uppercase tracking-tighter relative z-10">{userProfile?.shopName || userProfile?.displayName || "Janahid User"}</h2>
              
              {!userProfile?.isIdentityVerified && (
                <Button 
                  onClick={startVerification} 
                  disabled={isVerifying}
                  className="mt-4 h-8 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[9px] font-black uppercase tracking-widest px-4 rounded-full"
                >
                  {isVerifying ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <ShieldCheck className="w-3 h-3 mr-2" />} VERIFY IDENTITY
                </Button>
              )}

              <div className="w-full mt-10 space-y-5 text-left relative z-10">
                <div className="flex items-center gap-4 text-xs font-bold tracking-wider"><div className="w-8 h-8 rounded-lg bg-[#0A0A0F] flex items-center justify-center text-primary border border-[#2A2A35]"><Mail className="w-4 h-4" /></div><span className="text-[#B0B0B8] truncate max-w-[150px]">{user?.email}</span></div>
                <div className="flex items-center gap-4 text-xs font-bold tracking-wider"><div className="w-8 h-8 rounded-lg bg-[#0A0A0F] flex items-center justify-center text-primary border border-[#2A2A35]"><MapPin className="w-4 h-4" /></div><span className="text-[#B0B0B8]">{userProfile?.location || "Kampala, Uganda"}</span></div>
              </div>
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogTrigger asChild><Button variant="outline" className="w-full mt-10 border-[#2A2A35] font-black uppercase tracking-widest h-12 rounded-2xl">EDIT BRAND DATA</Button></DialogTrigger>
                <DialogContent className="bg-[#1A1A22] border-[#2A2A35] text-white max-w-lg"><DialogHeader><DialogTitle className="text-xl font-black uppercase tracking-tighter">Edit Brand Profile</DialogTitle></DialogHeader><form onSubmit={handleUpdateProfile} className="space-y-4 py-4"><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-[10px] uppercase text-[#B0B0B8]">Full Name</Label><Input value={editFormData.displayName} onChange={(e) => setEditFormData({...editFormData, displayName: e.target.value})} className="bg-[#0A0A0F] border-[#2A2A35] text-white rounded-xl" /></div><div className="space-y-2"><Label className="text-[10px] uppercase text-primary">Shop Name</Label><Input value={editFormData.shopName} onChange={(e) => setEditFormData({...editFormData, shopName: e.target.value})} className="bg-[#0A0A0F] border-primary/20 text-white rounded-xl" /></div></div><div className="space-y-2"><Label className="text-[10px] uppercase text-[#B0B0B8]">Bio</Label><Textarea value={editFormData.bio} onChange={(e) => setEditFormData({...editFormData, bio: e.target.value})} className="bg-[#0A0A0F] border-[#2A2A35] text-white rounded-xl" /></div><DialogFooter className="pt-6"><Button type="submit" className="w-full neon-gradient text-white font-black h-12 rounded-xl" disabled={isSaving}>{isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : "SAVE CHANGES"}</Button></DialogFooter></form></DialogContent>
              </Dialog>
            </Card>

            <Card className="p-6 bg-primary/5 border border-dashed border-primary/20 rounded-[24px]">
               <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 flex items-center gap-2">
                 <HelpCircle className="w-4 h-4" /> Need Help?
               </h3>
               <p className="text-[10px] text-[#B0B0B8] mb-4">Read our guide on how to stay safe while trading.</p>
               <Link href="/support">
                 <Button variant="outline" className="w-full h-10 text-[9px] font-black uppercase tracking-widest border-primary/20 text-primary">VIEW SUPPORT CENTER</Button>
               </Link>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-10">
            <div>
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xs font-black uppercase tracking-[5px] text-[#B0B0B8]">Quick Actions</h3>
                <div className="flex items-center gap-4 px-6 py-3 bg-[#1A1A22] rounded-full border border-[#2A2A35]">
                  <Moon className="w-4 h-4 text-primary" /><span className="text-[10px] font-black uppercase tracking-widest">Dark View</span>
                  <Switch 
                    checked={theme === 'dark'} 
                    onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                 <Link href="/seller/dashboard" className="p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl flex flex-col items-center justify-center gap-4 text-center transition-all hover:border-primary/50 group h-[130px]">
                    <ShoppingBag className="w-7 h-7 text-[#B0B0B8] group-hover:text-primary transition-all group-hover:scale-110" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">My Ads</span>
                 </Link>
                 <Link href="/orders" className="p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl flex flex-col items-center justify-center gap-4 text-center transition-all hover:border-primary/50 group h-[130px]">
                    <Package className="w-7 h-7 text-[#B0B0B8] group-hover:text-primary transition-all group-hover:scale-110" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">My Orders</span>
                 </Link>
                 <Link href="/premium" className="p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl flex flex-col items-center justify-center gap-4 text-center transition-all hover:border-primary/50 group h-[130px]">
                    <Diamond className="w-7 h-7 text-[#B0B0B8] group-hover:text-primary transition-all group-hover:scale-110" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Premium</span>
                 </Link>
                 <Link href="/notifications" className="p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl flex flex-col items-center justify-center gap-4 text-center transition-all hover:border-primary/50 group h-[130px]">
                    <BellRing className="w-7 h-7 text-[#B0B0B8] group-hover:text-primary transition-all group-hover:scale-110" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Alerts</span>
                 </Link>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                 <h3 className="text-[10px] font-black uppercase tracking-[5px] text-[#B0B0B8]">My Search Hooks</h3>
                 <Badge variant="outline" className="border-primary/20 text-primary uppercase text-[8px] font-black">{alerts?.length || 0} ACTIVE</Badge>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {alerts && alerts.length > 0 ? alerts.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between p-4 bg-[#1A1A22] border border-[#2A2A35] rounded-xl group hover:border-primary/30 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <SearchIcon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-white uppercase tracking-widest">&quot;{a.query}&quot;</div>
                        <div className="text-[9px] text-[#B0B0B8] uppercase font-bold">Notifying of new results</div>
                      </div>
                    </div>
                    <button onClick={() => deleteAlert(a.id)} className="text-[#444] hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )) : (
                  <div className="p-10 border border-dashed border-[#2A2A35] rounded-2xl text-center opacity-30">
                    <Bell className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest">No active hooks</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
               <h3 className="text-[10px] font-black uppercase tracking-[5px] text-[#B0B0B8]">Safety & Legal</h3>
               <div className="grid grid-cols-1 gap-3">
                 <Link href="/support" className="flex items-center justify-between p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl hover:border-primary/30 transition-all">
                    <div className="flex items-center gap-4">
                       <FileText className="w-5 h-5 text-primary" />
                       <span className="text-sm font-bold">Terms of Service</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#444]" />
                 </Link>
                 <Link href="/support" className="flex items-center justify-between p-6 bg-[#1A1A22] border border-[#2A2A35] rounded-2xl hover:border-primary/30 transition-all">
                    <div className="flex items-center gap-4">
                       <ShieldAlert className="w-5 h-5 text-yellow-500" />
                       <span className="text-sm font-bold">Scam Prevention Guide</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#444]" />
                 </Link>
               </div>
            </div>

            <Button variant="ghost" onClick={handleSignOut} className="w-full py-10 text-red-500 hover:bg-red-500/10 font-black flex gap-3 rounded-[24px] border border-dashed border-red-500/20 active:scale-95 transition-all uppercase tracking-[3px] text-xs"><LogOut className="w-6 h-6" /> TERMINATE SESSION</Button>
          </div>
        </div>
      </main>
    </div>
  );
}
