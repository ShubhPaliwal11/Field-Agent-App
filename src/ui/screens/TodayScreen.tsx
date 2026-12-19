import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTodayScreen } from '../../core/hooks/useTodayScreen';
import { colors } from '../../styles/theme';
import { BOTTOM_BAR_SPACE, styles } from '../../styles/TodayScreen.styles';
import { DemoSwitch } from '../components/DemoSwitch';
import { SyncSummary } from '../components/SyncSummary';
import { VisitCard } from '../components/VisitCard';

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const screen = useTodayScreen();

  if (screen.loadState === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (screen.loadState === 'failed') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Couldn't read the visits saved on this phone.</Text>
        <Text style={styles.errorBody}>They have not been deleted. Try again, or restart the app.</Text>
        <Pressable style={styles.secondaryButton} onPress={screen.retryLoad} accessibilityRole="button">
          <Text style={styles.secondaryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <SectionList
        sections={screen.sections}
        keyExtractor={(visit) => visit.id}
        contentContainerStyle={[styles.list, { paddingBottom: BOTTOM_BAR_SPACE + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={screen.refreshing} onRefresh={screen.refresh} />}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            <SyncSummary text={screen.summary.text} tone={screen.summary.tone} />
            <DemoSwitch value={screen.simulatedOffline} onChange={screen.setSimulatedOffline} />
          </>
        }
        renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
        renderItem={({ item }) => <VisitCard visit={item} />}
        renderSectionFooter={({ section }) =>
          section.emptyText ? <Text style={styles.empty}>{section.emptyText}</Text> : null
        }
      />
      <View style={[styles.bottomBar, { paddingBottom: styles.bottomBar.paddingTop + insets.bottom }]}>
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
