
"use client";

import { useState, useMemo, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Send, Phone, MoreVertical, 
  CheckCheck, ChevronLeft, 
  Smile, Loader2, Info, Banknote,
  Check, X, Sparkles, BrainCircuit,
  MessageCircle, Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp, where, updateDoc, doc, limit } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { suggestChatReply } from "@/ai/flows/chat-assistant";

type Message = {
  id: string;
  text: string;
  senderId: string;
  timestamp: any;
  type?: 'text' | 'offer' | 'system';
  amount?: number;
  status?: 'pending' | 'accepted' | 'declined';
};

export default function ChatPage() {
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const { user, loading: authLoading } = useUser();
  const userId = user?.uid;
  
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isProcessingOffer, setIsProcessingOffer] = useState<string | null>(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Protect route
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const chatsQuery = useMemo(() => {
    if (!db || !userId) return null;
    return query(
      collection(db, "chats"),
      where("participants", "array-contains", userId)
    );
  }, [db, userId]);

  const { data: chatsData, loading: chatsLoading } = useCollection(chatsQuery);

  const messagesQuery = useMemo(() => {
    if (!db || !activeChatId) return null;
    return query(
      collection(db, "chats", activeChatId, "messages"),
      orderBy("timestamp", "asc")
    );
  }, [db, activeChatId]);

  const { data: messages, loading: messagesLoading } = useCollection<Message>(messagesQuery);

  const activeChat = useMemo(() => {
    return chatsData?.find((c: any) => c.id === activeChatId);
  }, [chatsData, activeChatId]);

  const productRef = useMemo(() => {
    if (!db || !activeChat?.productId) return null;
    return doc(db, "products", activeChat.productId);
  }, [db, activeChat?.productId]);

  const { data: product } = useDoc(productRef);

  // Simulate typing status
  useEffect(() => {
    if (inputText.length > 0) {
      setIsTyping(true);
      const timer = setTimeout(() => setIsTyping(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [inputText]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!db || !inputText.trim() || !activeChatId || !userId || !activeChat) return;

    const messageText = inputText;
    setInputText("");

    await addDoc(collection(db, "chats", activeChatId, "messages"), {
      text: messageText,
      senderId: userId,
      timestamp: serverTimestamp(),
      type: 'text'
    });

    await updateDoc(doc(db, "chats", activeChatId), {
      lastMessage: messageText,
      updatedAt: serverTimestamp()
    });

    const recipientId = activeChat.participants.find((p: string) => p !== userId);
    if (recipientId) {
      await addDoc(collection(db, "users", recipientId, "notifications"), {
        title: "New Message",
        message: messageText.substring(0, 50),
        read: false,
        type: "message",
        createdAt: new Date().toISOString()
      });
    }
  };

  const handleAISuggest = async () => {
    if (!messages || messages.length === 0 || !product) {
       toast({ title: "No context", description: "The AI needs messages to suggest a reply." });
       return;
    }
    
    setIsSuggesting(true);
    try {
      const result = await suggestChatReply({
        productTitle: product.title,
        productPrice: product.price,
        chatHistory: messages.slice(-5).map(m => ({
          senderId: m.senderId === userId ? 'You' : 'Buyer',
          text: m.text
        }))
      });
      setInputText(result.suggestedReply);
      toast({ title: "AI Suggestion Ready", description: `Tone: ${result.tone}` });
    } catch (err) {
      toast({ title: "AI Error", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  if (authLoading) return <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="bg-[#0A0A0F] min-h-screen flex flex-col font-headline">
      <Navbar />
      
      <main className="flex-1 flex overflow-hidden">
        <div className="container mx-auto px-4 py-6 flex-1 flex gap-4 overflow-hidden h-[calc(100vh-160px)] md:h-[calc(100vh-100px)]">
          
          <Card className={cn(
            "w-full max-w-[340px] glass-card md:flex flex-col border-[#2A2A35] shadow-2xl overflow-hidden rounded-3xl p-0",
            activeChatId ? "hidden md:flex" : "flex"
          )}>
            <div className="p-6 border-b border-[#2A2A35] bg-[#1A1A22]/40">
              <h2 className="text-sm font-black uppercase tracking-[3px] text-white">Inbox</h2>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar">
              {chatsLoading ? (
                <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
              ) : chatsData?.length ? chatsData.map((chat: any) => (
                <div 
                  key={chat.id} 
                  onClick={() => setActiveChatId(chat.id)}
                  className={cn(
                    "p-5 flex gap-4 cursor-pointer transition-all border-b border-[#2A2A35] items-center",
                    activeChatId === chat.id ? 'bg-primary/10' : 'hover:bg-white/5'
                  )}
                >
                  <div className="w-14 h-14 rounded-2xl neon-gradient flex items-center justify-center text-white font-black text-xl shrink-0 shadow-lg">
                    {chat.productTitle?.charAt(0) || "U"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-black text-white truncate mb-1">{chat.productTitle || "Market Inquiry"}</div>
                    <div className="text-[11px] text-[#B0B0B8] truncate font-medium uppercase tracking-tight">
                      {chat.lastMessage || "No messages yet"}
                    </div>
                  </div>
                  {activeChatId !== chat.id && (
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                </div>
              )) : (
                <div className="p-12 text-center text-[#B0B0B8] opacity-50 space-y-4">
                   <MessageCircle className="w-12 h-12 mx-auto" />
                   <p className="text-[10px] font-black uppercase tracking-widest">No Active Conversations</p>
                </div>
              )}
            </div>
          </Card>

          <Card className={cn(
            "flex-1 flex flex-col glass-card border-[#2A2A35] shadow-2xl overflow-hidden rounded-[40px] p-0",
            !activeChatId ? "hidden md:flex items-center justify-center text-[#B0B0B8] opacity-30" : "flex"
          )}>
            {!activeChatId ? (
              <div className="text-center p-12">
                <div className="w-24 h-24 rounded-full bg-[#1A1A22] flex items-center justify-center mx-auto mb-6 border border-[#2A2A35] shadow-inner">
                  <Zap className="w-10 h-10 text-[#2A2A35]" />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Start Negotiation</h3>
                <p className="text-sm font-medium mt-2">Select a buyer or seller to close the deal.</p>
              </div>
            ) : (
              <>
                <div className="p-6 border-b border-[#2A2A35] flex items-center justify-between bg-[#1A1A22]/80 backdrop-blur-2xl">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setActiveChatId(null)}
                      className="w-12 h-12 rounded-2xl neon-gradient flex items-center justify-center text-white font-black md:hidden active:scale-90 transition-transform"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <div className="hidden md:block w-12 h-12 rounded-2xl neon-gradient flex items-center justify-center text-white font-black">
                      {activeChat?.productTitle?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-black text-lg text-white truncate max-w-[200px]">{activeChat?.productTitle}</div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                        <span className="text-[9px] text-secondary font-black tracking-widest uppercase">Live Session</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/10 rounded-xl h-12 w-12">
                      <Phone className="w-5 h-5" />
                    </Button>
                    <MoreVertical className="w-5 h-5 text-[#B0B0B8]" />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 no-scrollbar bg-[#0A0A0F]/10">
                  {messagesLoading ? (
                    <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
                  ) : messages && messages.length > 0 ? messages.map((msg) => (
                    <div 
                      key={msg.id}
                      className={cn(
                        "group flex gap-3 items-end max-w-[85%]",
                        msg.senderId === userId ? "self-end flex-row-reverse" : "self-start",
                        msg.senderId === 'system' && "self-center max-w-[100%]"
                      )}
                    >
                      <div className={cn(
                        "p-4 rounded-2xl text-sm transition-all border shadow-xl relative",
                        msg.senderId === userId 
                          ? "neon-gradient text-white border-transparent rounded-tr-none" 
                          : msg.senderId === 'system'
                          ? "bg-transparent border-primary/20 text-primary uppercase text-[9px] font-black tracking-widest text-center py-2"
                          : "bg-[#1A1A22] text-white border-[#2A2A35] rounded-tl-none",
                        msg.type === 'offer' && "border-secondary/50 bg-secondary/10"
                      )}>
                        {msg.type === 'offer' ? (
                           <div className="space-y-4">
                             <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                               <Banknote className="w-4 h-4 text-secondary" />
                               <span className="text-[9px] font-black uppercase tracking-widest text-secondary">Price Proposal</span>
                             </div>
                             <p className="text-xl font-black text-secondary leading-none">
                               {msg.text}
                             </p>
                             {msg.senderId !== userId && !msg.status && (
                               <div className="flex gap-2">
                                 <Button size="sm" className="flex-1 h-9 bg-secondary text-black font-black uppercase text-[10px] rounded-xl">ACCEPT</Button>
                                 <Button size="sm" variant="outline" className="flex-1 h-9 border-red-500/20 text-red-500 hover:bg-red-500/10 font-black uppercase text-[10px] rounded-xl">DECLINE</Button>
                               </div>
                             )}
                           </div>
                        ) : (
                          <p className="leading-relaxed font-bold">{msg.text}</p>
                        )}

                        {msg.senderId !== 'system' && (
                          <div className={cn(
                            "text-[8px] mt-2 flex items-center gap-1 font-black uppercase tracking-widest",
                            msg.senderId === userId ? "text-white/60 justify-end" : "text-[#444] justify-start"
                          )}>
                            {msg.timestamp?.toDate() ? new Date(msg.timestamp.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '...'} 
                            {msg.senderId === userId && <CheckCheck className="w-3 h-3 text-white" />}
                          </div>
                        )}
                      </div>
                    </div>
                  )) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-[#B0B0B8] opacity-30">
                      <MessageCircle className="w-16 h-16 mb-4" />
                      <p className="text-[10px] font-black uppercase tracking-widest">Say hello to start the deal</p>
                    </div>
                  )}
                  {isTyping && (
                    <div className="self-start bg-[#1A1A22] border border-[#2A2A35] p-3 rounded-2xl rounded-tl-none flex gap-1">
                       <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" />
                       <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce delay-75" />
                       <div className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce delay-150" />
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="p-6 border-t border-[#2A2A35] bg-[#1A1A22]/80 backdrop-blur-2xl">
                  <div className="flex flex-col gap-4">
                    <div className="flex justify-end">
                      <Button 
                        type="button"
                        onClick={handleAISuggest}
                        disabled={isSuggesting}
                        variant="outline" 
                        className="h-10 border-primary/20 text-primary font-black uppercase tracking-widest text-[10px] rounded-2xl px-6 bg-primary/5 hover:bg-primary/10 shadow-lg"
                      >
                        {isSuggesting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <BrainCircuit className="w-4 h-4 mr-2" />}
                        AI ASSISTANT
                      </Button>
                    </div>
                    <div className="flex items-center gap-3 bg-[#0A0A0F] p-2 rounded-2xl border border-[#2A2A35] shadow-inner">
                      <Button type="button" variant="ghost" size="icon" className="text-[#B0B0B8] h-10 w-10">
                        <Smile className="w-5 h-5" />
                      </Button>
                      <Input 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Type your message..." 
                        className="border-none bg-transparent focus-visible:ring-0 placeholder:text-[#B0B0B8]/60 h-10 text-white font-bold" 
                      />
                      <Button type="submit" className="neon-gradient hover:opacity-90 rounded-xl h-12 w-12 flex items-center justify-center p-0 shadow-lg active:scale-90 transition-transform">
                        <Send className="w-5 h-5 text-white" />
                      </Button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
