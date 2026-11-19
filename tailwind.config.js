import colors from 'tailwindcss/colors';

// The look of mostahub.com (its docs/design-rules.md, sections 3 and 5): the Insights pages' dark navy frame, a blue accent,
// Inter for text, Big Shoulders Display for display, Vazirmatn for Persian, and no monospace. The app's classes stay as written;
// the palettes below map them onto the site's tokens.
const text = ['Inter', 'Vazirmatn', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'];

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class', // set on <html> from the reader's mostahub.com display setting
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: text,
        mono: text,
        display: ['Big Shoulders Display', ...text],
      },
      colors: {
        // site tokens: bg #0f1729, surface #131c2e, line #222d40, muted #9fb0c8
        slate: { ...colors.slate, 400: '#9fb0c8', 800: '#222d40', 900: '#131c2e', 950: '#0f1729' },
        sky: colors.blue, // accent #60a5fa (blue-400); buttons blue-600 with white text, 5.2:1
      }
    },
  },
  plugins: [],
}
