/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0B1220",       // near-navy background
        ink2: "#111B2E",      // panel background
        line: "#233047",      // hairline borders
        you: "#F2A65A",       // amber — local participant
        them: "#4FD1C5",      // teal — remote participant
        signal: "#8B7CF6",    // violet — system/translation signal
        paper: "#E7ECF5",     // primary text
        mute: "#5B6B85",      // secondary text
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [],
};
