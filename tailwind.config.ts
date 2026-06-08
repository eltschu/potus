import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-presidential': 'var(--gradient-presidential)',
        'gradient-gold': 'var(--gradient-gold)',
        'gradient-flag': 'var(--gradient-flag)',
      },
      boxShadow: {
        'presidential': 'var(--shadow-presidential)',
        'gold': 'var(--shadow-gold)',
        'paper': 'var(--shadow-paper)',
      },
      colors: {
        border: "hsl(var(--border))",
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up":   { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        "fade-in":   { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "fade-out":  { "0%": { opacity: "1", transform: "translateY(0)" }, "100%": { opacity: "0", transform: "translateY(10px)" } },
        "scale-in":  { "0%": { opacity: "0", transform: "scale(0.92)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        "slide-up":  { "0%": { opacity: "0", transform: "translateY(24px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "shimmer":   { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        "float":     { "0%,100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-12px)" } },
        "drift":     { "0%": { transform: "translate(0,0) rotate(0deg)" }, "50%": { transform: "translate(20px,-30px) rotate(180deg)" }, "100%": { transform: "translate(0,0) rotate(360deg)" } },
        "glow-pulse":{ "0%,100%": { opacity: "0.4", transform: "scale(1)" }, "50%": { opacity: "0.8", transform: "scale(1.05)" } },
        "blob-in":   { "0%": { opacity: "0", transform: "scale(0.3)", filter: "blur(20px)" }, "60%": { opacity: "1", transform: "scale(1.1)", filter: "blur(0px)" }, "100%": { opacity: "1", transform: "scale(1)", filter: "blur(0px)" } },
        "blob-out":  { "0%": { opacity: "1", transform: "scale(1)" }, "100%": { opacity: "0", transform: "scale(1.6)", filter: "blur(30px)" } },
        "quote-in":  { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "spin-slow": { from: { transform: "rotate(0deg)" }, to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
        "fade-in":   "fade-in 0.5s ease-out both",
        "fade-out":  "fade-out 0.3s ease-out both",
        "scale-in":  "scale-in 0.3s ease-out both",
        "slide-up":  "slide-up 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "shimmer":   "shimmer 3s linear infinite",
        "float":     "float 6s ease-in-out infinite",
        "drift":     "drift 18s ease-in-out infinite",
        "glow-pulse":"glow-pulse 4s ease-in-out infinite",
        "blob-in":   "blob-in 0.9s cubic-bezier(0.16,1,0.3,1) both",
        "blob-out":  "blob-out 0.6s ease-in both",
        "quote-in":  "quote-in 0.5s ease-out both",
        "spin-slow": "spin-slow 40s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
