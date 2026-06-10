
"use client";

import { useState, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

interface VoiceSearchProps {
  onResult: (text: string) => void;
  className?: string;
}

export function VoiceSearch({ onResult, className }: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const { toast } = useToast();
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        onResult(transcript);
        setIsListening(false);
        toast({ title: "Found it!", description: `Searching for: ${transcript}` });
      };

      rec.onerror = (event: any) => {
        console.error("Speech Recognition Error", event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast({ title: "Microphone Blocked", description: "Please enable mic access in your browser settings.", variant: "destructive" });
        } else {
          toast({ title: "Voice Search Error", description: "Could not understand audio. Try typing instead.", variant: "destructive" });
        }
      };

      rec.onend = () => setIsListening(false);

      setRecognition(rec);
    }
  }, [onResult, toast]);

  const toggleListening = () => {
    if (!recognition) {
      toast({ title: "Not Supported", description: "Your browser does not support voice search.", variant: "destructive" });
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      setIsListening(true);
      recognition.start();
      toast({ 
        title: "Voice Assistant Active", 
        description: "I'm listening... Tell me what you're looking for.",
      });
    }
  };

  return (
    <Button 
      type="button" 
      variant="ghost" 
      size="icon" 
      onClick={toggleListening}
      className={cn(
        "w-10 h-10 transition-all rounded-full border border-transparent",
        isListening 
          ? "bg-red-500/20 text-red-500 animate-pulse border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.3)]" 
          : "text-[#B0B0B8] hover:text-primary hover:bg-white/5",
        className
      )}
      title="Voice Option"
    >
      {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
    </Button>
  );
}
