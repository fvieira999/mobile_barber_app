import { render } from '@testing-library/react-native';
import type React from 'react';

import type { SalesRepository } from '../../src/db/salesRepository';
import { SalesProvider } from '../../src/state/SalesContext';

export function renderWithSales(ui: React.ReactElement, repo: SalesRepository) {
  const load = () => Promise.resolve(repo);
  return render(<SalesProvider load={load}>{ui}</SalesProvider>);
}
