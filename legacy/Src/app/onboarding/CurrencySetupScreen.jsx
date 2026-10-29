import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { CURRENCIES, setCurrency } from '../../utils/database';

const { height } = Dimensions.get('window');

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

  const renderItem = ({ item }) => {
    const isSelected = item.code === selected;
    return (
      <TouchableOpacity
        style={[styles.currencyRow, isSelected && styles.currencyRowActive]}
        onPress={() => handleSelect(item.code)}
        activeOpacity={0.6}
      >
        <View style={styles.currencyInfo}>
          <Text style={[styles.currencyCode, isSelected && styles.currencyTextActive]}>
            {item.code}
          </Text>
          <Text style={[styles.currencyName, isSelected && styles.currencyTextActive]} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <Text style={[styles.currencySymbol, isSelected && styles.currencyTextActive]}>
          {item.symbol}
        </Text>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={rs(20)} color={Colors.primary} style={styles.checkIcon} />
        )}
      </TouchableOpacity>
    );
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
        <Ionicons name="search-outline" size={rs(18)} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search currencies..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close-circle" size={rs(18)} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.code}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          !search.trim() ? (
            <Text style={styles.sectionLabel}>POPULAR</Text>
          ) : null
        }
      />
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginHorizontal: theme.spacing.xxxl,
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
  },
  sectionLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  listContent: {
    paddingBottom: theme.spacing.xxxl,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginHorizontal: theme.spacing.lg,
    marginVertical: theme.spacing.xxs,
    borderRadius: theme.radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  currencyRowActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(13,148,136,0.04)',
  },
  currencyInfo: {
    flex: 1,
  },
  currencyCode: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  currencyName: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  currencySymbol: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginRight: theme.spacing.sm,
  },
  currencyTextActive: {
    color: Colors.primary,
  },
  checkIcon: {
    marginLeft: theme.spacing.xs,
  },
});

export default CurrencySetupScreen;
