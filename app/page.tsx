"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGES } from "@/lib/languages";

function randomRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [lang, setLang] = useState("ur");
  const [roomCode, setRoomCode] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const [copied, setCopied] = useState(false);
  const [suggestedRoom, setSuggestedRoom] = useState("------");

  useEffect(() => {
    setSuggestedRoom(randomRoomCode());
  }, []);

  function go() {
    const finalName = name.trim() || "Guest";
    const finalRoom = (mode === "create" ? suggestedRoom : roomCode.trim().toUpperCase());
    if (!finalRoom) return;
    const params = new URLSearchParams({ name: finalName, lang });
    router.push(`/room/${finalRoom}?${params.toString()}`);
  }

  function copyCode() {
    navigator.clipboard.writeText(suggestedRoom).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <main className="lc-home">
      {/* Background blobs */}
      <div className="lc-blob lc-blob-1" />
      <div className="lc-blob lc-blob-2" />

      {/* Navbar */}
      <nav className="lc-nav">
        <div className="lc-logo">
          <span className="lc-logo-icon">🌐</span>
          <span className="lc-logo-text">LingoCall</span>
        </div>
        <div className="lc-nav-links">
          <span className="lc-nav-badge">Free & Open Source</span>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="lc-hero">
        <div className="lc-hero-tag">✨ Real-time Language Translation</div>
        <h1 className="lc-hero-title">
          Speak your language.<br />
          <span className="lc-hero-accent">They hear theirs.</span>
        </h1>
        <p className="lc-hero-sub">
          Video calls with live AI translation — break language barriers instantly.
        </p>
      </section>

      {/* Action Cards — Zoom style */}
      <section className="lc-cards-section">
        <div className="lc-cards-row">

          {/* New Meeting Card */}
          <button
            className={`lc-action-card lc-card-new ${mode === "create" ? "lc-card-active" : ""}`}
            onClick={() => setMode("create")}
          >
            <div className="lc-card-icon" style={{ background: "linear-gradient(135deg, #f97316, #ef4444)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 10l4.553-2.069A1 1 0 0121 8.882v6.236a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"/>
              </svg>
            </div>
            <span className="lc-card-label">New Meeting</span>
            <span className="lc-card-desc">Start an instant meeting</span>
          </button>

          {/* Join Meeting Card */}
          <button
            className={`lc-action-card lc-card-join ${mode === "join" ? "lc-card-active" : ""}`}
            onClick={() => setMode("join")}
          >
            <div className="lc-card-icon" style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/>
              </svg>
            </div>
            <span className="lc-card-label">Join Meeting</span>
            <span className="lc-card-desc">Enter a room code to join</span>
          </button>

          {/* Schedule Card (decorative) */}
          <div className="lc-action-card lc-card-schedule lc-card-disabled">
            <div className="lc-card-icon" style={{ background: "linear-gradient(135deg, #0ea5e9, #06b6d4)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <span className="lc-card-label">Schedule</span>
            <span className="lc-card-desc">Plan a future meeting</span>
            <span className="lc-card-soon">Soon</span>
          </div>

          {/* Share Screen Card (decorative) */}
          <div className="lc-action-card lc-card-share lc-card-disabled">
            <div className="lc-card-icon" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 12 17 16 21"/><line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
            </div>
            <span className="lc-card-label">Share Screen</span>
            <span className="lc-card-desc">Available inside a call</span>
            <span className="lc-card-soon">In-Call</span>
          </div>
        </div>
      </section>

      {/* Main Form Panel */}
      <section className="lc-form-section">
        <div className="lc-form-panel">
          <h2 className="lc-form-title">
            {mode === "create" ? "🎥 Start a New Meeting" : "🔗 Join a Meeting"}
          </h2>

          <div className="lc-form-grid">
            {/* Name */}
            <div className="lc-field">
              <label className="lc-label">Your Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ahmed"
                className="lc-input"
              />
            </div>

            {/* Language */}
            <div className="lc-field">
              <label className="lc-label">Your Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="lc-input lc-select"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} — {l.native}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Room Code Area */}
          {mode === "create" ? (
            <div className="lc-room-display">
              <label className="lc-label">Your Meeting ID</label>
              <div className="lc-room-code-row">
                <div className="lc-room-code-box">
                  {suggestedRoom.split("").map((ch, i) => (
                    <span key={i} className="lc-room-char">{ch}</span>
                  ))}
                </div>
                <button className="lc-copy-btn" onClick={copyCode}>
                  {copied ? (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="lc-hint">📤 Share this code with the person you want to call</p>
            </div>
          ) : (
            <div className="lc-field">
              <label className="lc-label">Meeting ID / Room Code</label>
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder="e.g. K7X9QA"
                className="lc-input lc-input-code"
                onKeyDown={(e) => e.key === "Enter" && go()}
              />
            </div>
          )}

          <button
            onClick={go}
            disabled={mode === "join" && !roomCode.trim()}
            className="lc-start-btn"
          >
            {mode === "create" ? (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 10l4.553-2.069A1 1 0 0121 8.882v6.236a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"/>
                </svg>
                Start Meeting
              </>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/>
                </svg>
                Join Meeting
              </>
            )}
          </button>

          <p className="lc-disclaimer">
            🎙️ Requires Chrome or Edge browser &nbsp;•&nbsp; Camera & microphone access needed
          </p>
        </div>
      </section>

      {/* Features strip */}
      <section className="lc-features">
        <div className="lc-feature-item">
          <span className="lc-feature-icon">🌍</span>
          <span>Real-time Translation</span>
        </div>
        <div className="lc-feature-dot" />
        <div className="lc-feature-item">
          <span className="lc-feature-icon">🔒</span>
          <span>Peer-to-Peer Encrypted</span>
        </div>
        <div className="lc-feature-dot" />
        <div className="lc-feature-item">
          <span className="lc-feature-icon">🖥️</span>
          <span>Screen Sharing</span>
        </div>
        <div className="lc-feature-dot" />
        <div className="lc-feature-item">
          <span className="lc-feature-icon">💬</span>
          <span>Live Captions & Chat</span>
        </div>
      </section>
    </main>
  );
}
