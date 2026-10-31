import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Switch } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { useSetSyncEnabled, useSyncNow, useSyncStatus } from '@/hooks/useSync';
import { spacing, typeScale, useTheme } from '@/theme';

function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  if (diff < 60_000) {
    return 'just now';
  }
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function SyncSettingsCard() {
  const { colors } = useTheme();
  const { data: status, isLoading } = useSyncStatus();
  const setEnabled = useSetSyncEnabled();
  const syncNow = useSyncNow();

  const enabled = status?.enabled ?? false;
  const hasUrl = Boolean(status?.url);

  const lastSync =
    status?.lastSyncAt != null ? `Last sync ${timeAgo(status.lastSyncAt)}` : 'Never synced';
  const pending = status && status.pendingCount > 0 ? ` · ${status.pendingCount} pending` : '';

  return (
    <Card padded style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.primarySubtle }]}>
          <FeatureIcon name="Cloud" size={20} color={colors.primary} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]}>Cloud sync</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Encrypted, offline-first sync across devices.
          </Text>
        </View>
        <Switch
          label="Cloud sync"
          value={enabled}
          disabled={isLoading || setEnabled.isPending}
          onValueChange={(value) => setEnabled.mutate(value)}
        />
      </View>

      {enabled ? (
        <View style={styles.actions}>
          {!hasUrl ? (
            <Text style={[styles.hint, { color: colors.warning }]}>
              Set EXPO_PUBLIC_SYNC_URL to connect your sync server.
            </Text>
          ) : (
            <>
              <Text style={[styles.caption, { color: colors.textMuted }]}>
                {lastSync}
                {pending}
              </Text>
              {status?.lastError ? (
                <Text style={[styles.hint, { color: colors.danger }]}>{status.lastError}</Text>
              ) : null}
              <Button
                variant="secondary"
                fullWidth
                size="sm"
                loading={syncNow.isPending}
                onPress={() => syncNow.mutateAsync().catch(() => undefined)}
              >
                Sync now
              </Button>
            </>
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  row: {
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
  caption: {
    ...typeScale.caption,
  },
  hint: {
    ...typeScale.caption,
  },
  actions: {
    gap: spacing.sm,
  },
});
