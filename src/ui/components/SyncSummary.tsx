import { Text, View } from 'react-native';

import { styles } from '../../styles/SyncSummary.styles';
import { toneColors } from '../../styles/theme';
import type { Tone } from '../../utils/syncMessages';

/** The banner at the top of the list. */
export function SyncSummary({ text, tone }: { text: string; tone: Tone }) {
  const { fg, bg } = toneColors[tone];
  return (
    <View style={[styles.summary, { backgroundColor: bg }]} accessibilityLiveRegion="polite" testID="sync-summary">
      <Text style={[styles.summaryText, { color: fg }]}>{text}</Text>
    </View>
  );
}
