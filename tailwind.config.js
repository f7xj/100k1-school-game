/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#11131b",
        panel: "#1a1d28",
        accent: "#b8f36b",
        muted: "#a6a8b3",
      },
      fontFamily: {
        display: ["'Trebuchet MS'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
