import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Calendar, X } from "lucide-react";
import { toast } from "sonner";

export default function Appointments() {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try { const { data } = await api.get("/appointments"); setItems(data); }
    finally { setBusy(false); }
  };
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    try { await api.delete(`/appointments/${id}`); toast.success("Cancelled"); load(); }
    catch { toast.error("Cancel failed"); }
  };

  return (
    <div className="space-y-8" data-testid="appointments-page">
      <div>
        <div className="text-overline mb-2">Appointments</div>
        <h1 className="font-display text-3xl md:text-4xl">Your bookings.</h1>
      </div>
      {busy && <div className="text-muted-foreground">Loading…</div>}
      {!busy && items.length===0 && (
        <div className="bg-muted/40 border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground">
          No appointments yet. Book from the Doctors page.
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(a => (
          <div key={a.id} className={`bg-card border border-border rounded-xl p-5 ${a.status==="cancelled" ? "opacity-60" : ""}`} data-testid={`appointment-card-${a.id}`}>
            <div className="flex justify-between items-start">
              <div>
                <div className="text-overline">{a.specialty}</div>
                <div className="font-display text-lg mt-1">{a.doctor_name}</div>
                <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2"><Calendar className="h-3.5 w-3.5"/> {a.date} at {a.time} · {a.mode.replace("_"," ")}</div>
              </div>
              <span className={`text-xs px-2 py-1 rounded-md border ${a.status==="confirmed" ? "border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10" : "border-border text-muted-foreground"}`}>{a.status}</span>
            </div>
            {a.notes && <div className="text-xs text-muted-foreground mt-3">Note: {a.notes}</div>}
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm">Fee: ₹{a.fee}</div>
              {a.status === "confirmed" && (
                <Button size="sm" variant="ghost" onClick={()=>cancel(a.id)} data-testid={`cancel-appointment-${a.id}`}><X className="h-4 w-4 mr-1"/>Cancel</Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
