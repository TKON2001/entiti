import type { Config } from 'tailwindcss';

export default {
  content: ['./sidepanel.html', './popup.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        entiti: {
          background: '#050505',
          panel: '#0D0D0D',
          card: '#151515',
          cardHover: '#1E1E1E',
          accent: '#B8FF2C',
          success: '#22C55E',
          warning: '#FACC15',
          error: '#EF4444'
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      boxShadow: {
        focus: '0 0 0 1px rgba(184,255,44,0.8), 0 0 0 4px rgba(184,255,44,0.12)'
      }
    }
  },
  plugins: []
} satisfies Config;
