import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatCents, parseAmount } from '../../domain/money';
import { SERVICE_LABELS, SERVICE_TYPES, type ServiceType } from '../../domain/types';
import { useSales } from '../../state/SalesContext';
import { Chip } from '../components/Chip';
import { colors, font, touch } from '../theme';

const QUICK_AMOUNTS = [10, 12, 15, 20];

type Feedback = { kind: 'ok' | 'error'; text: string } | null;

export function RegisterScreen() {
  const { repo, notifyChanged } = useSales();
  const [service, setService] = useState<ServiceType | null>(null);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  // bloqueia o duplo toque antes de o ecrã voltar a desenhar
  const savingRef = useRef(false);

  const amountCents = parseAmount(text);
  const invalid = text !== '' && amountCents === null;
  const disabled = !service || amountCents === null || saving;
  const message: Feedback = invalid
    ? { kind: 'error', text: 'Valor inválido (0,01 € a 1000 €)' }
    : feedback;

  function chooseService(next: ServiceType) {
    setService(next);
    setFeedback(null);
  }

  function changeText(next: string) {
    setText(next);
    setFeedback(null);
  }

  async function onSave() {
    if (savingRef.current || !service || amountCents === null) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await repo.addSale({ service, amountCents, createdAt: Date.now() });
      notifyChanged();
      setFeedback({ kind: 'ok', text: `Registado: ${SERVICE_LABELS[service]} · ${formatCents(amountCents)}` });
      setService(null);
      setText('');
    } catch {
      // os dados do formulário mantêm-se para tentar de novo
      setFeedback({ kind: 'error', text: 'Não foi possível guardar. Tente de novo.' });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Novo registo</Text>

      {SERVICE_TYPES.map((type) => {
        const selected = type === service;
        return (
          <Pressable
            key={type}
            testID={`service-${type}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => chooseService(type)}
            style={[styles.service, selected && { backgroundColor: colors[type], borderColor: colors[type] }]}
          >
            <Text style={[styles.serviceLabel, selected && styles.serviceLabelSelected]}>
              {SERVICE_LABELS[type]}
            </Text>
          </Pressable>
        );
      })}

      <Text style={styles.label}>Valor pago (€)</Text>
      <TextInput
        testID="amount-input"
        accessibilityLabel="Valor pago em euros"
        value={text}
        onChangeText={changeText}
        keyboardType="decimal-pad"
        placeholder="0,00"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />

      <View style={styles.quickRow}>
        {QUICK_AMOUNTS.map((euros) => (
          <Chip
            key={euros}
            testID={`quick-${euros * 100}`}
            label={`${euros} €`}
            selected={text === String(euros)}
            onPress={() => changeText(String(euros))}
          />
        ))}
      </View>

      {message && (
        <Text
          testID="save-feedback"
          accessibilityLiveRegion="polite"
          style={[styles.feedback, { color: message.kind === 'ok' ? colors.success : colors.danger }]}
        >
          {message.text}
        </Text>
      )}

      <Pressable
        testID="save-button"
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => void onSave()}
        style={[styles.save, disabled && styles.saveDisabled]}
      >
        <Text style={styles.saveLabel}>Guardar</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: font.title, fontWeight: 'bold', color: colors.text },
  service: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  serviceLabel: { fontSize: 20, color: colors.text },
  serviceLabelSelected: { color: colors.primaryText, fontWeight: 'bold' },
  label: { fontSize: font.body, color: colors.muted },
  input: {
    minHeight: touch.minHeight,
    fontSize: font.big,
    textAlign: 'center',
    color: colors.text,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  feedback: { fontSize: font.body, textAlign: 'center', fontWeight: 'bold' },
  save: {
    minHeight: touch.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  saveDisabled: { opacity: 0.4 },
  saveLabel: { fontSize: font.title, color: colors.primaryText, fontWeight: 'bold' },
});
