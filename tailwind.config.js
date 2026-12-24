/** Build config for Stargate's standalone Tailwind CLI (tailwindcss-v3). */
module.exports = {
  content: [
    './index.html',
    './app.js'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace']
      },
      colors: {
        void: '#040711',
        glass: {
          surface: 'rgba(13, 20, 38, 0.52)',
          elevated: 'rgba(20, 30, 56, 0.62)',
          border: 'rgba(255, 255, 255, 0.14)'
        },
        solotick: {
          cyan: '#22d3ee',
          indigo: '#6366f1',
          emerald: '#10b981',
          amber: '#f59e0b',
          rose: '#fb7185'
        }
      },
      animation: {
        floatSlow: 'floatSlow 7s ease-in-out infinite',
        shimmer: 'shimmer 2.8s linear infinite'
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        }
      }
    }
  },
  plugins: []
};
