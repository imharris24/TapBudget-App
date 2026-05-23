import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import PageHeader from '../components/PageHeader';

// Dummy data matching the design
const dummyAccounts = {
  cashAndBank: [
    {
      id: '1',
      name: 'Main Savings',
      bank: 'Chase Bank',
      lastFour: '4589',
      balance: 8500.00,
      type: 'savings',
      icon: 'business',
      target: 10000,
      progress: 85,
    },
    {
      id: '2',
      name: 'Daily Checking',
      bank: 'Chase Bank',
      lastFour: '1204',
      balance: 1200.00,
      type: 'checking',
      icon: 'card',
    },
  ],
  creditCards: [
    {
      id: '3',
      name: 'Platinum Card',
      bank: 'Amex',
      lastFour: '9021',
      balance: -450.00,
      type: 'credit',
      icon: 'card',
      limit: 3000,
      used: 15,
    },
    {
      id: '4',
      name: 'Travel Rewards',
      bank: 'Capital One',
      lastFour: '3341',
      balance: 0.00,
      type: 'credit',
      icon: 'airplane',
    },
  ],
};

// Simple icon components
const MenuIcon = () => (
  <View style={styles.menuIcon}>
    <View style={styles.menuLine} />
    <View style={styles.menuLine} />
    <View style={styles.menuLineShort} />
  </View>
);

const PlusIcon = () => (
  <View style={styles.plusIcon}>
    <View style={styles.plusHorizontal} />
    <View style={styles.plusVertical} />
  </View>
);

const BankIcon = () => (
  <View style={styles.bankIcon}>
    <Ionicons name="business" size={24} color="white" />
  </View>
);

const AccountCard = ({ account, showProgress = false, isCredit = false, onPress }) => {
  const isNegative = account.balance < 0;
  const balanceColor = isNegative ? '#DC2626' : Colors.textPrimary;
  const progressColor = isCredit ? '#DC2626' : Colors.primary;

  return (
    <TouchableOpacity 
      style={[styles.accountCard, isCredit && account.balance < 0 && styles.creditCardNegative]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.accountHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={account.icon} size={24} color="#0D9488" />
        </View>
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{account.name}</Text>
          <Text style={styles.accountBank}>{account.bank} •••• {account.lastFour}</Text>
        </View>
        <Text style={[styles.accountBalance, { color: balanceColor }]}>
          {isNegative ? '-$' : '$'}{Math.abs(account.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </Text>
      </View>

      {showProgress && account.target && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${account.progress}%`, backgroundColor: progressColor }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressTarget}>Target: ${account.target.toLocaleString()}</Text>
            <Text style={styles.progressPercent}>{account.progress}%</Text>
          </View>
        </View>
      )}

      {isCredit && account.limit && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${account.used}%`, backgroundColor: progressColor }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressTarget}>Limit: ${account.limit.toLocaleString()}</Text>
            <Text style={styles.progressPercent}>{account.used}% used</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const AccountsScreen = () => {
  const router = useRouter();
  const totalAssets = dummyAccounts.cashAndBank.reduce((sum, acc) => sum + acc.balance, 0);
  const totalAccounts = dummyAccounts.cashAndBank.length + dummyAccounts.creditCards.length;

  const handleCreateAccount = () => {
    router.push('/screens/AccountFormScreen');
  };

  const handleEditAccount = (account) => {
    router.push({
      pathname: '/screens/AccountFormScreen',
      params: { account: JSON.stringify(account), mode: 'edit' }
    });
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Accounts" />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Total Assets Card */}
        <LinearGradient
          colors={['#0D9488', '#0F766E']}
          style={styles.totalAssetsCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.totalAssetsHeader}>
            <Text style={styles.totalAssetsLabel}>TOTAL ASSETS</Text>
            <BankIcon />
          </View>
          <Text style={styles.totalAssetsAmount}>${totalAssets.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
          <Text style={styles.totalAssetsSubtitle}>Across {totalAccounts} accounts</Text>
        </LinearGradient>

        {/* Cash & Bank Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cash & Bank</Text>
          {dummyAccounts.cashAndBank.map((account) => (
            <AccountCard 
              key={account.id} 
              account={account} 
              showProgress={account.type === 'savings'}
              onPress={() => handleEditAccount(account)}
            />
          ))}
        </View>

        {/* Credit Cards Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Credit Cards</Text>
          {dummyAccounts.creditCards.map((account) => (
            <AccountCard 
              key={account.id} 
              account={account} 
              isCredit={true}
              onPress={() => handleEditAccount(account)}
            />
          ))}
        </View>

      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity style={styles.fab} onPress={handleCreateAccount}>
        <PlusIcon />
      </TouchableOpacity>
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

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F766E',
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Menu Icon
  menuIcon: {
    width: 20,
    height: 16,
    justifyContent: 'space-between',
  },
  menuLine: {
    width: 20,
    height: 2,
    backgroundColor: '#0D9488',
    borderRadius: 1,
  },
  menuLineShort: {
    width: 14,
    height: 2,
    backgroundColor: '#0D9488',
    borderRadius: 1,
  },

  // Plus Icon
  plusIcon: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusHorizontal: {
    position: 'absolute',
    width: 18,
    height: 2,
    backgroundColor: '#0D9488',
    borderRadius: 1,
  },
  plusVertical: {
    position: 'absolute',
    width: 2,
    height: 18,
    backgroundColor: '#0D9488',
    borderRadius: 1,
  },

  // Bank Icon
  bankIcon: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Total Assets Card
  totalAssetsCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 20,
    borderRadius: 16,
  },
  totalAssetsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalAssetsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.5,
  },
  totalAssetsAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  totalAssetsSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },

  // Sections
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 16,
  },

  // Account Card
  accountCard: {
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
  creditCardNegative: {
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
    backgroundColor: '#F3F4F6',
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  accountBank: {
    fontSize: 13,
    color: '#64748B',
  },
  accountBalance: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },

  // Progress Bar
  progressContainer: {
    marginTop: 16,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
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
    fontSize: 12,
    color: '#64748B',
  },
  progressPercent: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },

  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default AccountsScreen;
