import React, { useEffect, useRef, useState } from "react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Stethoscope, PawPrint, Send, Loader2 } from "lucide-react";

export default function Chat() {
  const [mode, setMode] = useState("human");
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I'm MediVet Care AI. Tell me what's going on — for you or your animal — and I'll help. (Informational only, not a diagnosis.)" }
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const send = async () => {
    const msg = input.trim();
    if (!msg || busy) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: msg }, { role: "assistant", content: "" }]);
    setBusy(true);
    try {
      const token = localStorage.getItem("medivet_token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API}/chat/stream`, {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({ session_id: sessionId, message: msg, mode }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop();
        for (const block of events) {
          const lines = block.split("\n");
          let evt = "message", dataStr = "";
          for (const l of lines) {
            if (l.startsWith("event:")) evt = l.slice(6).trim();
            else if (l.startsWith("data:")) dataStr += l.slice(5).trim();
          }
          if (!dataStr) continue;
          try {
            const d = JSON.parse(dataStr);
            if (evt === "session" && d.session_id) setSessionId(d.session_id);
            else if (d.delta) {
              setMessages(prev => {
                const next = [...prev];
                next[next.length - 1] = { ...next[next.length - 1], content: next[next.length - 1].content + d.delta };
                return next;
              });
            }
          } catch {}
        }
      }
    } catch (e) {
      setMessages(prev => { const n = [...prev]; n[n.length-1] = { role:"assistant", content:"Sorry, something went wrong. Please try again." }; return n; });
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]" data-testid="chat-page">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-overline mb-1">AI Chat Assistant</div>
          <h1 className="font-display text-2xl">Conversational care guidance</h1>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-muted border border-border">
          <button onClick={()=>{setMode("human"); setSessionId(null); setMessages([{role:"assistant", content:"Switched to Human mode. How can I help?"}]);}} data-testid="chat-mode-human" className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-2 ${mode==="human"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Stethoscope className="h-3.5 w-3.5"/> Human</button>
          <button onClick={()=>{setMode("vet"); setSessionId(null); setMessages([{role:"assistant", content:"Switched to Veterinary mode. Which species & what's the concern?"}]);}} data-testid="chat-mode-vet" className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-2 ${mode==="vet"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><PawPrint className="h-3.5 w-3.5"/> Vet</button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto bg-card border border-border rounded-xl p-6 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${m.role==="user" ? "bg-primary text-primary-foreground" : "bg-muted"}`} data-testid={`chat-msg-${i}`}>
              {m.content || <Loader2 className="h-4 w-4 animate-spin text-muted-foreground"/>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <Input
          value={input}
          onChange={(e)=>setInput(e.target.value)}
          onKeyDown={(e)=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
          placeholder="Ask anything — symptoms, first aid, what to do next…"
          disabled={busy}
          data-testid="chat-input"
          className="h-12"
        />
        <Button onClick={send} disabled={busy} className="h-12 px-6" data-testid="chat-send-btn">
          {busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Send className="h-4 w-4"/>}
        </Button>
      </div>
      <div className="text-xs text-muted-foreground mt-2">Informational only. Not a substitute for a licensed professional.</div>
    </div>
  );
}
