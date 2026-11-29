import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import type { Sale } from '../../src/domain/types';
import { DashboardScreen } from '../../src/ui/screens/DashboardScreen';
import { createFakeRepository } from '../helpers/fakeRepository';
import { renderWithSales } from '../helpers/renderWithSales';
import { sale } from '../helpers/sales';

const SALES = [
  sale('hair', 30, new Date(2026, 10, 23, 10, 0)), // segunda desta semana
  sale('beard', 20, new Date(2026, 10, 28, 11, 0)), // hoje (sábado)
  sale('hair_beard', 25, new Date(2026, 10, 10, 10, 0)), // este mês
  sale('hair', 40, new Date(2026, 10, 18, 10, 0)), // semana passada
];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 28, 15, 0), doNotFake: ['nextTick', 'setImmediate'] });
});
afterEach(() => {
  jest.useRealTimers();
});

async function setup(sales: Sale[] = SALES) {
  const repo = createFakeRepository(sales);
  await renderWithSales(<DashboardScreen />, repo);
  await screen.findByTestId('stat-total');
  return repo;
}

async function expectStat(testID: string, value: string) {
  await waitFor(() => expect(screen.getByTestId(testID)).toHaveTextContent(value));
}

describe('DashboardScreen', () => {
  it('shows this week for all services by default', async () => {
    await setup();
    await expectStat('stat-total', '50,00 €');
    await expectStat('stat-count', '2');
    await expectStat('stat-average', '25,00 €');
    const insights = within(screen.getByTestId('insights'));
    expect(insights.getByText('• +25% face à semana passada (40,00 €).')).toBeOnTheScreen();
    expect(screen.getByTestId('chart-services')).toBeOnTheScreen();
    expect(within(screen.getByTestId('chart-evolution')).getByLabelText('Seg: 30,00 €')).toBeOnTheScreen();
  });

  it('recalculates for the month', async () => {
    await setup();
    await fireEvent.press(screen.getByTestId('period-month'));
    await expectStat('stat-total', '115,00 €');
    await expectStat('stat-count', '4');
  });

  it('filters by service and hides the per-service chart', async () => {
    await setup();
    await fireEvent.press(screen.getByTestId('filter-beard'));
    await expectStat('stat-total', '20,00 €');
    expect(screen.queryByTestId('chart-services')).toBeNull();
  });

  it('has no evolution chart for today', async () => {
    await setup();
    await fireEvent.press(screen.getByTestId('period-today'));
    await expectStat('stat-total', '20,00 €');
    expect(screen.queryByTestId('chart-evolution')).toBeNull();
  });

  it.each(['year', 'all'])('adds up every sale for %s', async (period) => {
    await setup();
    await fireEvent.press(screen.getByTestId(`period-${period}`));
    await expectStat('stat-total', '115,00 €');
  });

  it('explains an empty period', async () => {
    await setup([]);
    await expectStat('stat-total', '0,00 €');
    expect(screen.getByText('• Ainda sem registos neste período.')).toBeOnTheScreen();
  });

  it('says so when the data cannot be read', async () => {
    const repo = createFakeRepository();
    jest.mocked(repo.listSalesBetween).mockRejectedValue(new Error('read error'));
    await renderWithSales(<DashboardScreen />, repo);
    expect(await screen.findByText('Não foi possível carregar os dados.')).toBeOnTheScreen();
  });
});
