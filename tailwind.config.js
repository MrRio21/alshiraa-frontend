/** @type {import('tailwindcss').Config} */
// Palette and type follow the GS TRANS UNITED identity (Identity Round 2):
// Deep Navy leads, Vivid Red is the ~5% spark (logo wedge, primary action,
// current milestone), supporting colours carry text and status.
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50:  '#F5F6F8',
          100: '#E2E6EE',
          200: '#C9D0DE',
          300: '#B5BFD3',
          400: '#7D8AA6',
          500: '#2A3550',
          600: '#16295A',
          700: '#0B1E44',
          800: '#0A1A3B',
          900: '#081430',
          950: '#050D20',
        },
        // Stock `blue-*` utilities (links, hover rows, highlights) follow the
        // brand navy instead of Tailwind's bright blue.
        blue: {
          50:  '#F0F2F7',
          100: '#E2E6EE',
          200: '#C9D0DE',
          300: '#B5BFD3',
          400: '#7D8AA6',
          500: '#2A3550',
          600: '#16295A',
          700: '#0B1E44',
          800: '#0A1A3B',
          900: '#081430',
          950: '#050D20',
        },
        brand: {
          DEFAULT: '#0B1E44',
          navy: '#0B1E44',
          red: '#EF5B64',
          'red-dark': '#DC3F49',
          midnight: '#081430',
          steel: '#5E6878',
          silver: '#B5BFD3',
          gray: '#E6E8EC',
          amber: '#F5A623',
          green: '#2E9B6A',
        },
        background: '#ffffff',
        foreground: '#081430',
        primary: {
          DEFAULT: '#0B1E44',
          foreground: '#ffffff',
        },
        secondary: {
          DEFAULT: '#F5F6F8',
          foreground: '#2A3550',
        },
        muted: {
          DEFAULT: '#F5F6F8',
          foreground: '#5E6878',
        },
        // Neutral on purpose: shadcn uses `accent` for hover/open surfaces.
        // Use `brand-red` explicitly for the red spark.
        accent: {
          DEFAULT: '#F5F6F8',
          foreground: '#081430',
        },
        destructive: {
          DEFAULT: '#EF5B64',
          foreground: '#ffffff',
        },
        border: '#E2E6EE',
        input: '#E2E6EE',
        ring: '#0B1E44',
        card: {
          DEFAULT: '#ffffff',
          foreground: '#081430',
        },
        popover: {
          DEFAULT: '#ffffff',
          foreground: '#081430',
        },
      },
      fontFamily: {
        // Latin text uses Inter; Arabic glyphs fall through to IBM Plex Sans Arabic.
        sans: ['Inter', 'IBM Plex Sans Arabic', 'Segoe UI', 'sans-serif'],
        // Headlines: Exo 2 for Latin, Noto Kufi Arabic for Arabic.
        display: ['Exo 2', 'Noto Kufi Arabic', 'IBM Plex Sans Arabic', 'sans-serif'],
        // Data voice: IDs, times, references, plates.
        mono: ['IBM Plex Mono', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      boxShadow: {
        card:  '0 0 0 1px rgb(11 30 68 / 0.05), 0 2px 8px rgb(11 30 68 / 0.06)',
        'card-hover': '0 0 0 1px rgb(11 30 68 / 0.07), 0 4px 16px rgb(11 30 68 / 0.10)',
        navy: '0 4px 14px rgba(11, 30, 68, 0.25)',
      },
      backgroundImage: {
        'navy-gradient': 'linear-gradient(135deg, #081430 0%, #0B1E44 100%)',
        'card-gradient': 'linear-gradient(135deg, #0B1E44 0%, #16295A 100%)',
        'success-gradient': 'linear-gradient(135deg, #237a53 0%, #2E9B6A 100%)',
        'warning-gradient': 'linear-gradient(135deg, #c98510 0%, #F5A623 100%)',
        'info-gradient': 'linear-gradient(135deg, #2A3550 0%, #5E6878 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'count-up': 'countUp 0.5s ease-out',
        float: 'float 6s ease-in-out infinite',
        'float-delayed': 'float-delayed 8s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        'float-delayed': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-15px)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
