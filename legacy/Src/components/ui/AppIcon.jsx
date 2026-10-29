import { Platform } from 'react-native';
import { Icon } from '@expo/ui';
import { Ionicons } from '@expo/vector-icons';
import { rs } from '../../constants/responsive';
import Colors from '../../constants/colors';

const ICONS = {
  list: { ionicon: 'list', ios: 'list.bullet', android: require('@expo/material-symbols/list.xml') },
  wallet: { ionicon: 'wallet-outline', ios: 'wallet.pass', android: require('@expo/material-symbols/account_balance_wallet.xml') },
  pieChart: { ionicon: 'pie-chart-outline', ios: 'chart.pie', android: require('@expo/material-symbols/pie_chart.xml') },
  barChart: { ionicon: 'stats-chart-outline', ios: 'chart.bar', android: require('@expo/material-symbols/bar_chart.xml') },
  settings: { ionicon: 'settings-outline', ios: 'gearshape', android: require('@expo/material-symbols/settings.xml') },
  back: { ionicon: 'arrow-back', ios: 'chevron.backward', android: require('@expo/material-symbols/arrow_back.xml') },
  forward: { ionicon: 'chevron-forward', ios: 'chevron.forward', android: require('@expo/material-symbols/chevron_right.xml') },
  add: { ionicon: 'add', ios: 'plus.circle', android: require('@expo/material-symbols/add.xml') },
  addCircle: { ionicon: 'add-circle', ios: 'plus.circle.fill', android: require('@expo/material-symbols/add_circle.xml') },
  trash: { ionicon: 'trash-outline', ios: 'trash', android: require('@expo/material-symbols/delete.xml') },
  refresh: { ionicon: 'refresh', ios: 'arrow.clockwise', android: require('@expo/material-symbols/refresh.xml') },
  tag: { ionicon: 'pricetag-outline', ios: 'tag', android: require('@expo/material-symbols/label.xml') },
  speed: { ionicon: 'speedometer', ios: 'gauge', android: require('@expo/material-symbols/speed.xml') },
  check: { ionicon: 'checkmark-circle', ios: 'checkmark.circle', android: require('@expo/material-symbols/check_circle.xml') },
  alert: { ionicon: 'alert-circle-outline', ios: 'exclamationmark.circle', android: require('@expo/material-symbols/error.xml') },
  calendar: { ionicon: 'calendar-outline', ios: 'calendar', android: require('@expo/material-symbols/calendar_month.xml') },
  trendUp: { ionicon: 'trending-up', ios: 'arrow.up.right', android: require('@expo/material-symbols/trending_up.xml') },
  albums: { ionicon: 'albums-outline', ios: 'square.stack', android: require('@expo/material-symbols/dashboard.xml') },
  search: { ionicon: 'search', ios: 'magnifyingglass', android: require('@expo/material-symbols/search.xml') },
  close: { ionicon: 'close', ios: 'xmark', android: require('@expo/material-symbols/close.xml') },
  eye: { ionicon: 'eye', ios: 'eye', android: require('@expo/material-symbols/visibility.xml') },
  eyeOff: { ionicon: 'eye-off', ios: 'eye.slash', android: require('@expo/material-symbols/visibility_off.xml') },
  lock: { ionicon: 'lock-closed', ios: 'lock.fill', android: require('@expo/material-symbols/lock.xml') },
  fingerprint: { ionicon: 'finger-print', ios: 'touchid', android: require('@expo/material-symbols/fingerprint.xml') },
  shield: { ionicon: 'shield-checkmark', ios: 'shield', android: require('@expo/material-symbols/security.xml') },
  bell: { ionicon: 'notifications-outline', ios: 'bell', android: require('@expo/material-symbols/notifications.xml') },
  document: { ionicon: 'document-text', ios: 'doc.text', android: require('@expo/material-symbols/description.xml') },
  sparkles: { ionicon: 'sparkles', ios: 'sparkles', android: require('@expo/material-symbols/auto_awesome_mosaic.xml') },
  chevronDown: { ionicon: 'chevron-down', ios: 'chevron.down', android: require('@expo/material-symbols/keyboard_arrow_down.xml') },
  cash: { ionicon: 'cash-outline', ios: 'banknote', android: require('@expo/material-symbols/payments.xml') },
  clock: { ionicon: 'time-outline', ios: 'clock', android: require('@expo/material-symbols/schedule.xml') },
  alarm: { ionicon: 'alarm-outline', ios: 'alarm', android: require('@expo/material-symbols/alarm.xml') },
  lockOpen: { ionicon: 'lock-open-outline', ios: 'lock.open', android: require('@expo/material-symbols/lock_open.xml') },
  help: { ionicon: 'help-circle-outline', ios: 'questionmark.circle', android: require('@expo/material-symbols/help.xml') },
  edit: { ionicon: 'create-outline', ios: 'pencil', android: require('@expo/material-symbols/edit.xml') },
  copy: { ionicon: 'copy-outline', ios: 'doc.on.doc', android: require('@expo/material-symbols/content_copy.xml') },
};

/**
 * Logical icon name → platform glyph, per `DESIGN.md` §4.5.
 *
 * Screens never name a platform icon directly — they call
 * `<AppIcon name="wallet" />`.
 *
 * - `native={false}` (default) renders `Ionicons` (React Native). Use in brand
 *   / RN sections (headers, nav, cards) — a native glyph there would interleave
 *   RN and native children (DESIGN H1).
 * - `native={true}` renders `@expo/ui` `Icon` (SF Symbol / Material Symbol).
 *   Use inside native sections only.
 *
 * @param {{name: keyof typeof ICONS, size?: number, color?: string, native?: boolean, accessibilityLabel?: string}} props
 *   `size` is a design-unit size (16 inline, 18-20 rows, 22-24 headers/tabs,
 *   30-40 empty states) and is scaled through `rs()`.
 */
export default function AppIcon({
  name,
  size = 20,
  color = Colors.textPrimary,
  native = false,
  accessibilityLabel,
}) {
  const spec = ICONS[name] ?? ICONS.list;
  const dimension = rs(size);

  if (native) {
    const glyph = Platform.OS === 'ios' ? spec.ios : spec.android;
    return (
      <Icon
        name={glyph}
        size={dimension}
        color={color}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }

  return (
    <Ionicons
      name={spec.ionicon}
      size={dimension}
      color={color}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
