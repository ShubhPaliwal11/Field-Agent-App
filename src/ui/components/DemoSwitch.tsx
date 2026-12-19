import { Switch, Text, View } from 'react-native';

import { styles } from '../../styles/DemoSwitch.styles';

/** Lets a reviewer show the no-signal path on a device that is always online. */
export function DemoSwitch({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.title}>Simulate no signal</Text>
        <Text style={styles.hint}>Demo switch: makes the fake server unreachable</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel="Simulate no signal" />
    </View>
  );
}
