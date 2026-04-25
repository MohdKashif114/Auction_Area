/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: '#0a0a0a',
        'surface-hover': '#141414',
        'text-primary': '#ffffff',
        'text-secondary': '#888888',
        accent: '#ffffff',
        'accent-hover': '#e5e5e5',
        success: '#00ff88',
        danger: '#ff3333',
        border: '#222222',
      },
      fontFamily: {
        space: ['"Space Grotesk"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

