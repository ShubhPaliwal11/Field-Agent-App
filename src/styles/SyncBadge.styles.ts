import { StyleSheet } from 'react-native';

import { colors, radius, space } from './theme';

export const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
  },
  badgeText: { fontSize: 13, fontWeight: '600' },
  spinner: { marginRight: space.xs, transform: [{ scale: 0.7 }] },
  detail: { marginTop: space.xs, fontSize: 12, color: colors.muted },
});
