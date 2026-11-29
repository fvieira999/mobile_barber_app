import { act, fireEvent, screen } from '@testing-library/react-native';

import { RegisterScreen } from '../../src/ui/screens/RegisterScreen';
import { createFakeRepository } from '../helpers/fakeRepository';
import { renderWithSales } from '../helpers/renderWithSales';

const INVALID = 'Valor inválido (0,01 € a 1000 €)';

async function setup() {
  const repo = createFakeRepository();
  await renderWithSales(<RegisterScreen />, repo);
  await screen.findByTestId('save-button');
  return repo;
}

async function fill(amount: string) {
  await fireEvent.press(screen.getByTestId('service-hair'));
  await fireEvent.changeText(screen.getByTestId('amount-input'), amount);
}

describe('RegisterScreen', () => {
  it('starts with Guardar disabled', async () => {
    await setup();
    expect(screen.getByTestId('save-button')).toBeDisabled();
  });

  it('stays disabled with only a service or only an amount', async () => {
    await setup();
    await fireEvent.changeText(screen.getByTestId('amount-input'), '12');
    expect(screen.getByTestId('save-button')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('amount-input'), '');
    await fireEvent.press(screen.getByTestId('service-beard'));
    expect(screen.getByTestId('save-button')).toBeDisabled();
  });

  it('saves a sale, confirms it and clears the form', async () => {
    const repo = await setup();
    await fill('12,50');
    await fireEvent.press(screen.getByTestId('save-button'));

    expect(await screen.findByText('Registado: Cabelo · 12,50 €')).toBeOnTheScreen();
    expect(repo.addSale).toHaveBeenCalledTimes(1);
    expect(repo.addSale).toHaveBeenCalledWith({
      service: 'hair',
      amountCents: 1250,
      createdAt: expect.any(Number),
    });
    expect(screen.getByTestId('amount-input')).toHaveDisplayValue('');
    expect(screen.getByTestId('save-button')).toBeDisabled();
  });

  it('removes the confirmation when a new record is started', async () => {
    await setup();
    await fill('12');
    await fireEvent.press(screen.getByTestId('save-button'));
    await screen.findByTestId('save-feedback');
    await fireEvent.press(screen.getByTestId('service-beard'));
    expect(screen.queryByTestId('save-feedback')).toBeNull();
  });

  it('fills the amount from a shortcut', async () => {
    await setup();
    await fireEvent.press(screen.getByTestId('quick-1500'));
    expect(screen.getByTestId('amount-input')).toHaveDisplayValue('15');
  });

  it.each(['abc', '2000'])('rejects the amount %s', async (amount) => {
    await setup();
    await fill(amount);
    expect(screen.getByText(INVALID)).toBeOnTheScreen();
    expect(screen.getByTestId('save-button')).toBeDisabled();
  });

  it('saves only once on a double tap', async () => {
    const repo = await setup();
    // a gravação fica pendente, para o 2.º toque chegar enquanto a 1.ª ainda decorre
    let finish = () => {};
    jest.mocked(repo.addSale).mockImplementationOnce(
      (sale) => new Promise((resolve) => (finish = () => resolve({ id: 1, ...sale }))),
    );
    await fill('12');
    await fireEvent.press(screen.getByTestId('save-button'));
    expect(screen.getByTestId('save-button')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('save-button'));
    await act(async () => finish());
    expect(repo.addSale).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('amount-input')).toHaveDisplayValue('');
  });

  it('keeps the form when saving fails', async () => {
    const repo = await setup();
    jest.mocked(repo.addSale).mockRejectedValueOnce(new Error('disk full'));
    await fill('12');
    await fireEvent.press(screen.getByTestId('save-button'));
    expect(await screen.findByText('Não foi possível guardar. Tente de novo.')).toBeOnTheScreen();
    expect(screen.getByTestId('amount-input')).toHaveDisplayValue('12');
    expect(screen.getByTestId('save-button')).not.toBeDisabled();
  });
});
