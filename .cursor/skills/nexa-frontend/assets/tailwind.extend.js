/**
 * Nexa Brand Guidelines v1.2 — Tailwind theme.extend fragment.
 * Merge into tailwind.config.{js,ts} theme.extend.
 * Do NOT also load tokens.css button classes if you style via these utilities
 * (pick one source of truth per project).
 *
 * Shadow pixel values and interaction colors are proposed, not brand-approved.
 */

module.exports = {
  colors: {
    nexa: {
      navy: '#0F172A',
      teal: {
        DEFAULT: '#159E8C',
        hover: '#128A7A',
        active: '#10766A',
      },
      sky: '#4DA3E0',
      sun: '#F2C94C',
      cream: '#FAF7F0',
      surface: '#EEF6F4', // derived
      border: '#E1E6EA', // derived
      success: '#16A34A',
      warning: '#F59E0B',
      error: {
        DEFAULT: '#DC2626',
        hover: '#C81E1E',
        active: '#B91C1C',
      },
      info: '#2563EB',
      disabled: {
        bg: '#E1E6EA',
        text: '#94A3B8',
      },
    },
  },
  textColor: {
    'nexa-primary': '#0F172A',
    'nexa-secondary': '#64748B',
  },
  backgroundColor: {
    'nexa-cream': '#FAF7F0',
    'nexa-surface': '#EEF6F4',
  },
  borderColor: {
    nexa: '#E1E6EA',
  },
  fontFamily: {
    'nexa-display': ['Literata', 'Georgia', 'serif'],
    'nexa-ui': ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
  },
  spacing: {
    'nexa-1': '4px',
    'nexa-2': '8px',
    'nexa-3': '12px',
    'nexa-4': '16px',
    'nexa-5': '24px',
    'nexa-6': '32px',
    'nexa-7': '48px',
    'nexa-8': '64px',
  },
  borderRadius: {
    'nexa-sm': '8px',
    'nexa-md': '12px',
    'nexa-lg': '16px',
    'nexa-xl': '24px',
  },
  boxShadow: {
    'nexa-card':
      '0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04)',
    'nexa-modal':
      '0 10px 25px rgba(15, 23, 42, 0.12), 0 4px 10px rgba(15, 23, 42, 0.08)',
    'nexa-floating':
      '0 20px 40px rgba(15, 23, 42, 0.16), 0 8px 16px rgba(15, 23, 42, 0.1)',
    'nexa-focus': '0 0 0 3px rgba(77, 163, 224, 0.45)',
  },
}
