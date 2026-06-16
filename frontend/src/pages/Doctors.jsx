import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Stethoscope, PawPrint, Star, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Calendar as CalendarComp } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const TIME_SLOTS = ["09:00","09:30","10:00","10:30","11:00","11:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30"];

export default function Doctors() {
  const [mode, setMode] = useState("human");
  const [doctors, setDoctors] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { (async () => {
    setBusy(true);
    try { const { data } = await api.get("/doctors", { params: { mode } }); setDoctors(data); }
    finally { setBusy(false); }
  })(); }, [mode]);

  return (
    <div className="space-y-8" data-testid="doctors-page">
      <div>
        <div className="text-overline mb-2">Doctors</div>
        <h1 className="font-display text-3xl md:text-4xl">Find the right specialist.</h1>
      </div>
      <div className="inline-flex p-1 rounded-lg bg-muted border border-border">
        <button onClick={()=>setMode("human")} data-testid="doctors-mode-human" className={`px-4 py-2 rounded-md text-sm flex items-center gap-2 ${mode==="human"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Stethoscope className="h-4 w-4"/> Human</button>
        <button onClick={()=>setMode("vet")} data-testid="doctors-mode-vet" className={`px-4 py-2 rounded-md text-sm flex items-center gap-2 ${mode==="vet"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><PawPrint className="h-4 w-4"/> Veterinary</button>
      </div>

      {busy && <div className="text-muted-foreground">Loading…</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {doctors.map(d => <DoctorCard key={d.doctor_id} doctor={d} />)}
      </div>
    </div>
  );
}

function DoctorCard({ doctor }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState("10:00");
  const [appMode, setAppMode] = useState("video");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const book = async () => {
    setBusy(true);
    try {
      const isoDate = date.toISOString().slice(0,10);
      await api.post("/appointments", { doctor_id: doctor.doctor_id, date: isoDate, time, mode: appMode, notes });
      toast.success(`Appointment confirmed with ${doctor.name}`);
      setOpen(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Booking failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col" data-testid={`doctor-card-${doctor.doctor_id}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-overline">{doctor.specialty}</div>
          <div className="font-display text-lg mt-1">{doctor.name}</div>
          <div className="text-sm text-muted-foreground">{doctor.hospital}</div>
        </div>
        <span className={`text-xs px-2 py-1 rounded-md border ${doctor.available_today ? "border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10" : "border-border text-muted-foreground"}`}>
          {doctor.available_today ? "Available today" : "Next week"}
        </span>
      </div>
      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
        <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-accent"/> {doctor.rating}</span>
        <span>{doctor.experience_years} yrs exp</span>
        <span>₹{doctor.fee}</span>
      </div>
      <div className="text-xs text-muted-foreground mb-4">Languages: {doctor.languages.join(", ")}</div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button className="mt-auto" data-testid={`book-doctor-${doctor.doctor_id}`}><Calendar className="h-4 w-4 mr-2"/>Book appointment</Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Book with {doctor.name}</DialogTitle></DialogHeader>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-2 block">Select date</Label>
              <CalendarComp mode="single" selected={date} onSelect={(d)=>d&&setDate(d)} disabled={(d)=>d < new Date(new Date().setHours(0,0,0,0))} className="rounded-md border border-border" />
            </div>
            <div className="space-y-4">
              <div>
                <Label className="mb-2 block">Time slot</Label>
                <Select value={time} onValueChange={setTime}>
                  <SelectTrigger data-testid="book-time-select"><SelectValue/></SelectTrigger>
                  <SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-2 block">Mode</Label>
                <Select value={appMode} onValueChange={setAppMode}>
                  <SelectTrigger data-testid="book-mode-select"><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video consultation</SelectItem>
                    <SelectItem value="phone">Phone consultation</SelectItem>
                    <SelectItem value="in_person">In-person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-2 block">Notes</Label>
                <Textarea rows={3} value={notes} onChange={(e)=>setNotes(e.target.value)} placeholder="Anything the doctor should know?" data-testid="book-notes-input"/>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button>
            <Button onClick={book} disabled={busy} data-testid="book-confirm-btn">{busy?"Booking…":`Confirm · ₹${doctor.fee}`}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
