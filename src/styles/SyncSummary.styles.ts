import { StyleSheet } from 'react-native';

import { radius, space } from './theme';

export const styles = StyleSheet.create({
  summary: { borderRadius: radius.md, padding: space.md, marginBottom: space.md },
  summaryText: { fontSize: 15, fontWeight: '600', lineHeight: 21 },
});
