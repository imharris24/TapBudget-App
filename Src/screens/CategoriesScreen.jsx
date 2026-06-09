import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import DUMMY_CATEGORIES from '../data/dummyCategories.json';

const CategoryCard = ({ category, onPress }) => {
  const accentColor = category.accent_color || '#0D9488';

  return (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => onPress(category)}
      activeOpacity={0.7}
    >
      <View style={styles.categoryHeader}>
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Ionicons name={category.icon || 'pricetag-outline'} size={22} color="#FFFFFF" />
        </View>
        <Text style={styles.categoryName} numberOfLines={1} ellipsizeMode="tail">{category.name}</Text>
        <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
      </View>

      {category.subcategories && category.subcategories.length > 0 && (
        <View style={styles.subcategoryList}>
          {category.subcategories.map((sub) => (
            <View key={sub.id} style={styles.subcategoryChip}>
              <Ionicons name={sub.icon || 'ellipsis-horizontal-outline'} size={14} color={accentColor} />
              <Text style={[styles.subcategoryText, { color: accentColor }]} numberOfLines={1}>{sub.name}</Text>
            </View>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
};

const CategoriesScreen = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('expense');

  const incomeCategories = DUMMY_CATEGORIES.filter(c => c.type === 'income');
  const expenseCategories = DUMMY_CATEGORIES.filter(c => c.type === 'expense');
  const currentCategories = activeTab === 'income' ? incomeCategories : expenseCategories;

  const handleCreate = () => {
    router.push({
      pathname: '/screens/CategoryFormScreen',
      params: { type: activeTab }
    });
  };

  const handleCategoryPress = (category) => {
    router.push({
      pathname: '/screens/CategoryFormScreen',
      params: { category: JSON.stringify(category), mode: 'edit' }
    });
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Categories" rightIcon="add" onRightPress={handleCreate} />

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'expense' && styles.tabActive]}
          onPress={() => setActiveTab('expense')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="trending-down-outline"
            size={18}
            color={activeTab === 'expense' ? Colors.primary : '#94A3B8'}
          />
          <Text style={[styles.tabText, activeTab === 'expense' && styles.tabTextActive]}>
            Expense
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'expense' ? Colors.primary : '#E2E8F0' }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'expense' ? '#FFFFFF' : '#64748B' }]}>
              {expenseCategories.length}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'income' && styles.tabActive]}
          onPress={() => setActiveTab('income')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="trending-up-outline"
            size={18}
            color={activeTab === 'income' ? Colors.primary : '#94A3B8'}
          />
          <Text style={[styles.tabText, activeTab === 'income' && styles.tabTextActive]}>
            Income
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'income' ? Colors.primary : '#E2E8F0' }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'income' ? '#FFFFFF' : '#64748B' }]}>
              {incomeCategories.length}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {currentCategories.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="pricetag-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No {activeTab === 'income' ? 'Income' : 'Expense'} Categories</Text>
            <Text style={styles.emptySubtitle}>Tap + to create your first category</Text>
          </View>
        )}

        {currentCategories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            onPress={handleCategoryPress}
          />
        ))}

        <View style={styles.bottomSpacer} />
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
    paddingHorizontal: 20,
  },
  bottomSpacer: {
    height: 24,
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#F0FDFA',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: Colors.primary,
  },
  tabCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
  },

  // Category Card
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },

  // Subcategories
  subcategoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  subcategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 4,
  },
  subcategoryText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default CategoriesScreen;
