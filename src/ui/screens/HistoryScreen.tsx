import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '../../domain/dates';
import { formatCents } from '../../domain/money';
import { SERVICE_LABELS, type Sale } from '../../domain/types';
import { useSales } from '../../state/SalesContext';
import { colors, font } from '../theme';

const LIMIT = 100;

export function HistoryScreen() {
  const { repo, revision, notifyChanged } = useSales();
  const [sales, setSales] = useState<Sale[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    repo
      .listRecent(LIMIT)
      .then((rows) => {
        if (!alive) return;
        setSales(rows);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [repo, revision]);

  async function remove(id: number) {
    try {
      await repo.deleteSale(id);
      notifyChanged();
    } catch {
      Alert.alert('Erro', 'Não foi possível apagar.');
    }
  }

  function confirmRemove(sale: Sale) {
    Alert.alert(
      'Apagar registo?',
      `${SERVICE_LABELS[sale.service]} · ${formatCents(sale.amountCents)} · ${formatDateTime(sale.createdAt)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Apagar', style: 'destructive', onPress: () => remove(sale.id) },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Histórico</Text>
      <Text style={styles.subtitle}>Últimos {LIMIT} registos</Text>

      {failed ? (
        <Text style={styles.error}>Não foi possível carregar os dados.</Text>
      ) : !sales ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <FlatList
          testID="history-list"
          data={sales}
          keyExtractor={(sale) => String(sale.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.subtitle}>Ainda não há registos.</Text>}
          renderItem={({ item }) => (
            <View testID={`history-item-${item.id}`} style={styles.item}>
              <View style={styles.info}>
                <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
                <Text style={styles.service}>{SERVICE_LABELS[item.service]}</Text>
              </View>
              <Text style={styles.amount}>{formatCents(item.amountCents)}</Text>
              <Pressable
                testID={`delete-${item.id}`}
                accessibilityRole="button"
                onPress={() => confirmRemove(item)}
                style={styles.delete}
              >
                <Text style={styles.deleteLabel}>Apagar</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 8 },
  title: { fontSize: font.title, fontWeight: 'bold', color: colors.text },
  subtitle: { fontSize: font.body, color: colors.muted },
  error: { fontSize: font.body, color: colors.danger },
  list: { gap: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
  },
  info: { flex: 1 },
  date: { fontSize: 14, color: colors.muted },
  service: { fontSize: font.body, color: colors.text },
  amount: { fontSize: font.body, fontWeight: 'bold', color: colors.text },
  delete: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  deleteLabel: { fontSize: font.body, color: colors.danger },
});
