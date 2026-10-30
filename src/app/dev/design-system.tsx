import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chip, Input, SegmentedControl, Sheet, Switch, Toast } from '@/components/ui';
import { spacing, typeScale, useTheme, useThemeContext } from '@/theme';

const KIND_OPTIONS = [
  { label: 'Expense', value: 'expense' },
  { label: 'Income', value: 'income' },
] as const;

const PERIOD_OPTIONS = [
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'Year', value: 'year' },
] as const;

export default function DesignSystemScreen() {
  const { colors } = useTheme();
  const { toggle } = useThemeContext();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [switchOn, setSwitchOn] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  if (!__DEV__) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Design System</Text>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Theme</Text>
          <Button variant="secondary" fullWidth onPress={toggle}>
            Toggle light / dark
          </Button>
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Buttons</Text>
          <View style={styles.stack}>
            <Button variant="primary" fullWidth>
              Primary
            </Button>
            <Button variant="secondary" fullWidth>
              Secondary
            </Button>
            <Button variant="ghost" fullWidth>
              Ghost
            </Button>
            <Button variant="danger" fullWidth>
              Danger
            </Button>
            <Button loading fullWidth>
              Loading
            </Button>
            <Button disabled fullWidth>
              Disabled
            </Button>
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Inputs</Text>
          <View style={styles.stack}>
            <Input label="Amount" placeholder="0.00" />
            <Input label="Note" helper="Optional description" />
            <Input label="Category" error="Please choose a category" />
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Chips</Text>
          <View style={styles.row}>
            <Chip label="Food" selected />
            <Chip label="Transport" />
            <Chip label="Rent" />
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Segmented Control</Text>
          <View style={styles.stack}>
            <SegmentedControl options={KIND_OPTIONS} value={kind} onChange={setKind} />
            <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Switch</Text>
          <Switch label="Enable reminders" value={switchOn} onValueChange={setSwitchOn} />
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Sheet & Toast</Text>
          <View style={styles.stack}>
            <Button variant="secondary" fullWidth onPress={() => setSheetOpen(true)}>
              Open Sheet
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onPress={() => setToast({ visible: true, message: 'Transaction saved' })}
            >
              Show Toast
            </Button>
          </View>
        </Card>
      </ScrollView>

      <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Quick Add">
        <Text style={{ color: colors.textMuted }}>Sheet content goes here.</Text>
      </Sheet>

      <Toast
        visible={toast.visible}
        message={toast.message}
        variant="success"
        onDismiss={() => setToast({ visible: false, message: '' })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  title: {
    ...typeScale.title1,
  },
  sectionTitle: {
    ...typeScale.title3,
    marginBottom: spacing.sm,
  },
  stack: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
