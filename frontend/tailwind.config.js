/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0A0A0A',
        panel: '#141416',
        panel2: '#1B1B1E',
        line: '#26262B',
        accent: '#5EEAD4',
        amber2: '#FBBF24',
        rose2: '#FB7185',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] },
    },
  },
  plugins: [],
}
