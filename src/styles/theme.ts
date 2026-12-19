import type { Tone } from '../utils/syncMessages';

// High contrast and big tap targets: this is used outdoors, often one-handed.
export const colors = {
  bg: '#F3F4F6',
  card: '#FFFFFF',
  border: '#E5E7EB',
  text: '#111827',
  muted: '#4B5563',
  placeholder: '#9CA3AF',
  primary: '#1D4ED8',
  primaryText: '#FFFFFF',
  green: '#166534',
  greenBg: '#DCFCE7',
  amber: '#92400E',
  amberBg: '#FEF3C7',
  grey: '#374151',
  greyBg: '#E5E7EB',
  blue: '#1E40AF',
  blueBg: '#DBEAFE',
  red: '#B91C1C',
  redBg: '#FEE2E2',
  dark: '#1F2937',
  white: '#FFFFFF',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 6, md: 10, lg: 14 };

/** Colours for each message tone used by badges and the summary banner. */
export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  good: { fg: colors.green, bg: colors.greenBg },
  busy: { fg: colors.blue, bg: colors.blueBg },
  neutral: { fg: colors.grey, bg: colors.greyBg },
  warning: { fg: colors.amber, bg: colors.amberBg },
  offline: { fg: colors.white, bg: colors.dark },
};
