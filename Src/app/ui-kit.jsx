import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Screen,
  Card,
  SectionHeader,
  AppIcon,
  IconButton,
  Button,
  TextField,
  SwitchRow,
  CheckboxRow,
  PickerField,
  BottomSheet,
  ConfirmDialog,
  Column,
  Row,
  Text as NativeText,
  typeProp,
  withColor,
  spaceProp,
  Colors,
  theme,
} from '../components/ui';

const CURRENCY_OPTIONS = [
  { label: 'US Dollar (USD)', value: 'USD' },
  { label: 'Euro (EUR)', value: 'EUR' },
  { label: 'British Pound (GBP)', value: 'GBP' },
  { label: 'Japanese Yen (JPY)', value: 'JPY' },
];

export default function UiKitScreen() {
  const router = useRouter();

  const [enabled, setEnabled] = useState(true);
  const [remindersOn, setRemindersOn] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [amount, setAmount] = useState('1250.00');
  const [note, setNote] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [when, setWhen] = useState(new Date());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [result, setResult] = useState('');

  return (
    <Screen title="UI Kit" showBackArrow onBackPress={() => router.back()}>
      {/* ---------- Brand layer (React Native) ---------- */}
      <Card style={styles.card}>
        <SectionHeader
          title="Brand layer"
          subtitle="Card · SectionHeader · AppIcon · IconButton"
          icon="sparkles"
          right={<IconButton name="ellipsis-horizontal" size={20} accessibilityLabel="More options" onPress={() => setResult('icon button pressed')} />}
        />
        <View style={styles.iconRow}>
          <AppIcon name="wallet" size={24} color={Colors.primary} />
          <AppIcon name="pieChart" size={24} color={Colors.primary} />
          <AppIcon name="trendUp" size={24} color={Colors.successDark} />
          <AppIcon name="alert" size={24} color={Colors.errorDark} />
          <AppIcon name="fingerprint" size={24} color={Colors.textSecondary} />
        </View>
        <Text style={styles.caption}>
          {result ? `Last action: ${result}` : 'Ionicons glyphs — RN sections only'}
        </Text>
      </Card>

      {/* ---------- Native layer (@expo/ui, inside the root Host) ---------- */}
      <Column spacing={spaceProp.lg} style={styles.nativeSection}>
        <NativeText textStyle={withColor(typeProp.heading, Colors.textPrimary)}>
          Native layer
        </NativeText>

        <NativeText textStyle={withColor(typeProp.caption, Colors.textSecondary)}>
          Native icons (SF Symbol / Material Symbol)
        </NativeText>
        <Row alignment="center" spacing={spaceProp.lg}>
          <AppIcon name="list" size={24} color={Colors.primary} native />
          <AppIcon name="search" size={24} color={Colors.primary} native />
          <AppIcon name="bell" size={24} color={Colors.primary} native />
          <AppIcon name="shield" size={24} color={Colors.primary} native />
        </Row>

        <NativeText textStyle={withColor(typeProp.heading, Colors.textPrimary)}>
          Buttons
        </NativeText>
        <Button label="Primary" onPress={() => setResult('primary')} fullWidth />
        <Button label="Secondary" variant="secondary" onPress={() => setResult('secondary')} fullWidth />
        <Button label="Ghost" variant="ghost" onPress={() => setResult('ghost')} fullWidth />
        <Button label="Delete" variant="destructive" onPress={() => setResult('destructive')} fullWidth />
        <Row spacing={spaceProp.sm} alignment="center">
          <Button label="Small" size="sm" onPress={() => setResult('small')} />
          <Button label="Disabled" disabled onPress={() => {}} />
          <Button label="Loading" loading onPress={() => {}} />
        </Row>

        <NativeText textStyle={withColor(typeProp.heading, Colors.textPrimary)}>
          Text fields
        </NativeText>
        <TextField
          label="Note"
          value={note}
          onChangeText={setNote}
          placeholder="What was this for?"
          helper="Helper text explains the field."
        />
        <TextField
          label="Amount"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          prefix="$"
          textAlignment="right"
        />
        <TextField
          label="Category"
          value=""
          onChangeText={() => {}}
          error="Pick a category before saving."
        />

        <NativeText textStyle={withColor(typeProp.heading, Colors.textPrimary)}>
          Rows
        </NativeText>
        <SwitchRow
          label="Daily reminders"
          subtitle="Nudge me at 8:00 PM"
          value={remindersOn}
          onValueChange={setRemindersOn}
        />
        <CheckboxRow
          label="Weekdays only"
          subtitle="Skip weekends"
          checked={agreed}
          onCheckedChange={setAgreed}
        />

        <NativeText textStyle={withColor(typeProp.heading, Colors.textPrimary)}>
          Pickers
        </NativeText>
        <PickerField
          label="Currency"
          options={CURRENCY_OPTIONS}
          value={currency}
          onValueChange={setCurrency}
        />
        <PickerField
          label="Reminder time"
          mode="time"
          date={when}
          onDateChange={setWhen}
        />
        <Button label="Open bottom sheet" variant="secondary" onPress={() => setSheetOpen(true)} fullWidth />
        <Button
          label="Confirm dialog"
          variant="secondary"
          onPress={async () => {
            const ok = await ConfirmDialog.confirm({
              title: 'Delete Default Categories',
              message: 'Edited or custom categories will be kept.',
              confirmLabel: 'Delete',
              destructive: true,
            });
            setResult(ok ? 'confirmed' : 'cancelled');
          }}
          fullWidth
        />
        <Text style={styles.caption}>{enabled ? 'Toggle works' : 'Off'}</Text>
        <SwitchRow label="Enabled" value={enabled} onValueChange={setEnabled} />
      </Column>

      <BottomSheet visible={sheetOpen} onDismiss={() => setSheetOpen(false)} title="Filter by account">
        <View style={styles.sheetBody}>
          <Text style={styles.caption}>Sheet content is React Native.</Text>
          <Button label="Close" variant="ghost" onPress={() => setSheetOpen(false)} />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing.lg,
  },
  iconRow: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  nativeSection: {
    marginBottom: theme.spacing.xxl,
  },
  caption: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: theme.typography.caption.fontWeight,
    color: Colors.textSecondary,
  },
  sheetBody: {
    gap: theme.spacing.md,
  },
});
