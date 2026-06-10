
"use client";

import { useState } from "react";
import { Bot, X, Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { askAdvisor } from "@/ai/flows/marketplace-advisor";
import { useUser } from "@/firebase";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function FloatingAIAdvisor() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string, links?: any[]}[]>([]);
  const { user } = useUser();

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() || loading) return;

    const userText = query;
    setQuery("");
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setLoading(true);

    try {
      const result = await askAdvisor({
        query: userText,
        userName: user?.displayName || undefined
      });
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: result.reply, 
        links: result.helpfulLinks 
      }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: "Sorry, I'm having trouble connecting to the network." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-24 md:bottom-6 right-6 z-[100]">
      {!isOpen ? (
        <Button 
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full neon-gradient shadow-2xl neon-glow flex items-center justify-center hover:scale-105 transition-all active:scale-95 border-[4px] border-[#0A0A0F]"
          title="Open AI Advisor"
        >
          <Bot className="w-7 h-7 text-white" />
        </Button>
      ) : (
        <Card className="w-[340px] h-[480px] bg-[#1A1A22] border-[#2A2A35] flex flex-col shadow-2xl rounded-[24px] overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-[#2A2A35] bg-[#0A0A0F] flex items-center justify-between">
            <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-lg neon-gradient flex items-center justify-center">
                 <Bot className="w-5 h-5 text-white" />
               </div>
               <div>
                 <h3 className="text-xs font-black uppercase tracking-widest text-white">AI Advisor</h3>
                 <div className="flex items-center gap-1.5">
                   <div className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                   <span className="text-[8px] font-black text-secondary uppercase">Online</span>
                 </div>
               </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-[#B0B0B8] hover:text-white rounded-full">
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
            {messages.length === 0 && (
              <div className="text-center py-10">
                <Sparkles className="w-10 h-10 text-primary mx-auto mb-4 opacity-20" />
                <p className="text-[10px] font-black uppercase tracking-widest text-[#B0B0B8] opacity-60">How can I help you today?</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                   {["How to pay?", "Is it safe?", "Pro features"].map((q) => (
                     <button 
                       key={q} 
                       onClick={() => { setQuery(q); }} 
                       className="px-3 py-1.5 bg-[#0A0A0F] border border-[#2A2A35] rounded-full text-[9px] font-bold text-[#B0B0B8] hover:text-primary hover:border-primary/40 transition-all"
                     >
                       {q}
                     </button>
                   ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cn(
                "flex flex-col gap-2",
                m.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "p-3 rounded-2xl text-xs leading-relaxed max-w-[85%]",
                  m.role === 'user' 
                    ? "bg-primary text-black font-bold rounded-tr-none" 
                    : "bg-[#0A0A0F] text-[#B0B0B8] border border-[#2A2A35] rounded-tl-none"
                )}>
                  {m.text}
                </div>
                {m.links && (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {m.links.map((l, idx) => (
                      <Link key={idx} href={l.href}>
                        <Button variant="outline" size="sm" className="h-7 px-3 text-[9px] font-black uppercase border-primary/20 text-primary hover:bg-primary/5 rounded-full">
                          {l.label}
                        </Button>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-[#444]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-[9px] font-black uppercase tracking-widest">Thinking...</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-[#2A2A35] bg-[#0A0A0F]">
            <div className="relative flex items-center gap-2">
              <Input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask me anything..."
                className="bg-[#1A1A22] border-[#2A2A35] text-white text-xs h-10 rounded-xl focus-visible:ring-primary/40 pr-10"
              />
              <button 
                type="submit" 
                className="absolute right-2 text-primary hover:scale-110 transition-transform disabled:opacity-30"
                disabled={loading || !query.trim()}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
