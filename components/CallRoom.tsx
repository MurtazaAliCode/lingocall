"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { MediaConnection, DataConnection } from "peerjs";
import { findLanguage } from "@/lib/languages";
import { translateText } from "@/lib/translate";

type CaptionEntry = {
  id: number;
  from: "you" | "them";
  original: string;
  translated?: string;
};
type ChatEntry = { id: number; from: "you" | "them"; text: string };
type WireMsg =
  | { type: "meta"; name: string; lang: string }
  | { type: "chat"; text: string }
  | { type: "transcript"; text: string; lang: string };

export default function CallRoom({
  roomId,
  name,
  lang,
}: {
  roomId: string;
  name: string;
  lang: string;
}) {
  const router = useRouter();
  const myLang = findLanguage(lang);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const peerRef = useRef<any>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const recognitionRef = useRef<any>(null);
  const idCounter = useRef(0);

  const [status, setStatus] = useState<"connecting" | "waiting" | "connected">(
    "connecting"
  );
  const [remoteName, setRemoteName] = useState<string>("");
  const [remoteLangCode, setRemoteLangCode] = useState<string>("en");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [panel, setPanel] = useState<"captions" | "chat">("captions");
  const [captions, setCaptions] = useState<CaptionEntry[]>([]);
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [chatInput, setChatInput] = useState("");
  const captionsEndRef = useRef<HTMLDivElement>(null);

  const nextId = () => ++idCounter.current;

  // ---------- helpers ----------
  const send = useCallback((msg: WireMsg) => {
    if (dataConnRef.current?.open) {
      dataConnRef.current.send(msg);
    }
  }, []);

  const speak = useCallback((text: string, speechTag: string) => {
    if (!("speechSynthesis" in window) || !text.trim()) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechTag;
    window.speechSynthesis.speak(utter);
  }, []);

  const handleIncomingMessage = useCallback(
    async (msg: WireMsg) => {
      if (msg.type === "meta") {
        setRemoteName(msg.name);
        setRemoteLangCode(msg.lang);
      } else if (msg.type === "chat") {
        setChat((prev) => [...prev, { id: nextId(), from: "them", text: msg.text }]);
      } else if (msg.type === "transcript") {
        const translated = await translateText(msg.text, msg.lang, myLang.code);
        setCaptions((prev) => [
          ...prev,
          { id: nextId(), from: "them", original: msg.text, translated },
        ]);
        speak(translated, myLang.speechTag);
      }
    },
    [myLang.code, myLang.speechTag, speak]
  );

  const wireDataConn = useCallback(
    (conn: DataConnection) => {
      dataConnRef.current = conn;
      conn.on("open", () => {
        send({ type: "meta", name, lang: myLang.code });
        setStatus("connected");
      });
      conn.on("data", (d) => handleIncomingMessage(d as WireMsg));
      conn.on("close", () => setStatus("waiting"));
    },
    [handleIncomingMessage, myLang.code, name, send]
  );

  const wireMediaCall = useCallback((call: MediaConnection) => {
    callRef.current = call;
    call.on("stream", (remoteStream) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
    });
  }, []);

  // ---------- setup: media + peer connection ----------
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      if (cancelled) return;
      localStreamRef.current = stream;
      cameraTrackRef.current = stream.getVideoTracks()[0] ?? null;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const { default: Peer } = await import("peerjs");
      const hostId = `${roomId}-A`;

      const host = new Peer(hostId);
      peerRef.current = host;

      host.on("open", () => {
        setStatus("waiting");
      });

      host.on("call", (call) => {
        call.answer(localStreamRef.current!);
        wireMediaCall(call);
      });

      host.on("connection", (conn) => {
        wireDataConn(conn);
      });

      host.on("error", (err: any) => {
        if (err.type === "unavailable-id") {
          // Someone is already hosting this room — join as guest instead.
          host.destroy();
          const guest = new Peer();
          peerRef.current = guest;
          guest.on("open", () => {
            const call = guest.call(hostId, localStreamRef.current!, {
              metadata: { name, lang: myLang.code },
            });
            wireMediaCall(call);
            const conn = guest.connect(hostId, {
              metadata: { name, lang: myLang.code },
            });
            wireDataConn(conn);
          });
        }
      });
    }

    init().catch((e) => console.error("Failed to initialize call:", e));

    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peerRef.current?.destroy();
      recognitionRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // ---------- speech recognition (local speech -> sent as transcript) ----------
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = myLang.speechTag;
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      if (!result.isFinal) return;
      const text = result[0].transcript.trim();
      if (!text) return;
      setCaptions((prev) => [
        ...prev,
        { id: nextId(), from: "you", original: text },
      ]);
      send({ type: "transcript", text, lang: myLang.code });
    };

    recognition.onerror = () => {
      // Auto-restart on transient errors (e.g. brief silence timeouts).
    };
    recognition.onend = () => {
      if (micOn) {
        try {
          recognition.start();
        } catch {}
      }
    };

    recognitionRef.current = recognition;
    if (micOn) {
      try {
        recognition.start();
      } catch {}
    }

    return () => {
      recognition.onend = null;
      recognition.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myLang.speechTag, micOn]);

  useEffect(() => {
    captionsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [captions]);

  // ---------- controls ----------
  function toggleMic() {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = !track.enabled;
    setMicOn((v) => !v);
  }

  function toggleCam() {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) track.enabled = !track.enabled;
    setCamOn((v) => !v);
  }

  async function toggleScreenShare() {
    const pc: RTCPeerConnection | undefined = (callRef.current as any)
      ?.peerConnection;
    if (!pc) return;

    if (!sharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = screenStream.getVideoTracks()[0];
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        await sender?.replaceTrack(screenTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;
        screenTrack.onended = () => stopScreenShare();
        setSharing(true);
      } catch (e) {
        console.error("Screen share failed or was cancelled:", e);
      }
    } else {
      stopScreenShare();
    }

    async function stopScreenShare() {
      const camTrack = cameraTrackRef.current;
      const sender = pc?.getSenders().find((s) => s.track?.kind === "video");
      // Guard: only replace track if peer connection is still open
      if (camTrack && sender && pc && pc.signalingState !== "closed") {
        try {
          await sender.replaceTrack(camTrack);
        } catch (e) {
          console.warn("Could not restore camera track:", e);
        }
      }
      if (localVideoRef.current && localStreamRef.current)
        localVideoRef.current.srcObject = localStreamRef.current;
      setSharing(false);
    }
  }

  function sendChat() {
    const text = chatInput.trim();
    if (!text) return;
    send({ type: "chat", text });
    setChat((prev) => [...prev, { id: nextId(), from: "you", text }]);
    setChatInput("");
  }

  function leave() {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    peerRef.current?.destroy();
    router.push("/");
  }

  const remoteLang = findLanguage(remoteLangCode);

  return (
    <main className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-line">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-mute uppercase tracking-wider">
            Room
          </span>
          <span className="font-mono text-sm tracking-[0.2em] text-signal">
            {roomId}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-mute">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === "connected"
                ? "bg-them"
                : status === "waiting"
                ? "bg-you animate-pulse"
                : "bg-mute"
            }`}
          />
          {status === "connected"
            ? `Connected — ${remoteName} (${remoteLang.label})`
            : status === "waiting"
            ? "Waiting for the other person to join…"
            : "Connecting…"}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-0">
        {/* Video area */}
        <section className="flex flex-col p-4 gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <VideoTile
              videoRef={remoteVideoRef}
              label={status === "connected" ? remoteName : "Them"}
              accent="them"
              muted={false}
              placeholder={status !== "connected"}
            />
            <VideoTile
              videoRef={localVideoRef}
              label={`${name} (you)`}
              accent="you"
              muted
              placeholder={false}
            />
          </div>

          {/* Bridge indicator */}
          <div className="flex items-center gap-3 px-2">
            <span className="text-xs font-mono text-you">{myLang.label}</span>
            <div className="bridge flex-1" />
            <span className="text-xs font-mono text-them">
              {status === "connected" ? remoteLang.label : "—"}
            </span>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3 py-2">
            <ControlButton
              active={micOn}
              onClick={toggleMic}
              onLabel="Mute"
              offLabel="Unmute"
            />
            <ControlButton
              active={camOn}
              onClick={toggleCam}
              onLabel="Stop video"
              offLabel="Start video"
              icon="cam"
            />
            <ControlButton
              active={sharing}
              onClick={toggleScreenShare}
              onLabel="Stop sharing"
              offLabel="Share screen"
              icon="share"
              accentWhenActive
            />
            <button
              onClick={leave}
              className="px-4 py-2 rounded-full bg-red-500/90 hover:bg-red-500 text-white text-sm font-medium transition"
            >
              Leave
            </button>
          </div>
        </section>

        {/* Side panel: captions / chat */}
        <aside className="border-t lg:border-t-0 lg:border-l border-line flex flex-col h-[45vh] lg:h-auto">
          <div className="flex border-b border-line font-mono text-xs uppercase tracking-wider">
            <button
              onClick={() => setPanel("captions")}
              className={`flex-1 py-3 ${
                panel === "captions"
                  ? "text-signal border-b-2 border-signal"
                  : "text-mute"
              }`}
            >
              Live captions
            </button>
            <button
              onClick={() => setPanel("chat")}
              className={`flex-1 py-3 ${
                panel === "chat" ? "text-signal border-b-2 border-signal" : "text-mute"
              }`}
            >
              Chat
            </button>
          </div>

          {panel === "captions" ? (
            <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3 font-mono text-sm">
              {captions.length === 0 && (
                <p className="text-mute text-xs">
                  Transcripts will appear here as each person speaks, translated
                  into the listener's own language.
                </p>
              )}
              {captions.map((c) => (
                <div key={c.id} className="caption-enter">
                  <span
                    className={`text-xs uppercase tracking-wider ${
                      c.from === "you" ? "text-you" : "text-them"
                    }`}
                  >
                    {c.from === "you" ? name : remoteName || "Them"}
                  </span>
                  <p className="text-paper">
                    {c.from === "you" ? c.original : c.translated || c.original}
                  </p>
                  {c.from === "them" && c.translated && (
                    <p className="text-mute text-xs italic">"{c.original}"</p>
                  )}
                </div>
              ))}
              <div ref={captionsEndRef} />
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-2">
                {chat.map((m) => (
                  <div
                    key={m.id}
                    className={`text-sm max-w-[85%] px-3 py-1.5 rounded-lg ${
                      m.from === "you"
                        ? "bg-you/15 text-paper ml-auto"
                        : "bg-them/15 text-paper"
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <div className="flex border-t border-line p-2 gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendChat()}
                  placeholder="Type a message…"
                  className="flex-1 bg-ink2 border border-line rounded-lg px-3 py-2 text-sm outline-none focus:border-signal"
                />
                <button
                  onClick={sendChat}
                  className="px-4 py-2 rounded-lg bg-signal text-ink text-sm font-medium"
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function VideoTile({
  videoRef,
  label,
  accent,
  muted,
  placeholder,
}: {
  videoRef: React.RefObject<HTMLVideoElement>;
  label: string;
  accent: "you" | "them";
  muted: boolean;
  placeholder: boolean;
}) {
  return (
    <div className="relative bg-ink2 border border-line rounded-2xl overflow-hidden aspect-video">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className="w-full h-full object-cover"
      />
      {placeholder && (
        <div className="absolute inset-0 flex items-center justify-center text-mute text-sm">
          Waiting…
        </div>
      )}
      <span
        className={`absolute bottom-2 left-2 text-xs font-mono px-2 py-1 rounded-md bg-ink/80 ${
          accent === "you" ? "text-you" : "text-them"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function ControlButton({
  active,
  onClick,
  onLabel,
  offLabel,
  icon,
  accentWhenActive,
}: {
  active: boolean;
  onClick: () => void;
  onLabel: string;
  offLabel: string;
  icon?: "cam" | "share";
  accentWhenActive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
        active
          ? accentWhenActive
            ? "bg-signal text-ink border-signal"
            : "bg-ink2 text-paper border-line"
          : "bg-red-500/20 text-red-300 border-red-500/40"
      }`}
    >
      {active ? onLabel : offLabel}
    </button>
  );
}
