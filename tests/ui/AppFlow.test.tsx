import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { AppShell } from '../../src/ui/AppShell';
import { createFakeRepository } from '../helpers/fakeRepository';
import { renderWithSales } from '../helpers/renderWithSales';

async function expectTotalToday(total: string) {
  await fireEvent.press(screen.getByTestId('tab-dashboard'));
  await fireEvent.press(await screen.findByTestId('period-today'));
  await waitFor(() => expect(screen.getByTestId('stat-total')).toHaveTextContent(total));
}

describe('register → summary → history', () => {
  it('shows a new sale everywhere and removes it after deleting', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const repo = createFakeRepository();
    await renderWithSales(<AppShell />, repo);

    await fireEvent.press(await screen.findByTestId('service-hair'));
    await fireEvent.changeText(screen.getByTestId('amount-input'), '12');
    await fireEvent.press(screen.getByTestId('save-button'));
    await screen.findByText('Registado: Cabelo · 12,00 €');

    await expectTotalToday('12,00 €');

    await fireEvent.press(screen.getByTestId('tab-history'));
    await fireEvent.press(await screen.findByTestId('delete-1'));
    const buttons = alert.mock.lastCall![2] as AlertButton[];
    await act(async () => buttons.find((b) => b.text === 'Apagar')!.onPress?.());
    await waitFor(() => expect(screen.queryByTestId('history-item-1')).toBeNull());

    await expectTotalToday('0,00 €');
    alert.mockRestore();
  });
});
