import { Image, StyleSheet, Text, View } from 'react-native';

import { OUTCOME_LABELS, type VisitView } from '../domain/visit';
import { SyncBadge } from './SyncBadge';
import { colors, radius, space } from './theme';

export function VisitCard({ visit, now, showDate }: { visit: VisitView; now: number; showDate?: boolean }) {
  const created = new Date(visit.createdAt);
  const when = showDate
    ? created.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.main}>
          <View style={styles.titleRow}>
            <Text style={styles.shop} numberOfLines={1}>
              {visit.shopName}
            </Text>
            <Text style={styles.time}>{when}</Text>
          </View>
          <Text style={styles.outcome}>{OUTCOME_LABELS[visit.outcome]}</Text>
          {visit.note ? (
            <Text style={styles.note} numberOfLines={3}>
              {visit.note}
            </Text>
          ) : null}
        </View>
        {visit.photoUri ? (
          <Image source={{ uri: visit.photoUri }} style={styles.photo} accessibilityLabel="Shop photo" />
        ) : null}
      </View>
      <View style={styles.footer}>
        <SyncBadge visit={visit} now={now} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  photo: { width: 64, height: 64, borderRadius: radius.md, marginLeft: space.md, backgroundColor: colors.greyBg },
  footer: { marginTop: space.md },
});
