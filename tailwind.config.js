/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
      boxShadow: {
        notebook: "0 24px 80px rgba(45, 42, 38, 0.13)",
        task: "0 10px 24px rgba(45, 42, 38, 0.08)",
      },
    },
  },
  plugins: [],
};
