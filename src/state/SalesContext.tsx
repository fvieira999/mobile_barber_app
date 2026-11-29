import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { SalesRepository } from '../db/salesRepository';
import { colors, font, touch } from '../ui/theme';

interface SalesState {
  repo: SalesRepository;
  /** incrementa após cada escrita confirmada */
  revision: number;
  notifyChanged: () => void;
}

const Ctx = createContext<SalesState | null>(null);

interface Props {
  /** Referência estável. Em produção é openSalesRepository; nos testes devolve um repo falso. */
  load: () => Promise<SalesRepository>;
  children: React.ReactNode;
}

export function SalesProvider({ load, children }: Props) {
  const [repo, setRepo] = useState<SalesRepository | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    load()
      .then((r) => alive && setRepo(r))
      .catch((e) => alive && setError(String(e?.message ?? e)));
    return () => {
      alive = false;
    };
  }, [load, attempt]);

  const notifyChanged = useCallback(() => setRevision((r) => r + 1), []);

  function retry() {
    setError(null);
    setAttempt((a) => a + 1);
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Erro ao abrir a base de dados</Text>
        <Text style={styles.detail}>{error}</Text>
        <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
          <Text style={styles.buttonText}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }
  if (!repo) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return <Ctx.Provider value={{ repo, revision, notifyChanged }}>{children}</Ctx.Provider>;
}

export function useSales(): SalesState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useSales outside SalesProvider');
  return value;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: colors.bg,
  },
  title: { fontSize: font.title, color: colors.text, textAlign: 'center' },
  detail: { fontSize: font.body, color: colors.muted, textAlign: 'center' },
  button: {
    minHeight: touch.minHeight,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  buttonText: { fontSize: font.body, color: colors.primaryText, fontWeight: 'bold' },
});
