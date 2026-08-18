import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useState, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { LinearGradient } from 'expo-linear-gradient';
import PageHeader from '../components/PageHeader';
import { getAccounts, getCurrency, CURRENCIES } from '../utils/database';
import accountTypes from '../data/accountTypes.json';
import useReloadOnActive from '../utils/useReloadOnActive';

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const AccountCard = ({ account, onPress, currencySymbol }) => {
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

  return (
    <TouchableOpacity
      style={[styles.accountCard, isCredit && account.balance < 0 && styles.creditCardNegative]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.accountHeader}>
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Ionicons name={account.icon || 'wallet-outline'} size={24} color="#FFFFFF" />
        </View>
        <View style={[styles.accountInfo, !showSubtitle && styles.accountInfoCentered]}>
          <Text style={styles.accountName} numberOfLines={1} ellipsizeMode="tail">{account.name}</Text>
          {showSubtitle ? (
            <Text style={styles.accountBank} numberOfLines={1} ellipsizeMode="tail">{subtitleText}</Text>
          ) : null}
        </View>
        <Text style={[styles.accountBalance, { color: balanceColor }]} numberOfLines={1}>
          {formatAmount(account.balance, currencySymbol)}
        </Text>
      </View>

      {(() => {
        const target = Number(account.target_amount || account.target || 0);
        if (target <= 0) return null;
        const progress = Math.min(100, Math.max(0, (account.balance / target) * 100));
        return (
          <View style={styles.progressContainer}>
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: accentColor }]} />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressTarget} numberOfLines={1}>Target: {formatAmount(target, currencySymbol)}</Text>
              <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
            </View>
          </View>
        );
      })()}
    </TouchableOpacity>
  );
};

const AccountsScreen = () => {
  const router = useRouter();
  const [accounts, setAccounts] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    const [data, currency] = await Promise.all([getAccounts(), getCurrency()]);
    const cur = CURRENCIES.find(c => c.code === currency);
    setCurrencySymbol(cur?.symbol || '$');
    setAccounts(data);
  };

  useReloadOnActive(loadData);

  const groupedAccounts = accountTypes.reduce((acc, type) => {
    const filtered = accounts.filter(a => a.type === type);
    if (filtered.length > 0) acc[type] = filtered;
    return acc;
  }, {});

  const totalAssets = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  const handleCreateAccount = () => {
    router.push('/screens/AccountFormScreen');
  };

  const handleAccountPress = (account) => {
    router.push({
      pathname: '/screens/AccountDetailScreen',
      params: { id: account.id }
    });
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Accounts" rightIcon="add" onRightPress={handleCreateAccount} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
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

        {accounts.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Accounts Yet</Text>
            <Text style={styles.emptySubtitle}>Tap + to create your first account</Text>
          </View>
        )}

        {/* Dynamic sections from accountTypes.json */}
        {Object.entries(groupedAccounts).map(([type, typeAccounts]) => (
          <View key={type} style={styles.section}>
            <Text style={styles.sectionTitle}>{type}</Text>
            {typeAccounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                currencySymbol={currencySymbol}
                onPress={() => handleAccountPress(account)}
              />
            ))}
          </View>
        ))}

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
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
    marginHorizontal: theme.spacing.xxl,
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: theme.typography.body.fontSize - 1,
    color: Colors.textSecondary,
    lineHeight: theme.spacing.xl,
  },

  // Sections
  section: {
    marginBottom: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xxl,
  },
  sectionTitle: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.lg,
    letterSpacing: -0.2,
  },

  // Account Card
  accountCard: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  creditCardNegative: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.errorDark,
    backgroundColor: '#FEF2F2',
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  accountInfo: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  accountInfoCentered: {
    justifyContent: 'center',
  },
  accountName: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.xs,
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
    marginTop: theme.spacing.lg,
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
