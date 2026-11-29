import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SalesProvider } from '../../src/state/SalesContext';
import { AppShell } from '../../src/ui/AppShell';
import { createFakeRepository } from '../helpers/fakeRepository';
import { renderWithSales } from '../helpers/renderWithSales';

describe('AppShell', () => {
  it('opens on the register screen and switches tabs', async () => {
    await renderWithSales(<AppShell />, createFakeRepository());
    expect(await screen.findByText('Novo registo')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('tab-dashboard'));
    expect(screen.queryByText('Novo registo')).toBeNull();
    await fireEvent.press(screen.getByTestId('tab-register'));
    expect(screen.getByText('Novo registo')).toBeOnTheScreen();
  });
});

describe('SalesProvider', () => {
  it('shows an error when the database cannot be opened, and retries', async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(createFakeRepository());
    await render(
      <SalesProvider load={load}>
        <Text>ready</Text>
      </SalesProvider>,
    );
    expect(await screen.findByText('Erro ao abrir a base de dados')).toBeOnTheScreen();
    expect(screen.getByText('boom')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Tentar de novo'));
    expect(await screen.findByText('ready')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
