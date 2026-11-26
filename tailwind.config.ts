import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#080B10",
        surface: {
          DEFAULT: "#0E131C",
          elevated: "#151B26",
          hover: "#1A2232",
          border: "#1E2738",
          subtle: "#111722",
        },
        gold: {
          50: "#FCF8E8",
          100: "#F8F0C7",
          200: "#F1DF92",
          300: "#E9CD5D",
          400: "#E2BD33",
          500: "#D4AF37", // Warm Gold Primary
          600: "#B89326",
          700: "#91701A",
          800: "#6B5013",
          900: "#44310A",
          DEFAULT: "#D4AF37",
          muted: "rgba(212, 175, 55, 0.12)",
          border: "rgba(212, 175, 55, 0.3)",
        },
        chess: {
          win: "#10B981",       // Muted emerald for positive
          winMuted: "rgba(16, 185, 129, 0.12)",
          draw: "#94A3B8",      // Slate
          drawMuted: "rgba(148, 163, 184, 0.12)",
          loss: "#EF4444",      // Red for negative
          lossMuted: "rgba(239, 68, 68, 0.12)",
          blunder: "#EF4444",
          mistake: "#F97316",
          inaccuracy: "#FBBF24",
          good: "#3B82F6",
          excellent: "#10B981",
          brilliant: "#06B6D4",
        },
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(0, 0, 0, 0.4)",
        card: "0 4px 20px -2px rgba(0, 0, 0, 0.5)",
        goldGlow: "0 0 25px -5px rgba(212, 175, 55, 0.2)",
      },
    },
  },
  plugins: [],
};
export default config;
