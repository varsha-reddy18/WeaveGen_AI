/** WeaveGen AI design tokens (burgundy / cream / gold + vibrant handloom accents) */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: { DEFAULT: '#681C2B', dark: '#45121F', light: '#8A273B' },
        cream: '#FAF6EF',
        beige: '#EFE5D8',
        gold: { DEFAULT: '#C6A15B', light: '#E3C380' },
        ink: '#292323',
        teal: { loom: '#164E54' },
        indigo: { loom: '#1F2F5C' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 6px 24px rgba(69,18,31,0.08)',
        elevated: '0 14px 36px rgba(69,18,31,0.14)',
        glow: '0 0 24px rgba(198,161,91,0.28)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'float-slow': 'float-slow 5s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
      },
    },
  },
  plugins: [],
}
