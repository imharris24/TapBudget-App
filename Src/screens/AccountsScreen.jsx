import { View, Text, StyleSheet } from 'react-native';
import { useState, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen, List, ListItem, LoadErrorState, EmptyState } from '../components/ui';
import { getAccounts, getCurrency, CURRENCIES } from '../utils/database';
import accountTypes from '../data/accountTypes.json';
import useReloadOnActive from '../utils/useReloadOnActive';

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const AccountRow = ({ account, onPress, currencySymbol }) => {
  const isNegative = account.balance < 0;
  const balanceColor = isNegative ? '#DC2626' : Colors.textPrimary;
  const isCredit = account.type === 'Credit Card';
  const accentColor = account.accent_color || '#0D9488';

  const accNumber = account.accountNumber || account.account_number;
  const lastFourVal = account.lastFour && account.lastFour !== '0000' ? account.lastFour : (account.last_four && account.last_four !== '0000' ? account.last_four : '');
  const showSubtitle = accNumber || account.bank || lastFourVal;

  const subtitleText = accNumber
    ? accNumber
    : [account.bank, lastFourVal].filter(Boolean).join(' •••• ');

  const target = Number(account.target_amount || account.target || 0);
  const progress = target > 0 ? Math.min(100, Math.max(0, (account.balance / target) * 100)) : 0;

  const supporting = showSubtitle || target > 0 ? (
    <View>
      {showSubtitle ? (
        <Text style={styles.accountBank} numberOfLines={1} ellipsizeMode="tail">{subtitleText}</Text>
      ) : null}
      {target > 0 ? (
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: accentColor }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressTarget} numberOfLines={1}>Target: {formatAmount(target, currencySymbol)}</Text>
            <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
          </View>
        </View>
      ) : null}
    </View>
  ) : undefined;

  return (
    <ListItem
      onPress={onPress}
      colors={{
        containerColor: isCredit && account.balance < 0 ? '#FEF2F2' : 'transparent',
        contentColor: Colors.textPrimary,
        supportingContentColor: Colors.textSecondary,
        trailingContentColor: balanceColor,
      }}
      leading={
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Ionicons name={account.icon || 'wallet-outline'} size={24} color="#FFFFFF" />
        </View>
      }
      supportingText={supporting}
      trailing={
        <Text style={[styles.accountBalance, { color: balanceColor }]} numberOfLines={1}>
          {formatAmount(account.balance, currencySymbol)}
        </Text>
      }
    >
      {account.name}
    </ListItem>
  );
};

const AccountsScreen = () => {
  const router = useRouter();
  const [accounts, setAccounts] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [loadError, setLoadError] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      setLoadError(null);
      const [data, currency] = await Promise.all([getAccounts(), getCurrency()]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setAccounts(data);
    } catch (error) {
      console.warn('AccountsScreen: failed to load', error);
      setLoadError('Failed to load your accounts. Please try again.');
    }
  };

  useReloadOnActive(loadData);

  const groupedAccounts = accountTypes.reduce((acc, type) => {
    const filtered = accounts.filter(a => a.type === type);
    if (filtered.length > 0) acc[type] = filtered;
    return acc;
  }, {});

  const totalAssets = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  const handleCreateAccount = () => {
    router.push('/AccountFormScreen');
  };

  const handleAccountPress = (account) => {
    router.push({
      pathname: '/AccountDetailScreen',
      params: { id: account.id }
    });
  };

  const headerProps = {
    title: 'Accounts',
    rightIcon: 'add',
    rightAccessibilityLabel: 'Add account',
    onRightPress: handleCreateAccount,
  };

  if (loadError) {
    return (
      <Screen {...headerProps}>
        <LoadErrorState message={loadError} onRetry={loadData} />
      </Screen>
    );
  }

  return (
    <Screen {...headerProps} scroll={false}>
      {/* Total Assets Card */}
      <LinearGradient
        colors={['#14B8A6', '#0D9488']}
        style={styles.totalAssetsCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.totalAssetsHeader}>
          <Text style={styles.totalAssetsLabel}>TOTAL ASSETS</Text>
          <View style={styles.bankIcon}>
            <Ionicons name="briefcase" size={24} color="white" />
          </View>
        </View>
        <Text style={styles.totalAssetsAmount} numberOfLines={1} adjustsFontSizeToFit>{formatAmount(totalAssets, currencySymbol)}</Text>
        <Text style={styles.totalAssetsSubtitle}>Across {accounts.length} accounts</Text>
      </LinearGradient>

      {accounts.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No Accounts Yet"
          message="Create your first account to start tracking balances."
          actionLabel="Add Account"
          onAction={() => router.push('/AccountFormScreen')}
        />
      ) : (
        <View style={styles.listWrap}>
          <List onRefresh={loadData}>
            {Object.entries(groupedAccounts).map(([type, typeAccounts]) => (
              <View key={type}>
                <Text style={styles.sectionTitle}>{type}</Text>
                {typeAccounts.map((account) => (
                  <AccountRow
                    key={account.id}
                    account={account}
                    currencySymbol={currencySymbol}
                    onPress={() => handleAccountPress(account)}
                  />
                ))}
              </View>
            ))}
          </List>
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  listWrap: {
    flex: 1,
    minHeight: 0,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    marginTop: theme.spacing.xs,
  },

  // Bank Icon
  bankIcon: {
    width: rs(28),
    height: rs(28),
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Total Assets Card
  totalAssetsCard: {
    marginBottom: theme.spacing.xxl,
    padding: theme.spacing.xxl,
    borderRadius: theme.radius.xl,
    ...theme.shadow.primary,
  },
  totalAssetsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  totalAssetsLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.5,
  },
  totalAssetsAmount: {
    fontSize: theme.typography.display.fontSize + 2,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: theme.spacing.sm,
  },
  totalAssetsSubtitle: {
    fontSize: theme.typography.body.fontSize - 1,
    color: 'rgba(255, 255, 255, 0.8)',
  },

  // Empty State

  // Sections
  sectionTitle: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
    letterSpacing: -0.2,
  },

  // Account row
  iconContainer: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  accountBank: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
  },
  accountBalance: {
    fontSize: theme.typography.moneyLarge.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },

  // Progress Bar
  progressContainer: {
    marginTop: theme.spacing.sm,
  },
  progressBarBackground: {
    height: rs(5),
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressTarget: {
    fontSize: theme.typography.label.fontSize,
    color: '#64748B',
  },
  progressPercent: {
    fontSize: theme.typography.label.fontSize,
    color: '#64748B',
    fontWeight: '500',
  },
});

export default AccountsScreen;
