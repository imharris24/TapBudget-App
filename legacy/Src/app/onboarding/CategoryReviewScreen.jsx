import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { getCategories } from '../../utils/database';

const { height } = Dimensions.get('window');

const CategoryReviewScreen = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const load = async () => {
      const cats = await getCategories();
      setCategories(cats);
    };
    load();
  }, []);

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');

  const renderCategory = ({ item }) => {
    const subCount = item.subcategories ? item.subcategories.length : 0;
    return (
      <View style={styles.categoryRow}>
        <View style={[styles.categoryIcon, { backgroundColor: item.accent_color || '#3B82F6' }]}>
          <Ionicons name={item.icon || 'pricetag-outline'} size={rs(18)} color="#FFFFFF" />
        </View>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName}>{item.name}</Text>
          <Text style={styles.categorySub}>
            {subCount} {subCount === 1 ? 'subcategory' : 'subcategories'}
          </Text>
        </View>
      </View>
    );
  };

  const renderSection = (title, data) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {data.map((item) => (
        <View key={item.id}>
          {renderCategory({ item })}
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="pricetags-outline" size={rs(40)} color={Colors.primary} />
        </View>
        <Text style={styles.headline}>Your categories</Text>
        <Text style={styles.subtext}>
          We set up 14 categories to organize your spending and income. You can customize these anytime.
        </Text>
      </View>

      <FlatList
        data={[{ type: 'section', title: 'EXPENSES', data: expenseCategories }, { type: 'section', title: 'INCOME', data: incomeCategories }]}
        keyExtractor={(item) => item.title}
        renderItem={({ item }) => renderSection(item.title, item.data)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
    paddingBottom: theme.spacing.md,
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
  listContent: {
    paddingBottom: theme.spacing.xxxl,
  },
  section: {
    marginTop: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
    paddingHorizontal: theme.spacing.xxxl,
    paddingVertical: theme.spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xxxl,
    paddingVertical: theme.spacing.sm + theme.spacing.xs,
  },
  categoryIcon: {
    width: rs(36),
    height: rs(36),
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfo: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  categoryName: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  categorySub: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 1,
  },
});

export default CategoryReviewScreen;
