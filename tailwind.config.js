/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'sans-serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'sans-serif'],
      },
      colors: {
        ink: '#0A0910',
        panel: '#13111E',
        raised: '#1B1829',
        edge: '#2A2640',
        mute: '#9A96B5',
        lime: '#C6FF3D',
        pink: '#FF4D8D',
        violet: '#7C5CFF',
        tangerine: '#FF8A1F',
        cyan: '#22D3EE',
        sun: '#FFD23F',
      },
      boxShadow: {
        pop: '0 10px 0 -2px rgba(0,0,0,0.35)',
        glow: '0 0 60px -10px rgba(198,255,61,0.45)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        marquee: { from: { transform: 'translate3d(0,0,0)' }, to: { transform: 'translate3d(-50%,0,0)' } },
        pulseDot: { '0%,100%': { opacity: 1, transform: 'scale(1)' }, '50%': { opacity: 0.4, transform: 'scale(0.7)' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s infinite',
        floaty: 'floaty 4s ease-in-out infinite',
        marquee: 'marquee 45s linear infinite',
        pulseDot: 'pulseDot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
