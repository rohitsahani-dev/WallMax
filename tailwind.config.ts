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
        // Brushed Cognac-Bronze & Champagne Architectural accent palette
        gold: {
          50: "#fbf7f1",
          100: "#f3e7d6",
          300: "#d4ae80",
          500: "#a86b34",
          700: "#824f22",
          900: "#3b210b"
        },
        // Gallery Obsidian Charcoal & Warm Stone architectural neutrals
        pine: {
          50: "#f5f3ef",
          100: "#e7e3dc",
          300: "#9b958c",
          500: "#46433f",
          700: "#262523",
          900: "#17171a",
          950: "#0d0d10"
        }
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)"
      },
      boxShadow: {
        premium: "0 20px 55px -16px rgba(13, 13, 16, 0.14)",
        gold: "0 10px 28px -8px rgba(168, 107, 52, 0.28)"
      },
      backgroundImage: {
        "luxury-line":
          "linear-gradient(135deg, rgba(23,23,26,0.04), rgba(168,107,52,0.09))"
      }
    }
  },
  plugins: [typography]
};

export default config;
