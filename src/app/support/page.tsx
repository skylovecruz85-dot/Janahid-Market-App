
"use client";

import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui/card";
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { 
  HelpCircle, ShieldCheck, AlertTriangle, 
  MessageSquare, Smartphone, ShoppingBag,
  Info, ChevronRight, Mail, PhoneCall
} from "lucide-react";
import { Button } from "@/components/ui/button";

const faqs = [
  {
    question: "Is Janahid Market safe to use?",
    answer: "Yes, we prioritize safety above all. We use AI to detect fraudulent listings and offer identity verification for sellers. However, always meet in public places and never pay before seeing the item."
  },
  {
    question: "How do I pay for a PRO Seller account?",
    answer: "You can upgrade using MTN MoMo, Airtel Money, or PayPal directly from the Premium page. Upgrades take effect instantly once payment is confirmed."
  },
  {
    question: "What should I do if I get scammed?",
    answer: "Report the listing immediately using the flag icon on the product page. You should also contact your local police station and provide the seller's details."
  },
  {
    question: "Can I sell property and cars here?",
    answer: "Absolutely! We have dedicated categories for vehicles and property. For high-value items, we recommend sellers use the 'Verified Identity' badge to build trust."
  }
];

export default function SupportPage() {
  return (
    <div className="bg-[#0A0A0F] min-h-screen text-white font-headline">
      <Navbar />
      
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-16">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 neon-glow">
            <HelpCircle className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter mb-4">Support <span className="text-primary">Center</span></h1>
          <p className="text-[#B0B0B8] max-w-lg mx-auto font-medium">Everything you need to know about trading safely and efficiently on Janahid Market.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
           <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl hover:border-primary/50 transition-all group">
              <ShieldCheck className="w-8 h-8 text-secondary mb-4" />
              <h3 className="text-lg font-black uppercase tracking-tight mb-2">Safety Guide</h3>
              <p className="text-xs text-[#B0B0B8] leading-relaxed mb-6">Learn how to spot scams, secure your MoMo transactions, and stay safe during physical meetups.</p>
              <Button variant="ghost" className="p-0 text-primary font-bold text-[10px] uppercase tracking-widest group-hover:translate-x-2 transition-all">Read Guide <ChevronRight className="w-3 h-3 ml-1" /></Button>
           </Card>
           <Card className="p-8 bg-[#1A1A22] border-[#2A2A35] rounded-3xl hover:border-primary/50 transition-all group">
              <ShoppingBag className="w-8 h-8 text-primary mb-4" />
              <h3 className="text-lg font-black uppercase tracking-tight mb-2">Selling Tips</h3>
              <p className="text-xs text-[#B0B0B8] leading-relaxed mb-6">Master the art of high-speed selling. From AI optimization to cinematic videos, boost your shop performance.</p>
              <Button variant="ghost" className="p-0 text-primary font-bold text-[10px] uppercase tracking-widest group-hover:translate-x-2 transition-all">Selling Rules <ChevronRight className="w-3 h-3 ml-1" /></Button>
           </Card>
        </div>

        <div className="mb-20">
          <h2 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3">
             <Info className="w-5 h-5 text-primary" /> Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-[#2A2A35] bg-[#1A1A22] rounded-2xl px-6 overflow-hidden">
                <AccordionTrigger className="text-sm font-bold text-white hover:no-underline py-6">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-[#B0B0B8] text-sm leading-relaxed pb-6">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <Card className="p-12 text-center bg-primary/5 border border-dashed border-primary/20 rounded-[40px] relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-3xl" />
           <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">Still need help?</h2>
           <p className="text-[#B0B0B8] mb-8 max-w-sm mx-auto text-sm">Our support team is available 24/7 to assist with any marketplace disputes or technical issues.</p>
           <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Button className="neon-gradient text-white font-black px-10 h-14 rounded-xl flex gap-2">
                 <Mail className="w-4 h-4" /> EMAIL SUPPORT
              </Button>
              <Button variant="outline" className="border-[#2A2A35] text-[#B0B0B8] font-black px-10 h-14 rounded-xl flex gap-2">
                 <PhoneCall className="w-4 h-4" /> CALL KAMPALA HQ
              </Button>
           </div>
        </Card>
      </main>
    </div>
  );
}
