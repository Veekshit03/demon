import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Stethoscope, PawPrint, Activity, MapPin, MessageCircle, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const HUMAN_IMG = "https://images.unsplash.com/photo-1758691462878-6edc3d3da1be?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHwzfHxkb2N0b3IlMjBwYXRpZW50JTIwc21pbGluZyUyMGNsaW5pY3xlbnwwfHx8fDE3ODE1NzYyNjN8MA&ixlib=rb-4.1.0&q=85";
const VET_IMG = "https://images.unsplash.com/photo-1644675272883-0c4d582528d8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHw0fHx2ZXRlcmluYXJpYW4lMjBkb2clMjBzbWlsaW5nfGVufDB8fHx8MTc4MTU3NjI2M3ww&ixlib=rb-4.1.0&q=85";

const features = [
  { icon: Activity, title: "AI Symptom Triage", desc: "Describe what you feel — we map it to likely conditions, severity & next steps." },
  { icon: Stethoscope, title: "Specialist Matching", desc: "From dentist to cardiologist or vet surgeon — get the right doctor instantly." },
  { icon: MapPin, title: "Nearby Care", desc: "Hospitals, vet clinics, pharmacies, labs and scan centers on one live map." },
  { icon: MessageCircle, title: "AI Chat Assistant", desc: "Streaming, contextual help for symptoms, first-aid & follow-ups." },
  { icon: ShieldAlert, title: "Emergency Detection", desc: "Critical signals trigger an emergency banner with the closest ER." },
  { icon: Sparkles, title: "Records & Reminders", desc: "Appointments, prescriptions, vaccinations & analyses — all in one dashboard." },
];

export default function Landing() {
  const [mode, setMode] = useState("human");

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/70 border-b border-border">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground grid place-items-center font-display font-bold">M</div>
            <div className="font-display text-xl tracking-tight">MediVet <span className="text-accent">Care</span></div>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <a href="#features" className="hover:text-accent transition-colors">Features</a>
            <a href="#dual" className="hover:text-accent transition-colors">Human & Vet</a>
            <a href="#safety" className="hover:text-accent transition-colors">Safety</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login"><Button variant="ghost" data-testid="nav-login-btn">Sign in</Button></Link>
            <Link to="/register"><Button data-testid="nav-register-btn">Get started</Button></Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 pt-16 pb-24 md:pt-24 md:pb-32 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="text-overline mb-6">AI healthcare · for people & pets</div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-none font-medium mb-6">
            One platform for <span className="text-accent">human</span> & <span className="text-accent">animal</span> care.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-xl mb-8 leading-relaxed">
            MediVet Care triages symptoms with AI, recommends the right specialist, books appointments and
            surfaces nearby hospitals, vet clinics, pharmacies and labs — for you and your animals.
          </p>

          <div className="inline-flex p-1 rounded-lg bg-muted border border-border w-fit mb-8" data-testid="hero-mode-toggle">
            <button
              data-testid="hero-human-toggle"
              onClick={() => setMode("human")}
              className={`px-5 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${mode==="human" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            ><Stethoscope className="h-4 w-4" /> Human</button>
            <button
              data-testid="hero-vet-toggle"
              onClick={() => setMode("vet")}
              className={`px-5 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${mode==="vet" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            ><PawPrint className="h-4 w-4" /> Veterinary</button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link to="/register"><Button size="lg" className="rounded-lg px-7 h-12" data-testid="hero-cta-start">Start free triage <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
            <Link to="/login"><Button size="lg" variant="ghost" className="h-12" data-testid="hero-cta-signin">I already have an account</Button></Link>
          </div>

          <div className="mt-10 text-xs text-muted-foreground max-w-md leading-relaxed">
            This analysis is for informational purposes only and is not a substitute for professional medical or veterinary advice.
          </div>
        </div>

        <div className="lg:col-span-5 relative">
          <div className="relative h-[420px] md:h-[540px] rounded-2xl overflow-hidden border border-border">
            <img src={mode==="human" ? HUMAN_IMG : VET_IMG} alt="" className="w-full h-full object-cover transition-opacity duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/40 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-primary-foreground">
              <div className="text-overline mb-2 text-white/80">Now in focus</div>
              <div className="font-display text-2xl">{mode==="human" ? "Care that listens." : "Calm care for every paw, hoof & feather."}</div>
            </div>
          </div>
          <div className="absolute -bottom-6 -left-6 bg-card border border-border rounded-xl p-4 shadow-sm hidden md:block">
            <div className="text-overline">Severity engine</div>
            <div className="font-display text-lg mt-1">Emergency-aware triage</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="bg-muted/40 border-y border-border py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16">
            <div className="md:col-span-5">
              <div className="text-overline mb-4">What's inside</div>
              <h2 className="font-display text-3xl md:text-4xl tracking-tight leading-tight">A full healthcare ecosystem — for humans and animals.</h2>
            </div>
            <p className="md:col-span-6 md:col-start-7 text-muted-foreground leading-relaxed self-end">
              Built on Claude-grade AI reasoning. Designed for trust, calmness and accessibility — with safety
              disclaimers, emergency escalation and never a substitute for a licensed professional.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="bg-card border border-border rounded-xl p-6 hover:-translate-y-1 transition-transform duration-300" data-testid={`feature-card-${f.title.toLowerCase().replace(/\s+/g,"-")}`}>
                <f.icon className="h-6 w-6 text-accent mb-4" strokeWidth={1.75} />
                <div className="font-display text-lg mb-2">{f.title}</div>
                <div className="text-sm text-muted-foreground leading-relaxed">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DUAL */}
      <section id="dual" className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-24 md:py-32 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="h-56 bg-cover bg-center" style={{backgroundImage:`url(${HUMAN_IMG})`}} />
          <div className="p-6">
            <div className="text-overline mb-2">For people</div>
            <h3 className="font-display text-2xl mb-3">From everyday symptoms to specialist care</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Cardio, dermatology, dental, mental health, pediatrics, women's health & more. Get matched to the
              right specialist, then book in-person, video or phone consultations.
            </p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="h-56 bg-cover bg-center" style={{backgroundImage:`url(${VET_IMG})`}} />
          <div className="p-6">
            <div className="text-overline mb-2">For animals</div>
            <h3 className="font-display text-2xl mb-3">Dogs, cats, cattle, goats, horses, poultry & more</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Species-aware AI triage, vet specialist matching, vaccination schedules and emergency
              detection for poisoning, seizures, breathing distress & severe injury.
            </p>
          </div>
        </div>
      </section>

      {/* SAFETY */}
      <section id="safety" className="border-t border-border bg-secondary/30">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-20 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7">
            <div className="text-overline mb-3">Safety first</div>
            <h3 className="font-display text-2xl md:text-3xl mb-4">A tool, not a replacement for professionals.</h3>
            <p className="text-muted-foreground leading-relaxed">
              MediVet Care never provides definitive diagnoses or prescriptions. Every analysis includes a clear
              disclaimer and any emergency-level symptoms are escalated with the nearest emergency hospital and
              ambulance contact.
            </p>
          </div>
          <div className="md:col-span-5">
            <Link to="/register"><Button size="lg" className="w-full h-14 rounded-lg text-base" data-testid="safety-cta-register">Create your free account</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-10 text-sm text-muted-foreground">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 flex flex-col md:flex-row justify-between gap-4">
          <div>© {new Date().getFullYear()} MediVet Care. All rights reserved.</div>
          <div>Informational only. Always consult a licensed professional.</div>
        </div>
      </footer>
    </div>
  );
}
