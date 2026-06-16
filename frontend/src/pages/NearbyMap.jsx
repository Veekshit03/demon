import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Building2, PawPrint, Pill, FlaskConical, Scan, MapPin, Phone, Clock } from "lucide-react";

const TYPES = [
  { id: "hospital", label: "Hospitals", icon: Building2, color: "#1A362B" },
  { id: "vet_clinic", label: "Vet Clinics", icon: PawPrint, color: "#D96C5B" },
  { id: "pharmacy", label: "Pharmacies", icon: Pill, color: "#5C6A64" },
  { id: "diagnostic", label: "Diagnostic Labs", icon: FlaskConical, color: "#7A5C40" },
  { id: "scan_center", label: "Scan Centers", icon: Scan, color: "#3D5A4A" },
];

// Custom marker icon
const makeIcon = (color) => L.divIcon({
  className: "custom-marker",
  html: `<div style="background:${color};width:24px;height:24px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [24, 24], iconAnchor: [12, 24],
});

function Recenter({ pos }) {
  const map = useMap();
  useEffect(() => { if (pos) map.setView(pos, 13); }, [pos, map]);
  return null;
}

export default function NearbyMap() {
  const [type, setType] = useState("hospital");
  const [items, setItems] = useState([]);
  const [coords, setCoords] = useState([12.9716, 77.5946]); // Bangalore default

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setCoords([p.coords.latitude, p.coords.longitude]),
        () => {}, { timeout: 4000 }
      );
    }
  }, []);

  useEffect(() => { (async () => {
    const { data } = await api.get("/facilities", { params: { type, lat: coords[0], lng: coords[1] } });
    setItems(data);
  })(); }, [type, coords]);

  const activeType = TYPES.find(t => t.id === type);

  return (
    <div className="space-y-6" data-testid="nearby-page">
      <div>
        <div className="text-overline mb-2">Nearby Care</div>
        <h1 className="font-display text-3xl md:text-4xl">Find help around you.</h1>
        <p className="text-muted-foreground mt-2">Hospitals, vet clinics, pharmacies, diagnostic labs and scan centers — sorted by distance.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TYPES.map(t => (
          <button
            key={t.id}
            onClick={()=>setType(t.id)}
            data-testid={`nearby-type-${t.id}`}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm border transition-colors ${type===t.id ? "bg-primary text-primary-foreground border-primary" : "border-border bg-card text-foreground hover:bg-muted"}`}
          >
            <t.icon className="h-4 w-4"/> {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 h-[520px] rounded-xl overflow-hidden border border-border">
          <MapContainer center={coords} zoom={13} style={{height:"100%", width:"100%"}}>
            <Recenter pos={coords} />
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap'/>
            <Marker position={coords} icon={makeIcon("#D96C5B")}><Popup>You are here</Popup></Marker>
            {items.map(f => (
              <Marker key={f.id} position={[f.lat, f.lng]} icon={makeIcon(activeType?.color || "#1A362B")}>
                <Popup>
                  <div className="font-medium">{f.name}</div>
                  <div className="text-xs">{f.address}</div>
                  <div className="text-xs">📞 {f.phone}</div>
                  {f.distance_km!=null && <div className="text-xs">{f.distance_km} km away</div>}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="lg:col-span-2 space-y-3 max-h-[520px] overflow-auto pr-1">
          {items.map(f => (
            <div key={f.id} className="bg-card border border-border rounded-lg p-4" data-testid={`facility-card-${f.id}`}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-medium">{f.name}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin className="h-3 w-3"/> {f.address}</div>
                </div>
                {f.distance_km!=null && <span className="text-xs text-accent font-medium">{f.distance_km} km</span>}
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-3">
                <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3"/> {f.phone}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3"/> {f.hours}</span>
                {f.emergency && <span className="text-destructive font-medium">24/7 Emergency</span>}
              </div>
              {f.services && <div className="text-xs mt-2">Services: {f.services.join(", ")}</div>}
              <div className="mt-3 flex gap-2">
                <a href={`https://www.openstreetmap.org/?mlat=${f.lat}&mlon=${f.lng}#map=16/${f.lat}/${f.lng}`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline" data-testid={`facility-directions-${f.id}`}>Directions</Button>
                </a>
                <a href={`tel:${f.phone.replace(/\D/g,"")}`}>
                  <Button size="sm" data-testid={`facility-call-${f.id}`}>Call</Button>
                </a>
              </div>
            </div>
          ))}
          {items.length===0 && <div className="text-muted-foreground text-sm">No results.</div>}
        </div>
      </div>
    </div>
  );
}
