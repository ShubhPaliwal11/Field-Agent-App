import { colors } from './theme';

/** Shared header and background look for every screen in the stack. */
export const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.card },
  headerTitleStyle: { fontWeight: '700' as const, color: colors.text },
  contentStyle: { backgroundColor: colors.bg },
};
