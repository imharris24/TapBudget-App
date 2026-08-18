import { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getOnboardingStatus } from '../utils/database';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import BottomNavigation from '../components/BottomNavigation';
import TransactionsScreen from '../screens/TransactionsScreen';
import AccountsScreen from '../screens/AccountsScreen';
import BudgetScreen from '../screens/BudgetScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Home = () => {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('transactions');
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const check = async () => {
            try {
                const completed = await getOnboardingStatus();
                if (!completed) {
                    router.replace('/onboarding');
                    return;
                }
            } catch (_) {}
            setReady(true);
        };
        check();
    }, [router]);

    if (!ready) {
        return (
            <SafeAreaView style={styles.loadingContainer} edges={['left', 'right']}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </SafeAreaView>
        );
    }

    const renderContent = () => {
        switch (activeTab) {
            case 'transactions':
                return <TransactionsScreen />;
            case 'accounts':
                return <AccountsScreen />;
            case 'budget':
                return <BudgetScreen />;
            case 'stats':
                return <StatsScreen />;
            case 'settings':
                return <SettingsScreen />;
            case 'plus':
                return (
                    <View style={styles.container}>
                        <Text style={styles.title}>Add Transaction</Text>
                        <Text style={styles.subtitle}>Create a new income or expense entry</Text>
                    </View>
                );
            default:
                return (
                    <View style={styles.container}>
                        <Text style={styles.title}>TapBudget</Text>
                        <Text style={styles.subtitle}>Your Personal Budget Tracker</Text>
                    </View>
                );
        }
    };

    return (
        <View style={styles.mainContainer}>
            <View style={styles.contentContainer}>
                {renderContent()}
            </View>
            <BottomNavigation activeTab={activeTab} onTabPress={setActiveTab} />
        </View>
    );
};

export default Home;

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    contentContainer: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.xxl,
    },
    title: {
        fontSize: theme.typography.title.fontSize + 4,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: theme.spacing.sm + 2,
    },
    subtitle: {
        fontSize: theme.typography.bodyMedium.fontSize,
        color: Colors.textPrimary,
        textAlign: 'center',
    },
});