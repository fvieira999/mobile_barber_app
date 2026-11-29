import { StyleSheet, Text, View } from 'react-native';

import { formatCents } from '../../domain/money';
import { colors, font } from '../theme';

export interface BarDatum {
  label: string;
  valueCents: number;
  color?: string;
}

interface Props {
  title: string;
  data: BarDatum[];
  testID: string;
}

export function BarChart({ title, data, testID }: Props) {
  const max = Math.max(0, ...data.map((d) => d.valueCents));

  return (
    <View testID={testID} style={styles.chart}>
      <Text style={styles.title}>{title}</Text>
      {max === 0 ? (
        <Text style={styles.empty}>Sem dados</Text>
      ) : (
        data.map(({ label, valueCents, color = colors.primary }) => (
          <View key={label} style={styles.row} accessible accessibilityLabel={`${label}: ${formatCents(valueCents)}`}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${Math.round((valueCents / max) * 100)}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.value}>{formatCents(valueCents)}</Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { padding: 12, gap: 8, borderRadius: 12, backgroundColor: colors.card },
  title: { fontSize: font.body, fontWeight: 'bold', color: colors.text },
  empty: { fontSize: font.body, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { width: 64, fontSize: 14, color: colors.text },
  track: { flex: 1 },
  bar: { height: 20, borderRadius: 4 },
  value: { minWidth: 72, textAlign: 'right', fontSize: 14, color: colors.text },
});
