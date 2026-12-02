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
        ink: '#0A0A0D',
        panel: '#101014',
        raised: '#16161B',
        edge: '#24242B',
        mute: '#8B8B98',
        // The single accent.
        lime: '#C6FF3D',
        // Muted semantic colors. Used for state only.
        pink: '#EF6B6B',
        sun: '#E3B15A',
        tangerine: '#E3944F',
        violet: '#9A9AB0',
        cyan: '#9A9AB0',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        pulseDot: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        marquee: 'marquee 70s linear infinite',
        pulseDot: 'pulseDot 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
