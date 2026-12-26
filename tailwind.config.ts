import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/hooks/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1240px"
      }
    },
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Playfair Display'", "Georgia", "serif"],
        serif: ["'Playfair Display'", "Georgia", "serif"]
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))"
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))"
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))"
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))"
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))"
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))"
        },
        // Modern Architectural Luxury semantic tokens
        ivory: "#F5F3EE",
        stone: "#D8D3C9",
        charcoal: "#252622",
        "warm-grey": "#77766F",
        bronze: {
          DEFAULT: "#A47755",
          light: "#C4A48A",
          dark: "#7E583B"
        },
        // Muted Bronze scale mapped cleanly onto shared accent utilities (no yellow/gold)
        gold: {
          50: "#F5F3EE",
          100: "#EAE5DC",
          300: "#C4A48A",
          500: "#A47755",
          700: "#7E583B",
          900: "#3E2B1C"
        },
        // Warm Ivory -> Natural Stone -> Warm Grey -> Soft Charcoal neutral scale
        pine: {
          50: "#F5F3EE",
          100: "#D8D3C9",
          300: "#A8A69E",
          500: "#77766F",
          700: "#363732",
          900: "#252622",
          950: "#252622"
        }
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)"
      },
      boxShadow: {
        premium: "0 18px 48px -18px rgba(37, 38, 34, 0.12)",
        gold: "0 10px 26px -10px rgba(164, 119, 85, 0.18)"
      },
      backgroundImage: {
        "luxury-line":
          "linear-gradient(135deg, rgba(37,38,34,0.03), rgba(164,119,85,0.06))"
      }
    }
  },
  plugins: [typography]
};

export default config;
