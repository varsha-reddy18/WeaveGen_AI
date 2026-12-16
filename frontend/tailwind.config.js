/** WeaveGen AI design tokens (burgundy / cream / gold textile theme) */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: { DEFAULT: '#681C2B', dark: '#45121F' },
        cream: '#FAF6EF',
        beige: '#EFE5D8',
        gold: '#C6A15B',
        ink: '#292323',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: { soft: '0 6px 24px rgba(69,18,31,0.08)' },
    },
  },
  plugins: [],
}
