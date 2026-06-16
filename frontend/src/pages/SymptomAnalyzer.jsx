import React, { useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Stethoscope, PawPrint, AlertTriangle, Sparkles, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const SPECIES = ["dog","cat","cattle","goat","sheep","horse","poultry","other"];

const severityColor = (s) => ({
  low: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  high: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  emergency: "bg-destructive/15 text-destructive border-destructive/40",
}[s] || "bg-muted text-foreground border-border");

export default function SymptomAnalyzer() {
  const [mode, setMode] = useState("human");
  const [species, setSpecies] = useState("dog");
  const [symptoms, setSymptoms] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [duration, setDuration] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error("Voice input not supported in this browser"); return; }
    const r = new SR();
    r.lang = "en-US"; r.continuous = false; r.interimResults = false;
    r.onstart = () => setListening(true);
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.onresult = (e) => setSymptoms(prev => (prev ? prev + " " : "") + e.results[0][0].transcript);
    r.start();
  };

  const run = async () => {
    if (!symptoms.trim()) { toast.error("Please describe symptoms"); return; }
    setBusy(true); setResult(null);
    try {
      const { data } = await api.post("/symptoms/analyze", {
        mode, species: mode==="vet"?species:undefined,
        symptoms, age: age||undefined, gender: gender||undefined, duration: duration||undefined,
      });
      setResult(data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Analysis failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-8" data-testid="symptom-analyzer-page">
      <div>
        <div className="text-overline mb-2">Symptom Analyzer</div>
        <h1 className="font-display text-3xl md:text-4xl">Describe what's going on.</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">Our AI maps your input to possible conditions, severity and the right specialist. Informational only — not a diagnosis.</p>
      </div>

      <div className="inline-flex p-1 rounded-lg bg-muted border border-border">
        <button onClick={()=>setMode("human")} data-testid="analyzer-mode-human" className={`px-4 py-2 rounded-md text-sm flex items-center gap-2 ${mode==="human"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Stethoscope className="h-4 w-4"/> Human</button>
        <button onClick={()=>setMode("vet")} data-testid="analyzer-mode-vet" className={`px-4 py-2 rounded-md text-sm flex items-center gap-2 ${mode==="vet"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><PawPrint className="h-4 w-4"/> Veterinary</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-6 space-y-4">
          {mode==="vet" && (
            <div className="space-y-2">
              <Label>Species</Label>
              <Select value={species} onValueChange={setSpecies}>
                <SelectTrigger data-testid="analyzer-species-select"><SelectValue placeholder="Species" /></SelectTrigger>
                <SelectContent>
                  {SPECIES.map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Age</Label><Input value={age} onChange={(e)=>setAge(e.target.value)} placeholder="e.g. 34" data-testid="analyzer-age-input" /></div>
            <div><Label>{mode==="human"?"Gender":"Sex"}</Label><Input value={gender} onChange={(e)=>setGender(e.target.value)} placeholder={mode==="human"?"M/F/Other":"M/F"} data-testid="analyzer-gender-input"/></div>
            <div><Label>Duration</Label><Input value={duration} onChange={(e)=>setDuration(e.target.value)} placeholder="e.g. 3 days" data-testid="analyzer-duration-input"/></div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Symptoms</Label>
              <Button variant="ghost" size="sm" onClick={startVoice} disabled={listening} data-testid="analyzer-voice-btn">
                {listening ? "Listening…" : "🎙 Voice input"}
              </Button>
            </div>
            <Textarea
              data-testid="analyzer-symptoms-input"
              rows={6}
              value={symptoms}
              onChange={(e)=>setSymptoms(e.target.value)}
              placeholder={mode==="human" ? "e.g. Severe headache for two days, sensitivity to light, nausea." : "e.g. Dog has been lethargic, not eating, vomiting since yesterday."}
            />
          </div>
          <Button onClick={run} disabled={busy} className="h-11 px-6" data-testid="analyzer-submit-btn">
            {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin"/>Analyzing…</> : <><Sparkles className="h-4 w-4 mr-2"/>Analyze symptoms</>}
          </Button>
          <div className="text-xs text-muted-foreground">This analysis is for informational purposes only and is not a substitute for professional medical or veterinary advice.</div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {!result && !busy && (
            <div className="bg-muted/40 border border-dashed border-border rounded-xl p-6 text-sm text-muted-foreground">
              Your AI triage report will appear here.
            </div>
          )}
          {result && (
            <>
              {result.result?.severity === "emergency" && (
                <div className="bg-destructive/10 border-l-4 border-destructive rounded-r-lg p-4 flex gap-3" data-testid="analyzer-emergency-banner">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold uppercase tracking-wider text-destructive text-xs">Possible emergency</div>
                    <div className="text-sm mt-1">Seek immediate care. <Link to="/app/emergency" className="underline">Open emergency support →</Link></div>
                  </div>
                </div>
              )}
              <div className="bg-card border border-border rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <div className="font-display text-lg">Report</div>
                  <span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${severityColor(result.result?.severity)}`} data-testid="analyzer-severity-badge">{(result.result?.severity || "—").toUpperCase()}</span>
                </div>
                <div className="text-overline mt-4 mb-2">Possible conditions</div>
                <ul className="space-y-1.5">
                  {(result.result?.possible_conditions || []).map((c, i) => (
                    <li key={i} className="flex justify-between text-sm"><span>{c.name}</span><span className="text-muted-foreground">{c.likelihood}</span></li>
                  ))}
                </ul>
                <div className="text-overline mt-4 mb-2">Recommended actions</div>
                <ul className="list-disc pl-5 text-sm space-y-1">{(result.result?.recommended_actions || []).map((a,i)=><li key={i}>{a}</li>)}</ul>
                {result.result?.home_remedies?.length>0 && <>
                  <div className="text-overline mt-4 mb-2">Home care (non-emergency)</div>
                  <ul className="list-disc pl-5 text-sm space-y-1">{result.result.home_remedies.map((a,i)=><li key={i}>{a}</li>)}</ul>
                </>}
                <div className="text-overline mt-4 mb-2">Preventive measures</div>
                <ul className="list-disc pl-5 text-sm space-y-1">{(result.result?.preventive_measures || []).map((a,i)=><li key={i}>{a}</li>)}</ul>
                <div className="text-xs text-muted-foreground mt-4">{result.result?.disclaimer}</div>
              </div>

              <div className="bg-card border border-border rounded-xl p-5">
                <div className="text-overline mb-2">Recommended specialist</div>
                <div className="font-display text-lg mb-3">{result.specialist}</div>
                <div className="space-y-2">
                  {(result.recommended_doctors || []).slice(0,3).map(d => (
                    <Link key={d.doctor_id} to="/app/doctors" className="block border border-border rounded-md p-3 hover:bg-muted transition-colors" data-testid={`recommended-doctor-${d.doctor_id}`}>
                      <div className="flex justify-between">
                        <div>
                          <div className="font-medium">{d.name}</div>
                          <div className="text-xs text-muted-foreground">{d.experience_years} yrs · ★ {d.rating} · ₹{d.fee}</div>
                        </div>
                        <div className="text-xs text-accent self-center">Book →</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {result.recommended_tests?.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="text-overline mb-2">Suggested tests</div>
                  <div className="flex flex-wrap gap-2">
                    {result.recommended_tests.map(t => <span key={t} className="text-xs border border-border rounded-md px-2 py-1">{t}</span>)}
                  </div>
                </div>
              )}

              {result.common_medicines?.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="text-overline mb-2">Commonly prescribed</div>
                  <ul className="text-sm space-y-1">
                    {result.common_medicines.map((m,i) => <li key={i}><span className="font-medium">{m.name}</span> — <span className="text-muted-foreground">{m.purpose}</span></li>)}
                  </ul>
                  <div className="text-xs text-muted-foreground mt-3">Consult a licensed doctor before taking any medication.</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
