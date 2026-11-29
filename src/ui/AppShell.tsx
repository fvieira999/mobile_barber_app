import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';

import { DashboardScreen } from './screens/DashboardScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { colors, font, touch } from './theme';

const TABS = [
  { key: 'register', label: 'Registar', Screen: RegisterScreen },
  { key: 'dashboard', label: 'Resumo', Screen: DashboardScreen },
  { key: 'history', label: 'Histórico', Screen: HistoryScreen },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function AppShell() {
  const [tab, setTab] = useState<TabKey>('register');
  const { Screen } = TABS.find((t) => t.key === tab)!;

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Screen />
      </View>
      <View style={styles.tabBar}>
        {TABS.map(({ key, label }) => {
          const selected = key === tab;
          return (
            <Pressable
              key={key}
              testID={`tab-${key}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setTab(key)}
              style={[styles.tab, selected && styles.tabSelected]}
            >
              <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingTop: StatusBar.currentHeight },
  content: { flex: 1 },
  tabBar: { flexDirection: 'row', backgroundColor: colors.card },
  tab: {
    flex: 1,
    minHeight: touch.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 3,
    borderTopColor: colors.border,
  },
  tabSelected: { borderTopColor: colors.primary },
  tabLabel: { fontSize: font.body, color: colors.muted },
  tabLabelSelected: { color: colors.primary, fontWeight: 'bold' },
});
