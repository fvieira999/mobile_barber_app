import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { buildInsights } from '../../domain/insights';
import { formatCents } from '../../domain/money';
import {
  buildBuckets,
  getPeriodRange,
  getPreviousRange,
  PERIOD_KEYS,
  PERIOD_LABELS,
  type PeriodKey,
} from '../../domain/periods';
import { filterByService, summarize, totalsByBucket, totalsByService } from '../../domain/stats';
import { SERVICE_LABELS, SERVICE_TYPES, type Sale, type ServiceFilter } from '../../domain/types';
import { useSales } from '../../state/SalesContext';
import { BarChart } from '../components/BarChart';
import { Chip } from '../components/Chip';
import { StatCard } from '../components/StatCard';
import { colors, font } from '../theme';

const FILTERS: { key: ServiceFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  ...SERVICE_TYPES.map((key) => ({ key, label: SERVICE_LABELS[key] })),
];

interface Data {
  /** período e instante com que os dados foram lidos, para os cálculos nunca os misturarem */
  period: PeriodKey;
  now: Date;
  current: Sale[];
  previous: Sale[] | null;
  firstSaleAt: number | null;
}

function deriveView(data: Data, filter: ServiceFilter) {
  const current = filterByService(data.current, filter);
  const previous = data.previous && filterByService(data.previous, filter);
  const buckets = buildBuckets(data.period, data.now, data.firstSaleAt);
  const bucketTotals = totalsByBucket(current, buckets);
  return {
    summary: summarize(current),
    byService: totalsByService(current),
    evolution: buckets.map((b, i) => ({ label: b.label, valueCents: bucketTotals[i] })),
    insights: buildInsights({ periodKey: data.period, filter, current, previous, buckets }),
  };
}

export function DashboardScreen() {
  const { repo, revision } = useSales();
  const [period, setPeriod] = useState<PeriodKey>('week');
  const [filter, setFilter] = useState<ServiceFilter>('all');
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      const now = new Date();
      const range = getPeriodRange(period, now);
      const prevRange = getPreviousRange(period, now);
      const [current, previous, firstSaleAt] = await Promise.all([
        repo.listSalesBetween(range.start, range.end),
        prevRange ? repo.listSalesBetween(prevRange.start, prevRange.end) : Promise.resolve(null),
        repo.getFirstSaleAt(),
      ]);
      if (!alive) return; // chegou uma resposta de um período já abandonado
      setData({ period, now, current, previous, firstSaleAt });
      setFailed(false);
    }
    load().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [period, revision, repo]);

  const view = useMemo(() => (data ? deriveView(data, filter) : null), [data, filter]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumo</Text>

      <View style={styles.chips}>
        {PERIOD_KEYS.map((key) => (
          <Chip
            key={key}
            testID={`period-${key}`}
            label={PERIOD_LABELS[key]}
            selected={key === period}
            onPress={() => setPeriod(key)}
          />
        ))}
      </View>
      <View style={styles.chips}>
        {FILTERS.map(({ key, label }) => (
          <Chip
            key={key}
            testID={`filter-${key}`}
            label={label}
            selected={key === filter}
            onPress={() => setFilter(key)}
          />
        ))}
      </View>

      {failed ? (
        <Text style={styles.error}>Não foi possível carregar os dados.</Text>
      ) : !view ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <>
          <View style={styles.cards}>
            <StatCard testID="stat-total" label="Total" value={formatCents(view.summary.totalCents)} />
            <StatCard testID="stat-count" label="Clientes" value={String(view.summary.count)} />
            <StatCard testID="stat-average" label="Média" value={formatCents(view.summary.averageCents)} />
          </View>

          {filter === 'all' && (
            <BarChart
              testID="chart-services"
              title="Por serviço"
              data={SERVICE_TYPES.map((type) => ({
                label: SERVICE_LABELS[type],
                valueCents: view.byService[type],
                color: colors[type],
              }))}
            />
          )}

          {view.evolution.length > 0 && (
            <BarChart testID="chart-evolution" title="Evolução" data={view.evolution} />
          )}

          <View testID="insights" style={styles.insights}>
            <Text style={styles.insightsTitle}>Observações</Text>
            {view.insights.map((line) => (
              <Text key={line} style={styles.insight}>
                • {line}
              </Text>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: font.title, fontWeight: 'bold', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cards: { flexDirection: 'row', gap: 8 },
  error: { fontSize: font.body, color: colors.danger },
  insights: { padding: 12, gap: 6, borderRadius: 12, backgroundColor: colors.card },
  insightsTitle: { fontSize: font.body, fontWeight: 'bold', color: colors.text },
  insight: { fontSize: font.body, color: colors.text },
});
