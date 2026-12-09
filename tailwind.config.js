/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        // UI UX Pro Max "Gaming Bold" pairing
        body: ["\"Chakra Petch\"", "sans-serif"],
        headline: ["\"Russo One\"", "sans-serif"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "tile-reveal": {
          "0%": { transform: "scale(0.8) rotateY(90deg)", opacity: "0" },
          "70%": { transform: "scale(1.1) rotateY(-10deg)", opacity: "1" },
          "100%": { transform: "scale(1) rotateY(0deg)", opacity: "1" },
        },
        "mine-explosion": {
          "0%": { transform: "scale(0.5)", opacity: "0.5", filter: "blur(5px)" },
          "50%": { transform: "scale(1.2)", opacity: "1", filter: "blur(0px)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "tile-reveal": "tile-reveal 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
        "mine-explosion": "mine-explosion 0.3s ease-out forwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
