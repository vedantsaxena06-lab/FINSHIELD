/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        abyss: "#080C16",
        hull: "#0F1626",
        plate: "#161F35",
        seam: "#26314E",
        signal: {
          DEFAULT: "#3ED9C4",
          dim: "#1F6E63"
        },
        alert: {
          DEFAULT: "#FF5C5C",
          dim: "#5A2323"
        },
        caution: {
          DEFAULT: "#F5B144",
          dim: "#5C4419"
        },
        safe: {
          DEFAULT: "#4ADE80",
          dim: "#1E4D30"
        },
        mist: "#8B97B4",
        chalk: "#EAEEF7"
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"]
      },
      backgroundImage: {
        "grid-lines":
          "linear-gradient(rgba(62,217,196,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(62,217,196,0.06) 1px, transparent 1px)"
      },
      backgroundSize: {
        grid: "36px 36px"
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(62,217,196,0.35)"
      },
      keyframes: {
        sweep: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" }
        },
        pulseRing: {
          "0%": { transform: "scale(0.9)", opacity: "0.6" },
          "80%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" }
        }
      },
      animation: {
        sweep: "sweep 3s linear infinite",
        pulseRing: "pulseRing 2.2s cubic-bezier(0.4,0,0.2,1) infinite"
      }
    }
  },
  plugins: []
};
