# LingoCall

1-to-1 video call app (Next.js + WebRTC) jisme har participant apni language
select karta hai — jo bhi wo bolega, doosray banday ko uski selected language
mein translated caption aur (agar browser support kare to) translated awaz
(text-to-speech) mein sunai dega.

## Kaise chalayein (local machine par)

Requirements: Node.js 18+ installed.

```bash
npm install
npm run dev
```

Browser mein `http://localhost:3000` kholein. Dusray banday ke liye same link
kisi doosray device/browser tab par kholein (ya deploy karke real link share
karein — neeche dekhein).

## Deploy kaise karein (taake dono log alag jagah se join kar saken)

Sab se aasan tareeqa: [Vercel](https://vercel.com) par free deploy.

```bash
npm install -g vercel
vercel
```

Ye aapko ek public URL de dega jo dono participants use kar saken — apna
naam, apni language select karein, aur "Start call" se mila room code doosray
ko bhejein (WhatsApp/SMS wagera se).

## Ye kaise kaam karta hai

- **Video/Audio call:** [PeerJS](https://peerjs.com) ke free public broker
  server ke zariye seedha browser-to-browser (WebRTC) connection banta hai.
  Koi custom backend server yahan nahi chahiye.
- **Screen share:** `getDisplayMedia` se screen capture karke, WebRTC connection
  mein video track ko live replace kiya jata hai — is se video call chalte
  rehta hai, sirf feed change hoti hai.
- **Live translation:** Chrome/Edge ka built-in Speech Recognition (`webkitSpeechRecognition`)
  aapki awaz ko text mein convert karta hai, wo text data-channel se doosray
  banday tak jata hai, phir uski taraf [MyMemory](https://mymemory.translated.net)
  ke free translation API se uski language mein translate ho kar caption aur
  text-to-speech (`speechSynthesis`) ke zariye bola jata hai.

## Honest limitations (zaroor parhein)

- **Sirf 2 log:** Ye version sirf 1-to-1 calls ke liye hai. Group/multi-party
  calling ke liye ek proper media server (SFU jaise mediasoup/Jitsi) chahiye
  hoga — ye alag, bara project hai.
- **Speech recognition sirf Chrome/Edge (desktop) mein reliably kaam karta
  hai.** Safari/Firefox mein ye feature kaam nahi karega ya limited hoga.
- **Free translation API** rate-limited hai aur production-grade accuracy
  guarantee nahi karta — demo/personal use ke liye theek hai.
- **PeerJS ka free public broker server** sirf connection setup (signaling)
  ke liye hai — agar heavy/production use karna ho to apna khud ka PeerServer
  ya TURN server chalana better hoga (especially agar dono log strict
  corporate/NAT networks par hon).
- Recording, waiting room, multiple admin controls, breakout rooms — Zoom ke
  ye advance features is version mein shamil nahi hain.

## Project structure

```
app/
  page.tsx                  – home: name, language, create/join room
  room/[roomId]/page.tsx    – room wrapper (reads name/lang from URL)
  layout.tsx, globals.css   – fonts + theme
components/
  CallRoom.tsx              – full call logic: WebRTC, screen share, chat, translation
lib/
  languages.ts              – supported languages
  translate.ts              – translation API call
```
