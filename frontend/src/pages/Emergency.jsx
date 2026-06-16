import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { AlertTriangle, Phone, MapPin, Ambulance } from "lucide-react";
import { Button } from "@/components/ui/button";

const HOTLINES = [
  { label: "Emergency Ambulance (India)", number: "102" },
  { label: "All Emergency (India)", number: "112" },
  { label: "Animal Helpline", number: "1800-11-9000" },
];

export default function Emergency() {
  const [hospitals, setHospitals] = useState([]);
  const [coords, setCoords] = useState([12.9716, 77.5946]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setCoords([p.coords.latitude, p.coords.longitude]),
        () => {}, { timeout: 3000 }
      );
    }
  }, []);

  useEffect(() => { (async () => {
    const { data } = await api.get("/facilities", { params: { type: "hospital", lat: coords[0], lng: coords[1] } });
    setHospitals(data.filter(h => h.emergency));
  })(); }, [coords]);

  return (
    <div className="space-y-8" data-testid="emergency-page">
      <div className="bg-destructive/10 border-l-4 border-destructive rounded-r-lg p-6">
        <div className="flex items-start gap-4">
          <AlertTriangle className="h-7 w-7 text-destructive shrink-0" />
          <div>
            <div className="font-bold uppercase tracking-wider text-destructive text-xs">Emergency support</div>
            <h1 className="font-display text-3xl mt-1">Critical care, fast.</h1>
            <p className="text-sm mt-2 text-muted-foreground max-w-2xl">If life is at risk, call emergency services immediately. Below are the nearest 24/7 emergency hospitals and helplines.</p>
          </div>
        </div>
      </div>

      <div>
        <div className="text-overline mb-3">Hotlines</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HOTLINES.map(h => (
            <a key={h.number} href={`tel:${h.number}`} className="bg-card border border-border rounded-xl p-5 hover:-translate-y-0.5 transition-transform" data-testid={`hotline-${h.number}`}>
              <Phone className="h-5 w-5 text-accent mb-3"/>
              <div className="font-display text-2xl">{h.number}</div>
              <div className="text-sm text-muted-foreground mt-1">{h.label}</div>
            </a>
          ))}
        </div>
      </div>

      <div>
        <div className="text-overline mb-3">Nearest 24/7 emergency hospitals</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hospitals.map(h => (
            <div key={h.id} className="bg-card border border-border rounded-xl p-5" data-testid={`emergency-hospital-${h.id}`}>
              <div className="flex justify-between">
                <div className="font-medium">{h.name}</div>
                {h.distance_km!=null && <span className="text-xs text-accent">{h.distance_km} km</span>}
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin className="h-3 w-3"/> {h.address}</div>
              <div className="flex gap-2 mt-4">
                <a href={`tel:${h.phone.replace(/\D/g,"")}`}><Button size="sm"><Phone className="h-4 w-4 mr-1"/>Call</Button></a>
                <a href={`https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=16/${h.lat}/${h.lng}`} target="_blank" rel="noreferrer"><Button size="sm" variant="outline"><Ambulance className="h-4 w-4 mr-1"/>Directions</Button></a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
