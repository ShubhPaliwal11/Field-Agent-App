import { StyleSheet } from 'react-native';

import { colors, radius, space } from './theme';

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    marginBottom: space.md,
  },
  row: { flexDirection: 'row' },
  main: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  shop: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text, marginRight: space.sm },
  time: { fontSize: 13, color: colors.muted },
  outcome: { marginTop: 2, fontSize: 14, fontWeight: '600', color: colors.primary },
  note: { marginTop: space.xs, fontSize: 14, color: colors.text, lineHeight: 20 },
  location: { marginTop: space.xs, fontSize: 12, fontWeight: '600' },
  photo: { width: 64, height: 64, borderRadius: radius.md, marginLeft: space.md, backgroundColor: colors.greyBg },
  footer: { marginTop: space.md },
});
