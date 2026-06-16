import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Stethoscope, PawPrint } from "lucide-react";

export default function Knowledge() {
  const [mode, setMode] = useState("human");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);

  useEffect(() => { (async () => {
    const { data } = await api.get("/kb", { params: { mode, q: q || undefined } });
    setItems(data);
  })(); }, [mode, q]);

  return (
    <div className="space-y-6" data-testid="knowledge-page">
      <div>
        <div className="text-overline mb-2">Knowledge Base</div>
        <h1 className="font-display text-3xl md:text-4xl">Reliable, plain-language health guides.</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-lg bg-muted border border-border">
          <button onClick={()=>setMode("human")} data-testid="kb-mode-human" className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-2 ${mode==="human"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Stethoscope className="h-3.5 w-3.5"/> Human</button>
          <button onClick={()=>setMode("vet")} data-testid="kb-mode-vet" className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-2 ${mode==="vet"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><PawPrint className="h-3.5 w-3.5"/> Vet</button>
        </div>
        <Input className="max-w-sm" placeholder="Search by title or category…" value={q} onChange={(e)=>setQ(e.target.value)} data-testid="kb-search-input" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map(a => (
          <article key={a.id} className="bg-card border border-border rounded-xl p-6" data-testid={`kb-article-${a.id}`}>
            <div className="text-overline mb-2">{a.category}</div>
            <h3 className="font-display text-xl mb-3">{a.title}</h3>
            <div className="space-y-3 text-sm">
              <Row label="Causes" value={a.causes}/>
              <Row label="Symptoms" value={a.symptoms}/>
              <Row label="Treatments" value={a.treatments}/>
              <Row label="Prevention" value={a.prevention}/>
            </div>
          </article>
        ))}
        {items.length===0 && <div className="text-muted-foreground">No articles match.</div>}
      </div>
    </div>
  );
}

const Row = ({label, value}) => (
  <div>
    <div className="text-xs font-bold tracking-wider uppercase text-muted-foreground">{label}</div>
    <div className="text-foreground/90 leading-relaxed">{value}</div>
  </div>
);
