import { ActivityIndicator, Text, View } from 'react-native';

import { styles } from '../../styles/SyncBadge.styles';
import { toneColors } from '../../styles/theme';
import type { SyncStatusText } from '../../utils/syncMessages';

/** Every visit says plainly whether the office has it yet. */
export function SyncBadge({ sync }: { sync: SyncStatusText }) {
  const { fg, bg } = toneColors[sync.tone];
  return (
    <View testID="sync-badge">
      <View style={[styles.badge, { backgroundColor: bg }]}>
        {sync.tone === 'busy' ? <ActivityIndicator size="small" color={fg} style={styles.spinner} /> : null}
        <Text style={[styles.badgeText, { color: fg }]}>{sync.label}</Text>
      </View>
      {sync.detail ? <Text style={styles.detail}>{sync.detail}</Text> : null}
    </View>
  );
}
