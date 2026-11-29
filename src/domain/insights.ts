import { formatCents } from './money';
import type { Bucket, PeriodKey } from './periods';
import { summarize, totalsByBucket, totalsByService } from './stats';
import { SERVICE_LABELS, SERVICE_TYPES, type Sale, type ServiceFilter } from './types';

export interface InsightInput {
  periodKey: PeriodKey;
  filter: ServiceFilter;
  /** já filtradas por serviço */
  current: Sale[];
  /** já filtradas por serviço; null quando não há período anterior */
  previous: Sale[] | null;
  buckets: Bucket[];
}

const PREVIOUS_NAME: Record<Exclude<PeriodKey, 'all'>, { face: string; sem: string }> = {
  today: { face: 'face a ontem', sem: 'ontem' },
  week: { face: 'face à semana passada', sem: 'na semana passada' },
  month: { face: 'face ao mês passado', sem: 'no mês passado' },
  year: { face: 'face ao ano passado', sem: 'no ano passado' },
};

const BUCKET_NOUN: Record<PeriodKey, string> = {
  today: '',
  week: 'dia',
  month: 'semana',
  year: 'mês',
  all: 'ano',
};

function topServiceInsight(sales: Sale[]): string {
  const totals = totalsByService(sales);
  // empate → fica o primeiro por ordem de SERVICE_TYPES
  const top = SERVICE_TYPES.reduce((best, s) => (totals[s] > totals[best] ? s : best));
  const pct = Math.round((totals[top] / summarize(sales).totalCents) * 100);
  return `${SERVICE_LABELS[top]} representa ${pct}% da faturação.`;
}

function comparisonInsight(periodKey: Exclude<PeriodKey, 'all'>, current: Sale[], previous: Sale[]): string {
  const { face, sem } = PREVIOUS_NAME[periodKey];
  const cur = summarize(current).totalCents;
  const prev = summarize(previous).totalCents;
  if (prev === 0) return `Sem faturação ${sem}.`;
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return `Igual ${face.replace('face ', '')} (${formatCents(prev)}).`;
  return `${pct > 0 ? '+' : ''}${pct}% ${face} (${formatCents(prev)}).`;
}

function bestBucketInsight(periodKey: PeriodKey, sales: Sale[], buckets: Bucket[]): string | null {
  const totals = totalsByBucket(sales, buckets);
  if (totals.filter((t) => t > 0).length < 2) return null;
  const best = Math.max(...totals);
  const { label } = buckets[totals.indexOf(best)];
  return `Melhor ${BUCKET_NOUN[periodKey]}: ${label} (${formatCents(best)}).`;
}

export function buildInsights({ periodKey, filter, current, previous, buckets }: InsightInput): string[] {
  if (current.length === 0) return ['Ainda sem registos neste período.'];
  const insights: string[] = [];
  if (filter === 'all') insights.push(topServiceInsight(current));
  if (previous !== null && periodKey !== 'all') {
    insights.push(comparisonInsight(periodKey, current, previous));
  }
  const best = bestBucketInsight(periodKey, current, buckets);
  if (best) insights.push(best);
  return insights;
}
