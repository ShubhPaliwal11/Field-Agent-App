import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isSameLocalDay, type VisitView } from '../domain/visit';
import { useNetwork, useServices, useVisits } from '../state/ServicesContext';
import { colors, radius, space } from '../ui/theme';
import { useNow } from '../ui/useNow';
import { VisitCard } from '../ui/VisitCard';

type Section = { key: 'today' | 'earlier'; title: string; data: VisitView[] };

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { repository, network } = useServices();
  const { visits, loadState } = useVisits();
  const { online, simulatedOffline } = useNetwork();
  const countingDown = visits.some((v) => v.status === 'retrying');
  const now = useNow(countingDown ? 1_000 : 30_000);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date(now);
  const todays = visits.filter((v) => isSameLocalDay(new Date(v.createdAt), today));
  // Older visits drop off the list once synced, but never while they're still unsent.
  const olderUnsent = visits.filter((v) => !isSameLocalDay(new Date(v.createdAt), today) && v.status !== 'synced');
  const unsent = visits.filter((v) => v.status !== 'synced').length;

  const sections: Section[] = [{ key: 'today', title: today.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }), data: todays }];
  if (olderUnsent.length > 0) sections.push({ key: 'earlier', title: 'Earlier days · not sent yet', data: olderUnsent });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await repository.syncNow({ force: true });
    } finally {
      setRefreshing(false);
    }
  }, [repository]);

  if (loadState !== 'ready') {
    return (
      <View style={styles.centered}>
        {loadState === 'loading' ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <Text style={styles.errorTitle}>Couldn't read the visits saved on this phone.</Text>
            <Text style={styles.errorBody}>They have not been deleted. Try again, or restart the app.</Text>
            <Pressable style={styles.secondaryButton} onPress={() => void repository.init()}>
              <Text style={styles.secondaryButtonText}>Try again</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(v) => v.id}
        contentContainerStyle={[styles.list, { paddingBottom: 96 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            <SyncSummary online={online} unsent={unsent} total={visits.length} />
            <View style={styles.demoRow}>
              <View style={styles.demoText}>
                <Text style={styles.demoTitle}>Simulate no signal</Text>
                <Text style={styles.demoHint}>Demo switch: makes the fake server unreachable</Text>
              </View>
              <Switch
                value={simulatedOffline}
                onValueChange={(v) => network.setSimulatedOffline(v)}
                accessibilityLabel="Simulate no signal"
              />
            </View>
          </>
        }
        renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
        renderItem={({ item, section }) => <VisitCard visit={item} now={now} showDate={section.key === 'earlier'} />}
        renderSectionFooter={({ section }) =>
          section.key === 'today' && section.data.length === 0 ? (
            <Text style={styles.empty}>No visits logged today yet.</Text>
          ) : null
        }
      />
      <View style={[styles.bottomBar, { paddingBottom: space.md + insets.bottom }]}>
        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          onPress={() => router.push('/log')}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>+  Log a visit</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SyncSummary({ online, unsent, total }: { online: boolean; unsent: number; total: number }) {
  let text: string;
  let color = colors.green;
  let bg = colors.greenBg;
  const visitsWord = (n: number) => `${n} ${n === 1 ? 'visit' : 'visits'}`;

  if (!online) {
    text =
      unsent > 0
        ? `No signal. ${visitsWord(unsent)} saved on this phone will send when signal returns.`
        : 'No signal. New visits are saved on this phone and sent later.';
    color = '#FFFFFF';
    bg = colors.dark;
  } else if (unsent > 0) {
    text = `${visitsWord(unsent)} not sent yet. Retrying automatically. Pull down to retry now.`;
    color = colors.amber;
    bg = colors.amberBg;
  } else {
    text = total === 0 ? 'Online. Nothing waiting to send.' : 'All visits sent.';
  }

  return (
    <View style={[styles.summary, { backgroundColor: bg }]} accessibilityLiveRegion="polite">
      <Text style={[styles.summaryText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  errorTitle: { fontSize: 17, fontWeight: '700', color: colors.red, textAlign: 'center' },
  errorBody: { marginTop: space.sm, fontSize: 15, color: colors.muted, textAlign: 'center' },
  list: { padding: space.lg },
  summary: { borderRadius: radius.md, padding: space.md, marginBottom: space.md },
  summaryText: { fontSize: 15, fontWeight: '600', lineHeight: 21 },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.sm,
  },
  demoText: { flex: 1 },
  demoTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  demoHint: { fontSize: 12, color: colors.muted },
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
