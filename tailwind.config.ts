import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effafa",
          100: "#dff5f5",
          200: "#bdebed",
          300: "#95dcdf",
          400: "#76cdd0",
          500: "#58b9bd",
          600: "#3b9ea3",
          700: "#2d7e83",
          800: "#28666a",
          900: "#245458",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
