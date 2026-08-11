import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        onyx: {
          black: "#0a0a0c",
          surface: "#16161a",
          surface2: "#1e1e24",
          border: "#2a2a31",
          red: "#e11d2a",
          reddim: "#7a1016",
          white: "#f5f5f0",
          mute: "#9a9aa3",
          amber: "#f5a623",
          green: "#22c55e",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
    },
  },
  plugins: [],
};
export default config;
