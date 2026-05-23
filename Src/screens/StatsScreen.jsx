import { View, Text, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import { getCurrency, CURRENCIES } from '../utils/database';

const StatsScreen = () => {
  const [currency, setCurrency] = useState('');
  const [symbol, setSymbol] = useState('');

  useEffect(() => {
    getCurrency().then(currency => {
      setCurrency(currency);
      const currencyData = CURRENCIES.find(c => c.code === currency);
      setSymbol(currencyData ? currencyData.symbol : '$');
    });
  }, []);

  return (
    <View style={styles.container}>
      <PageHeader title="Stats" />
      <View style={styles.content}>
        <Text style={styles.subtitle}>View your financial analytics and insights</Text>
        <Text style={styles.currency}>Currency: {currency} ({symbol})</Text>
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
  currency: {
    fontSize: 18,
    color: Colors.textPrimary,
    marginTop: 10,
    fontWeight: 'bold',
  },
});

export default StatsScreen;
