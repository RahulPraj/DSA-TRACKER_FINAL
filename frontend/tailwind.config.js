/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body   : ['"DM Sans"', 'sans-serif'],
        mono   : ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        // ── Design tokens ──────────────────────────────
        bg: {
          base  : '#05070a',
          raised: '#0c0f14',
          card  : '#111620',
          hover : '#161d2a',
          border: '#1e2736',
          line  : '#243040',
        },
        ink: {
          base : '#e2eaf5',
          dim  : '#8b9bbf',
          muted: '#4a5878',
          faint: '#2a3449',
        },
        // ── Accent: electric violet + cyan ─────────────
        violet: {
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        cyan: {
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
        },
        // ── Semantic ───────────────────────────────────
        success: '#34d399',
        warning: '#fbbf24',
        danger : '#f87171',
      },
      animation: {
        'fade-up'  : 'fadeUp 0.3s ease forwards',
        'fade-in'  : 'fadeIn 0.2s ease forwards',
        'slide-in' : 'slideIn 0.28s cubic-bezier(0.16,1,0.3,1) forwards',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeUp  : { from:{ opacity:0, transform:'translateY(8px)' }, to:{ opacity:1, transform:'translateY(0)' } },
        fadeIn  : { from:{ opacity:0 }, to:{ opacity:1 } },
        slideIn : { from:{ opacity:0, transform:'scale(0.97) translateY(6px)' }, to:{ opacity:1, transform:'scale(1) translateY(0)' } },
        pulseDot: { '0%,100%':{ opacity:1 }, '50%':{ opacity:0.25 } },
      },
      boxShadow: {
        'glow-violet': '0 0 24px rgba(139,92,246,0.2)',
        'glow-cyan'  : '0 0 20px rgba(34,211,238,0.15)',
        'card'       : '0 2px 8px rgba(0,0,0,0.5)',
        'modal'      : '0 8px 32px rgba(0,0,0,0.6)',
      },
    },
  },
  plugins: [],
};
