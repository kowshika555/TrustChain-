/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#080D1A',
          secondary: '#0D1526',
          card: '#101A2E',
          elevated: '#17243A',
        },
        cyber: {
          cyan: '#00D4FF',
          blue: '#2563EB',
          purple: '#8B5CF6',
          safe: '#00E5B0',
          threat: '#FF4D6D',
          warn: '#FBBF24',
        },
        ink: {
          primary: '#F1F5F9',
          secondary: '#94A3B8',
        },
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(0, 212, 255, 0.25), 0 8px 32px rgba(0, 212, 255, 0.08)',
        'glow-strong': '0 0 0 1px rgba(0, 212, 255, 0.5), 0 0 28px rgba(0, 212, 255, 0.18)',
        'glow-safe': '0 0 0 1px rgba(0, 229, 176, 0.35), 0 0 20px rgba(0, 229, 176, 0.12)',
        'glow-threat': '0 0 0 1px rgba(255, 77, 109, 0.4), 0 0 20px rgba(255, 77, 109, 0.14)',
        'glow-warn': '0 0 0 1px rgba(251, 191, 36, 0.35), 0 0 20px rgba(251, 191, 36, 0.1)',
      },
      backgroundImage: {
        'cyber-grid':
          'linear-gradient(to right, rgba(0, 212, 255, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 212, 255, 0.04) 1px, transparent 1px)',
        'hero-radial':
          'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(0, 212, 255, 0.12), rgba(37, 99, 235, 0.08) 40%, transparent 72%)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan-line': 'scanLine 3.5s linear infinite',
      },
      keyframes: {
        scanLine: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '15%': { opacity: '0.6' },
          '85%': { opacity: '0.6' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
