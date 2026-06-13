import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'pitch-green':   '#16A83C',
        'amber':         '#F5A623',
        'pixel-red':     '#E81E1E',
        'navy':          '#0D1B2A',
        'navy-deep':     '#070E17',
        'navy-mid':      '#111F30',
        'gray-arcade':   '#3A4A5C',
        'pixel-white':   '#F0EDE8',
        'green-pressed': '#0A5C1E',
        'red-deep':      '#7A0000',
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        body:  ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
