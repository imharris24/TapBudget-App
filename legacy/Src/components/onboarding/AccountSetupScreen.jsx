import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { getAccounts, getCurrency, CURRENCIES } from '../../utils/database';

const formatAmount = (amount, symbol) => {
  const value = Number(amount) || 0;
  const isNegative = value < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const AccountSetupScreen = () => {
  const [cashAccount, setCashAccount] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [accounts, currencyCode] = await Promise.all([getAccounts(), getCurrency()]);
        const cash = accounts.find(a => a.type === 'Cash' && a.name === 'Cash');
        if (cash) setCashAccount(cash);
        const currency = CURRENCIES.find(c => c.code === currencyCode);
        setCurrencySymbol(currency?.symbol || '');
      } catch (error) {
        console.warn('AccountSetupScreen: failed to load account', error);
      }
    };
    load();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="wallet-outline" size={rs(40)} color={Colors.primary} />
        </View>
        <Text style={styles.headline}>Your first account</Text>
        <Text style={styles.subtext}>
          We created a Cash account to get you started. You can add more accounts anytime from the Accounts tab.
        </Text>
      </View>

      {cashAccount && (
        <View style={styles.card}>
          <View style={[styles.cardIconWrap, { backgroundColor: cashAccount.accent_color || '#0D9488' }]}>
            <Ionicons name="wallet-outline" size={rs(28)} color="#FFFFFF" />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{cashAccount.name}</Text>
            <Text style={styles.cardType}>{cashAccount.type}</Text>
          </View>
          <Text style={styles.cardBalance}>{formatAmount(cashAccount.balance, currencySymbol)}</Text>
        </View>
      )}

      <View style={styles.hintContainer}>
        <Ionicons name="information-circle-outline" size={rs(16)} color={Colors.textMuted} />
        <Text style={styles.hintText}>
          This account tracks your physical cash. Edit or delete it anytime.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xxxl,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
  },
  iconContainer: {
    width: rs(72),
    height: rs(72),
    borderRadius: rs(36),
    backgroundColor: 'rgba(13,148,136,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  headline: {
    fontSize: theme.typography.title.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
    letterSpacing: -0.5,
  },
  subtext: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginHorizontal: theme.spacing.xxxl,
    padding: theme.spacing.lg,
    ...theme.shadow.sm,
  },
  cardIconWrap: {
    width: rs(44),
    height: rs(44),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  cardName: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  cardType: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  cardBalance: {
    fontSize: theme.typography.moneyLarge.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: theme.spacing.xxxl,
    marginTop: theme.spacing.lg,
    backgroundColor: 'rgba(13,148,136,0.04)',
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  hintText: {
    flex: 1,
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    lineHeight: theme.spacing.xl,
  },
});

export default AccountSetupScreen;
