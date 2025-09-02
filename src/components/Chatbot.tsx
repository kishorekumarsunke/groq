import React, { useEffect, useRef, useState } from "react";

type Role = "user" | "assistant";
interface Message { role: Role; content: string; }

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hi! Ask me anything." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  async function safeParseJson(res: Response) {
    const text = await res.text();
    try { return { json: JSON.parse(text), raw: text }; }
    catch { return { json: null as any, raw: text }; }
  }

  async function send() {
    const text = input.trim();
    if (!text) return;

    const nextHistory = [...messages, { role: "user", content: text }];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory.map(m => ({ role: m.role, content: m.content }))
        })
      });

      const { json, raw } = await safeParseJson(res);

      if (!res.ok) {
        const msg =
          json?.detail?.error?.message ||
          json?.detail?.raw ||
          json?.error ||
          raw ||
          `HTTP ${res.status}`;
        setMessages(prev => [...prev, { role: "assistant", content: `⚠️ API error (${res.status}): ${msg}` }]);
        return;
      }

      const reply = (json?.reply ?? "").toString().trim() || "Sorry, no response.";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: `⚠️ Network error: ${String(e)}` }]);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  const suggestions = ["What does this site do?", "How do I contact support?", "What are your working hours?"];

  return (
    <>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: "fixed", right: 16, bottom: 16, borderRadius: 9999,
          padding: "12px 16px", boxShadow: "0 8px 24px rgba(0,0,0,.15)",
          background: "#111827", color: "white", border: "none", cursor: "pointer", zIndex: 2147483647
        }}
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? "×" : "Chat"}
      </button>

      {open && (
        <div
          role="dialog" aria-label="AI Chat"
          style={{
            position: "fixed", right: 16, bottom: 72, width: 360, maxWidth: "calc(100vw - 32px)", height: 520,
            background: "white", borderRadius: 12, overflow: "hidden", boxShadow: "0 12px 32px rgba(0,0,0,.2)",
            zIndex: 2147483646, display: "flex", flexDirection: "column", border: "1px solid #e5e7eb"
          }}
        >
          <div style={{ padding: 12, borderBottom: "1px solid #eee", fontWeight: 700 }}>AI Assistant</div>

          <div style={{ flex: 1, overflowY: "auto", padding: 12, background: "#fafafa" }}>
            {messages.map((m, i) => (
              <div key={i} style={{ marginBottom: 10, display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "80%", padding: "8px 12px", borderRadius: 12,
                    background: m.role === "user" ? "#111827" : "white",
                    color: m.role === "user" ? "white" : "#111",
                    border: m.role === "user" ? "none" : "1px solid #eee",
                    whiteSpace: "pre-wrap", lineHeight: 1.35
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ marginBottom: 10, display: "flex", justifyContent: "flex-start" }}>
                <div style={{ padding: "8px 12px", borderRadius: 12, background: "white", border: "1px solid #eee" }}>
                  typing…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div style={{ display: "flex", gap: 8, padding: "8px 12px", borderTop: "1px solid #eee", flexWrap: "wrap" }}>
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => setInput(s)}
                style={{ fontSize: 12, padding: "6px 10px", borderRadius: 9999, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
              >
                {s}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #eee" }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type a message…"
              rows={2}
              style={{ flex: 1, resize: "none", padding: 10, borderRadius: 8, border: "1px solid #ddd", outline: "none" }}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              style={{
                padding: "10px 14px", borderRadius: 8,
                background: loading || !input.trim() ? "#9ca3af" : "#111827",
                color: "white", border: "none", cursor: loading || !input.trim() ? "not-allowed" : "pointer"
              }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
