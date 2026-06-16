import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import GoogleAuthButton from "@/components/GoogleAuthButton";

export default function Login() {
  const { loginWithEmail } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await loginWithEmail(email, password);
      toast.success("Welcome back");
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Sign in failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:block relative">
        <img alt="" src="https://images.unsplash.com/photo-1743657166981-8d8e11d03c3e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2ODl8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMG1lZGljYWwlMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc4MTU3NjI2OHww&ixlib=rb-4.1.0&q=85" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary/50" />
        <div className="absolute bottom-12 left-12 right-12 text-primary-foreground">
          <div className="font-display text-4xl tracking-tight mb-3">Welcome back to MediVet Care</div>
          <div className="opacity-80 max-w-sm">Triage, book, and consult — for humans and animals.</div>
        </div>
      </div>
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <Link to="/" className="text-overline">← Back</Link>
          <div>
            <h1 className="font-display text-3xl">Sign in</h1>
            <p className="text-muted-foreground text-sm mt-1">Continue your care journey.</p>
          </div>
          <GoogleAuthButton label="Continue with Google" />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px bg-border flex-1" /> or with email <div className="h-px bg-border flex-1" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} data-testid="login-email-input" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} data-testid="login-password-input" />
          </div>
          <Button type="submit" disabled={busy} className="w-full h-11" data-testid="login-submit-btn">{busy ? "Signing in…" : "Sign in"}</Button>
          <div className="text-sm text-muted-foreground text-center">
            New here? <Link to="/register" className="text-accent hover:underline">Create an account</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
