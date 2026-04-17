import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#d94343",
        ink: "#202124",
        muted: "#5f6368",
        surface: "#ffffff",
        wash: "#f7f9fb",
      },
    },
  },
  plugins: [],
};

export default config;
