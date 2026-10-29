import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { CURRENCIES, setCurrency } from '../../utils/database';
import { TextField, List, ListItem } from '../ui';

const POPULAR_CODES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'INR', 'CNY', 'BRL', 'KRW'];

const CurrencySetupScreen = () => {
  const [selected, setSelected] = useState('USD');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) {
      const popular = CURRENCIES.filter(c => POPULAR_CODES.includes(c.code));
      const rest = CURRENCIES.filter(c => !POPULAR_CODES.includes(c.code));
      return [...popular, ...rest];
    }
    const q = search.toLowerCase();
    return CURRENCIES.filter(
      c => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSelect = async (code) => {
    setSelected(code);
    await setCurrency(code);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="globe-outline" size={rs(40)} color={Colors.primary} />
        </View>
        <Text style={styles.headline}>Choose your currency</Text>
        <Text style={styles.subtext}>
          Select the currency you use most. You can change this later in Settings.
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <TextField
          value={search}
          onChangeText={setSearch}
          placeholder="Search currencies..."
        />
      </View>

      <View style={styles.listWrap}>
        <List>
          {!search.trim() ? (
            <Text style={styles.sectionLabel}>POPULAR</Text>
          ) : null}
          {filtered.map((item) => {
            const isSelected = item.code === selected;
            return (
              <ListItem
                key={item.code}
                onPress={() => handleSelect(item.code)}
                colors={{
                  containerColor: isSelected ? 'rgba(13,148,136,0.06)' : 'transparent',
                  contentColor: isSelected ? Colors.primary : Colors.textPrimary,
                  supportingContentColor: isSelected ? Colors.primary : Colors.textSecondary,
                }}
                supportingText={item.name}
                trailing={
                  <View style={styles.trailingRow}>
                    <Text style={[styles.currencySymbol, isSelected && styles.currencyTextActive]}>
                      {item.symbol}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={rs(20)} color={Colors.primary} />
                    )}
                  </View>
                }
              >
                {item.code}
              </ListItem>
            );
          })}
        </List>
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
  searchContainer: {
    marginHorizontal: theme.spacing.xxxl,
    marginBottom: theme.spacing.md,
  },
  listWrap: {
    flex: 1,
    minHeight: 0,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  sectionLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  trailingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  currencySymbol: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  currencyTextActive: {
    color: Colors.primaryDark,
  },
});

export default CurrencySetupScreen;
