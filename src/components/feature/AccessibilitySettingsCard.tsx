import { StyleSheet, Text, View } from 'react-native';

import { Card, Switch } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { usePreferencesStore } from '@/store';
import { spacing, typeScale, useTheme } from '@/theme';

export function AccessibilitySettingsCard() {
  const { colors } = useTheme();
  const reduceMotionOverride = usePreferencesStore((s) => s.reduceMotionOverride);
  const hapticsEnabled = usePreferencesStore((s) => s.hapticsEnabled);
  const screenshotBlocked = usePreferencesStore((s) => s.screenshotBlocked);
  const setReduceMotionOverride = usePreferencesStore((s) => s.setReduceMotionOverride);
  const setHapticsEnabled = usePreferencesStore((s) => s.setHapticsEnabled);
  const setScreenshotBlocked = usePreferencesStore((s) => s.setScreenshotBlocked);

  return (
    <Card padded style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.primarySubtle }]}>
          <FeatureIcon name="Accessibility" size={20} color={colors.primary} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]}>Accessibility</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Motion and feedback preferences.
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.body}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>Reduce motion</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Minimise animations. Off follows your device setting.
          </Text>
        </View>
        <Switch
          label="Reduce motion"
          value={reduceMotionOverride === true}
          onValueChange={(value) => setReduceMotionOverride(value ? true : null)}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.body}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>Haptic feedback</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Vibrate on taps and actions.
          </Text>
        </View>
        <Switch
          label="Haptic feedback"
          value={hapticsEnabled}
          onValueChange={setHapticsEnabled}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.body}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>Block screenshots</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Prevent screenshots and screen recordings while the app is open.
          </Text>
        </View>
        <Switch
          label="Block screenshots"
          value={screenshotBlocked}
          onValueChange={setScreenshotBlocked}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typeScale.bodyStrong,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowTitle: {
    ...typeScale.body,
  },
  caption: {
    ...typeScale.caption,
  },
});
