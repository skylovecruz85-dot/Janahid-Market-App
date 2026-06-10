
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, Mail, Lock, User, Eye, EyeOff, 
  ArrowRight, AlertCircle, Sparkles, ShieldCheck
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AuthPage() {
  const auth = useAuth();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [authError, setAuthError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({ 
    username: '', 
    email: '', 
    password: ''
  });

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setLoading(true);
    setAuthError(null);

    try {
      if (mode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        if (userCredential.user) {
          await updateProfile(userCredential.user, {
            displayName: formData.username
          });
          
          toast({
            title: "Welcome to Janahid!",
            description: "Your account has been created successfully.",
          });
          router.push('/');
        }
      } else {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
        toast({
          title: "Welcome Back",
          description: "Successfully signed in.",
        });
        router.push('/');
      }
    } catch (error: any) {
      console.error("Auth error:", error.code);
      let message = "An unexpected error occurred.";
      
      if (error.code === 'auth/invalid-credential') {
        message = "Invalid email or password. Please check your credentials.";
      } else if (error.code === 'auth/email-already-in-use') {
        message = "This email is already registered. Try signing in.";
      } else if (error.code === 'auth/weak-password') {
        message = "Password should be at least 6 characters.";
      }

      setAuthError(message);
      toast({
        title: "Authentication Failed",
        description: message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = async () => {
    if (!auth) return;
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, "demo@janahid.com", "password123");
      router.push('/');
    } catch (err) {
      // If demo account doesn't exist, create it
      try {
        const cred = await createUserWithEmailAndPassword(auth, "demo@janahid.com", "password123");
        await updateProfile(cred.user, { displayName: "Janahid Demo User" });
        router.push('/');
      } catch (e) {
        setAuthError("Demo access currently unavailable.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#B0B0B8]">Securing Session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-[#1A1A22] border-[#2A2A35] p-8 shadow-2xl rounded-[24px]">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 neon-gradient rounded-[16px] flex items-center justify-center neon-glow">
             <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white uppercase tracking-tighter">
            {mode === 'signin' ? 'WELCOME BACK' : 'JANAHID REGISTRATION'}
          </h1>
          <p className="text-[10px] text-[#B0B0B8] mt-2 uppercase tracking-[2px] font-bold opacity-60">Fast high-speed AI Marketplace</p>
        </div>

        {authError && (
          <Alert variant="destructive" className="mb-6 bg-destructive/10 border-destructive/20">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{authError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1">
              <Label className="text-white text-xs font-bold uppercase">Username</Label>
              <div className="relative">
                <Input 
                  type="text" 
                  placeholder="Your Name"
                  className="bg-[#0A0A0F] border-[#2A2A35] text-white pl-10 h-12 rounded-[12px]"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  required={mode === 'signup'}
                />
                <User className="w-4 h-4 text-[#B0B0B8] absolute left-3.5 top-4" />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-white text-xs font-bold uppercase">Email Address</Label>
            <div className="relative">
              <Input 
                type="email" 
                placeholder="email@example.com"
                className="bg-[#0A0A0F] border-[#2A2A35] text-white pl-10 h-12 rounded-[12px]"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
              />
              <Mail className="w-4 h-4 text-[#B0B0B8] absolute left-3.5 top-4" />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-white text-xs font-bold uppercase">Password</Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••"
                className="bg-[#0A0A0F] border-[#2A2A35] text-white pl-10 pr-10 h-12 rounded-[12px]"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
              />
              <Lock className="w-4 h-4 text-[#B0B0B8] absolute left-3.5 top-4" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-4 text-[#B0B0B8] hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button 
            className="w-full neon-gradient text-white h-14 font-bold text-lg rounded-[14px] neon-glow mt-6 uppercase tracking-widest"
            disabled={loading}
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (mode === 'signin' ? 'SIGN IN' : 'GET STARTED')}
          </Button>

          <div className="grid grid-cols-2 gap-3 mt-4">
             <Button 
               type="button"
               variant="outline" 
               onClick={handleDemoAccess}
               className="border-primary/20 text-primary font-black uppercase text-[9px] h-10 rounded-xl"
             >
               <Sparkles className="w-3 h-3 mr-2" /> ONE-TAP DEMO
             </Button>
             <Button 
               type="button"
               variant="outline" 
               onClick={() => router.push('/')}
               className="border-[#2A2A35] text-[#B0B0B8] font-black uppercase text-[9px] h-10 rounded-xl"
             >
               CONTINUE GUEST
             </Button>
          </div>

          <div className="mt-8 text-center">
            <button 
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setAuthError(null);
              }}
              className="text-xs font-bold text-[#B0B0B8] uppercase tracking-widest hover:text-primary transition-colors flex items-center justify-center gap-2 mx-auto"
            >
              {mode === 'signin' ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
