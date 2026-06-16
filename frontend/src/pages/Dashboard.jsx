import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { Activity, Calendar, MapPin, MessageCircle, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { (async () => {
    try { const { data } = await api.get("/dashboard"); setData(data); } catch {}
  })(); }, []);

  return (
    <div className="space-y-10" data-testid="dashboard-page">
      <div>
        <div className="text-overline mb-2">Overview</div>
        <h1 className="font-display text-3xl md:text-4xl">Hello — your care command center.</h1>
        <p className="text-muted-foreground mt-2">Triage, book, chat — all on one calm canvas. Not a replacement for licensed professional care.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active appointments", value: data?.stats?.active_appointments ?? 0 },
          { label: "Total appointments", value: data?.stats?.total_appointments ?? 0 },
          { label: "AI analyses", value: data?.stats?.total_analyses ?? 0 },
          { label: "Saved insights", value: data?.recent_analyses?.length ?? 0 },
        ].map((s) => (
          <div key={s.label} className="bg-card border border-border rounded-lg p-5">
            <div className="text-overline">{s.label}</div>
            <div className="font-display text-3xl mt-2">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <QuickCard to="/app/analyzer" icon={Activity} title="Run AI Symptom Triage" desc="Get likely conditions, severity & specialist match." cta="Analyze symptoms" testId="quick-analyzer" />
        <QuickCard to="/app/chat" icon={MessageCircle} title="Talk to the AI Assistant" desc="Streaming healthcare guidance for you or your pet." cta="Start chat" testId="quick-chat" />
        <QuickCard to="/app/doctors" icon={Stethoscope} title="Find a Specialist" desc="Browse human & veterinary specialists by category." cta="View doctors" testId="quick-doctors" />
        <QuickCard to="/app/nearby" icon={MapPin} title="Nearby Care" desc="Hospitals, vet clinics, labs, pharmacies & scan centers." cta="Open map" testId="quick-nearby" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display text-lg">Upcoming appointments</div>
            <Link to="/app/appointments" className="text-sm text-accent hover:underline">View all</Link>
          </div>
          {data?.upcoming_appointments?.length ? (
            <ul className="divide-y divide-border">
              {data.upcoming_appointments.map(a => (
                <li key={a.id} className="py-3 flex justify-between gap-4">
                  <div>
                    <div className="font-medium">{a.doctor_name} <span className="text-muted-foreground font-normal">· {a.specialty}</span></div>
                    <div className="text-sm text-muted-foreground">{a.date} at {a.time} · {a.mode.replace("_"," ")}</div>
                  </div>
                  <div className="text-sm font-medium">₹{a.fee}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-muted-foreground text-sm">No upcoming appointments. Book one from the Doctors tab.</div>
          )}
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display text-lg">Recent AI analyses</div>
            <Link to="/app/analyzer" className="text-sm text-accent hover:underline">New analysis</Link>
          </div>
          {data?.recent_analyses?.length ? (
            <ul className="divide-y divide-border">
              {data.recent_analyses.map(a => (
                <li key={a.id} className="py-3">
                  <div className="text-sm text-muted-foreground">{new Date(a.created_at).toLocaleString()} · {a.mode}</div>
                  <div className="font-medium">{a.input?.symptoms?.slice(0,80) || "Symptom report"}</div>
                  <div className="text-xs mt-1">Severity: <span className="font-medium">{a.result?.severity}</span> · Specialist: {a.specialist}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-muted-foreground text-sm">No analyses yet. Run your first triage.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function QuickCard({ to, icon: Icon, title, desc, cta, testId }) {
  return (
    <Link to={to} className="group block bg-card border border-border rounded-xl p-6 hover:-translate-y-0.5 transition-transform" data-testid={testId}>
      <Icon className="h-6 w-6 text-accent mb-4" strokeWidth={1.75} />
      <div className="font-display text-lg mb-1">{title}</div>
      <div className="text-sm text-muted-foreground mb-4">{desc}</div>
      <div className="inline-flex"><Button size="sm" variant="ghost" className="px-0 text-accent group-hover:underline">{cta} →</Button></div>
    </Link>
  );
}
