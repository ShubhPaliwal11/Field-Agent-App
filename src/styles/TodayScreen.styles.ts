import { StyleSheet } from 'react-native';

import { colors, radius, space } from './theme';

/** Room at the bottom of the list so the last card isn't hidden behind the button. */
export const BOTTOM_BAR_SPACE = 96;

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  errorTitle: { fontSize: 17, fontWeight: '700', color: colors.red, textAlign: 'center' },
  errorBody: { marginTop: space.sm, fontSize: 15, color: colors.muted, textAlign: 'center' },
  list: { padding: space.lg },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.muted, marginTop: space.md, marginBottom: space.sm },
  empty: { fontSize: 15, color: colors.muted, paddingVertical: space.lg, textAlign: 'center' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.primaryText, fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.85 },
  secondaryButton: {
    marginTop: space.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
  },
  secondaryButtonText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
});
