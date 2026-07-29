import type { Config } from "tailwindcss";

// Accessibility-first design tokens — base font size and minimum touch
// targets are set here so EVERY component inherits them by default,
// rather than retrofitting accessibility later.
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontSize: {
        base: ["18px", "1.6"], // larger-than-default base for readability
      },
      colors: {
        brand: {
          DEFAULT: "#1d4ed8",
          dark: "#1e3a8a",
        },
      },
      minHeight: {
        touch: "44px",
      },
    },
  },
  plugins: [],
};
export default config;
