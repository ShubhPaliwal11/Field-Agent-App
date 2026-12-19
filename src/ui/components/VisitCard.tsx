import { Image, Text, View } from 'react-native';

import { toneColors } from '../../styles/theme';
import { styles } from '../../styles/VisitCard.styles';
import type { VisitCardModel } from '../../utils/visitSections';
import { SyncBadge } from './SyncBadge';

export function VisitCard({ visit }: { visit: VisitCardModel }) {
  return (
    <View style={styles.card} testID="visit-card">
      <View style={styles.row}>
        <View style={styles.main}>
          <View style={styles.titleRow}>
            <Text style={styles.shop} numberOfLines={1}>
              {visit.shopName}
            </Text>
            <Text style={styles.time}>{visit.whenLabel}</Text>
          </View>
          <Text style={styles.outcome}>{visit.outcomeLabel}</Text>
          {visit.note ? (
            <Text style={styles.note} numberOfLines={3}>
              {visit.note}
            </Text>
          ) : null}
          <Text style={[styles.location, { color: toneColors[visit.location.tone].fg }]} testID="visit-location">
            {visit.location.text}
          </Text>
        </View>
        {visit.photoUri ? (
          <Image source={{ uri: visit.photoUri }} style={styles.photo} accessibilityLabel="Shop photo" />
        ) : null}
      </View>
      <View style={styles.footer}>
        <SyncBadge sync={visit.sync} />
      </View>
    </View>
  );
}
