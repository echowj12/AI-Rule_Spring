/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--canvas)',
        surface: 'var(--surface)',
        border: 'var(--border)',
        fg: 'var(--fg)',
        muted: 'var(--muted)',
        primary: {
          DEFAULT: 'var(--primary)',
          fg: 'var(--primary-fg)',
          hover: 'var(--primary-hover)',
          soft: 'var(--primary-soft)',
        },
        danger: 'var(--danger)',
        ok: 'var(--ok)',
        wait: 'var(--wait)',
        err: 'var(--err)',
      },
    },
  },
  plugins: [],
};
