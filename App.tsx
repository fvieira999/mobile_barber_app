import { StatusBar } from 'expo-status-bar';

import { openSalesRepository } from './src/db/openDatabase';
import { SalesProvider } from './src/state/SalesContext';
import { AppShell } from './src/ui/AppShell';

export default function App() {
  return (
    <>
      <StatusBar style="dark" />
      <SalesProvider load={openSalesRepository}>
        <AppShell />
      </SalesProvider>
    </>
  );
}
