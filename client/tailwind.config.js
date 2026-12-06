/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg-primary)',
        bg2: 'var(--bg-secondary)',
        surface: 'var(--surface)',
        line: 'var(--border-color)',
        fg: 'var(--text-primary)',
        fg2: 'var(--text-secondary)',
        muted: 'var(--text-muted)',
        accent: 'var(--accent)',
        'accent-contrast': 'var(--accent-contrast)',
        gold: '#f59e0b',
        success: 'var(--success)',
        danger: 'var(--danger)',
      },
      borderRadius: { card: 'var(--radius)' },
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
    },
  },
  plugins: [],
};
