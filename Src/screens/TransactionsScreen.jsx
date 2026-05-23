import { View, Text, StyleSheet } from 'react-native';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';

const TransactionsScreen = () => {
  return (
    <View style={styles.container}>
      <PageHeader title="Transactions" />
      <View style={styles.content}>
        <Text style={styles.subtitle}>Track your income and expenses</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
});

export default TransactionsScreen;
