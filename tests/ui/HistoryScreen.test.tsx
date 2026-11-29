import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import type { Sale } from '../../src/domain/types';
import { HistoryScreen } from '../../src/ui/screens/HistoryScreen';
import { createFakeRepository } from '../helpers/fakeRepository';
import { renderWithSales } from '../helpers/renderWithSales';
import { sale } from '../helpers/sales';

const older = sale('beard', 8, new Date(2026, 10, 27, 9, 0));
const newer = sale('hair', 12, new Date(2026, 10, 28, 14, 32));

let alert: jest.SpyInstance;
beforeEach(() => {
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => {
  alert.mockRestore();
});

async function setup(sales: Sale[] = [older, newer]) {
  const repo = createFakeRepository(sales);
  await renderWithSales(<HistoryScreen />, repo);
  await screen.findByTestId('history-list');
  return repo;
}

/** carrega num botão do último Alert mostrado */
async function pressAlertButton(text: string) {
  const buttons: AlertButton[] = alert.mock.lastCall[2];
  const button = buttons.find((b) => b.text === text)!;
  await act(async () => button.onPress?.());
}

describe('HistoryScreen', () => {
  it('lists the most recent sales first', async () => {
    await setup();
    const items = screen.getAllByTestId(/^history-item-/);
    expect(items.map((i) => i.props.testID)).toEqual([`history-item-${newer.id}`, `history-item-${older.id}`]);
    expect(screen.getByText('28/11 14:32')).toBeOnTheScreen();
    expect(screen.getByText('Cabelo')).toBeOnTheScreen();
    expect(screen.getByText('12,00 €')).toBeOnTheScreen();
  });

  it('asks before deleting, then removes the sale', async () => {
    const repo = await setup();
    await fireEvent.press(screen.getByTestId(`delete-${newer.id}`));
    expect(alert).toHaveBeenCalledWith(
      'Apagar registo?',
      'Cabelo · 12,00 € · 28/11 14:32',
      expect.any(Array),
    );
    expect(repo.deleteSale).not.toHaveBeenCalled();

    await pressAlertButton('Apagar');
    expect(repo.deleteSale).toHaveBeenCalledWith(newer.id);
    expect(screen.queryByTestId(`history-item-${newer.id}`)).toBeNull();
    expect(screen.getByTestId(`history-item-${older.id}`)).toBeOnTheScreen();
  });

  it('keeps the sale when cancelled', async () => {
    const repo = await setup();
    await fireEvent.press(screen.getByTestId(`delete-${newer.id}`));
    await pressAlertButton('Cancelar');
    expect(repo.deleteSale).not.toHaveBeenCalled();
    expect(screen.getByTestId(`history-item-${newer.id}`)).toBeOnTheScreen();
  });

  it('reports a failed delete and keeps the sale', async () => {
    const repo = await setup();
    jest.mocked(repo.deleteSale).mockRejectedValueOnce(new Error('locked'));
    await fireEvent.press(screen.getByTestId(`delete-${newer.id}`));
    await pressAlertButton('Apagar');
    expect(alert).toHaveBeenLastCalledWith('Erro', 'Não foi possível apagar.');
    expect(screen.getByTestId(`history-item-${newer.id}`)).toBeOnTheScreen();
  });

  it('explains an empty history', async () => {
    await setup([]);
    expect(screen.getByText('Ainda não há registos.')).toBeOnTheScreen();
  });
});
