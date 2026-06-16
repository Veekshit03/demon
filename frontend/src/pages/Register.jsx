import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import GoogleAuthButton from "@/components/GoogleAuthButton";

export default function Register() {
  const { registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await registerWithEmail(email, password, name);
      toast.success("Account created");
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Sign up failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <Link to="/" className="text-overline">← Back</Link>
          <div>
            <h1 className="font-display text-3xl">Create account</h1>
            <p className="text-muted-foreground text-sm mt-1">Triage, book and chat — for people and animals.</p>
          </div>
          <GoogleAuthButton label="Continue with Google" />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px bg-border flex-1" /> or with email <div className="h-px bg-border flex-1" />
          </div>
          <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" required value={name} onChange={(e)=>setName(e.target.value)} data-testid="register-name-input" /></div>
          <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} data-testid="register-email-input" /></div>
          <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" minLength={6} required value={password} onChange={(e)=>setPassword(e.target.value)} data-testid="register-password-input" /></div>
          <Button type="submit" disabled={busy} className="w-full h-11" data-testid="register-submit-btn">{busy ? "Creating…" : "Create account"}</Button>
          <div className="text-sm text-muted-foreground text-center">
            Already have an account? <Link to="/login" className="text-accent hover:underline">Sign in</Link>
          </div>
        </form>
      </div>
      <div className="hidden lg:block relative">
        <img alt="" src="https://images.unsplash.com/photo-1639374937078-886e07d66ca3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzB8MHwxfHNlYXJjaHwxfHxnb2xkZW4lMjByZXRyaWV2ZXIlMjBkb2clMjBvdXRkb29yc3xlbnwwfHx8fDE3ODE1NzYyNjh8MA&ixlib=rb-4.1.0&q=85" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary/40" />
        <div className="absolute bottom-12 left-12 right-12 text-primary-foreground">
          <div className="font-display text-4xl tracking-tight mb-3">Care that follows you & your companions.</div>
        </div>
      </div>
    </div>
  );
}
