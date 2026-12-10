/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#081725",
        panel: "#10243a",
        accent: "#bce9f5",
        festive: "#bb5967",
        muted: "#afbfcb",
      },
      fontFamily: {
        display: ["'Trebuchet MS'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
