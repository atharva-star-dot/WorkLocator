import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'brand-teal': '#0F766E',
        'brand-teal-dark': '#115E59',
        'brand-saffron': '#F97316',
        'brand-saffron-dark': '#C2410C',
        ink: '#111827',
        muted: '#4B5563',
        surface: '#FFFFFF',
        canvas: '#F8FAFC',
        line: '#E5E7EB',
        success: '#15803D',
        warning: '#CA8A04',
        danger: '#DC2626',
      },
      fontFamily: {
        sans: ['var(--font-noto-sans)', 'var(--font-noto-devanagari)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
