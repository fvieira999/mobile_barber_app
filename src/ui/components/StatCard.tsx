import { StyleSheet, Text, View } from 'react-native';

import { colors, font } from '../theme';

interface Props {
  label: string;
  value: string;
  testID: string;
}

export function StatCard({ label, value, testID }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text testID={testID} style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.card },
  label: { fontSize: 14, color: colors.muted },
  value: { fontSize: font.title, fontWeight: 'bold', color: colors.text },
});
