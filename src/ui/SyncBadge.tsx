import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { VisitView } from '../domain/visit';
import { colors, radius, space } from './theme';
import { formatWait } from './useNow';

/** Every visit says plainly whether the office has it yet. */
export function SyncBadge({ visit, now }: { visit: VisitView; now: number }) {
  switch (visit.status) {
    case 'synced':
      return <Badge text="✓ Synced" color={colors.green} bg={colors.greenBg} />;
    case 'syncing':
      return <Badge text="Sending…" color={colors.blue} bg={colors.blueBg} busy />;
    case 'waiting':
      return <Badge text="Saved on phone · not sent yet" color={colors.grey} bg={colors.greyBg} />;
    case 'retrying': {
      const wait = visit.nextAttemptAt ? Date.parse(visit.nextAttemptAt) - now : 0;
      return (
        <View>
          <Badge text={`Not sent · retrying ${formatWait(wait)}`} color={colors.amber} bg={colors.amberBg} />
          <Text style={styles.detail}>
            {visit.lastError ?? 'Failed'} · {visit.failedAttempts} {visit.failedAttempts === 1 ? 'try' : 'tries'} so
            far · saved on phone
          </Text>
        </View>
      );
    }
  }
}

function Badge({ text, color, bg, busy }: { text: string; color: string; bg: string; busy?: boolean }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]} accessibilityRole="text" accessibilityLabel={text}>
      {busy ? <ActivityIndicator size="small" color={color} style={styles.spinner} /> : null}
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
