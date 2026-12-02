import type { Config } from 'tailwindcss';
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { success: '#057642', 'success-container': '#E6F4EC', warning: '#B24020', light: { primary: '#99462A', 'on-primary': '#FFFFFF', 'primary-container': '#D97757', secondary: '#805345', 'secondary-container': '#FFC4B2', tertiary: '#006B5F', 'tertiary-container': '#09A493', error: '#BA1A1A', background: '#FFFFFF', surface: '#FFFFFF', 'surface-container-lowest': '#FFFFFF', 'surface-container-low': '#FFF1ED', 'surface-container': '#FCEAE5', 'surface-container-high': '#F6E4E0', 'surface-container-highest': '#F0DFDA', 'on-surface': '#221A17', 'on-surface-variant': '#55433D', outline: '#88726C', 'outline-variant': '#DBC1B9' } },
    fontFamily: { display: ['Roboto', 'sans-serif'], headline: ['Roboto', 'sans-serif'], title: ['Roboto', 'sans-serif'], body: ['Roboto', 'sans-serif'], label: ['Roboto', 'sans-serif'], mono: ['Roboto', 'sans-serif'] },
    fontSize: { 'display-lg': ['38px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '600' }], 'headline-lg': ['30px', { lineHeight: '36px', fontWeight: '600' }], 'headline-md': ['24px', { lineHeight: '30px', fontWeight: '600' }], 'headline-sm': ['20px', { lineHeight: '26px', fontWeight: '600' }], 'title-lg': ['18px', { lineHeight: '24px', fontWeight: '600' }], 'title-md': ['16px', { lineHeight: '22px', fontWeight: '600' }], 'title-sm': ['14px', { lineHeight: '20px', fontWeight: '600' }], 'body-md': ['14px', { lineHeight: '20px' }], 'body-sm': ['12px', { lineHeight: '16px' }], 'label-md': ['12px', { lineHeight: '16px', fontWeight: '600' }] },
    spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '12px', 'gutter-lg': '16px', 'gutter-xl': '24px', section: '32px', 'page-margin': '24px' },
    borderRadius: { sm: '4px', DEFAULT: '8px', md: '12px', lg: '16px', xl: '24px' },
    boxShadow: { card: '0 1px 3px rgba(34,26,23,.06)' },
    transitionDuration: { 'state-change': '120ms', 'surface-enter': '200ms' }
  } }
} satisfies Config;

