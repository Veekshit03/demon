import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, Calendar, Home, MapPin, MessageCircle, BookOpen, ShieldAlert, Stethoscope, LogOut, PawPrint } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const nav = [
  { to: "/app", label: "Overview", icon: Home, end: true },
  { to: "/app/analyzer", label: "Symptom Analyzer", icon: Activity },
  { to: "/app/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/app/appointments", label: "Appointments", icon: Calendar },
  { to: "/app/nearby", label: "Nearby Care", icon: MapPin },
  { to: "/app/chat", label: "AI Chat", icon: MessageCircle },
  { to: "/app/knowledge", label: "Knowledge Base", icon: BookOpen },
  { to: "/app/emergency", label: "Emergency", icon: ShieldAlert },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-card">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground grid place-items-center font-display font-bold">M</div>
            <div className="font-display text-lg tracking-tight">MediVet <span className="text-accent">Care</span></div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g,"-")}`}
              className={({isActive}) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`
              }
            >
              <n.icon className="h-4 w-4" strokeWidth={1.75} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-secondary grid place-items-center font-medium">{(user?.name || "U").slice(0,1).toUpperCase()}</div>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{user?.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start gap-2" onClick={async ()=>{await logout(); navigate("/");}} data-testid="logout-btn">
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <div className="md:hidden h-14 border-b border-border flex items-center px-4 gap-2 bg-card">
          <div className="w-7 h-7 rounded-md bg-primary text-primary-foreground grid place-items-center font-display font-bold text-sm">M</div>
          <div className="font-display">MediVet Care</div>
        </div>
        <div className="p-6 md:p-10 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
