import React, { useState } from 'react';
import { StyleSheet, View, Text } from "react-native";
import { Link } from 'expo-router';
import Colors from '../constants/colors';
import BottomNavigation from '../components/BottomNavigation';
import TransactionsScreen from '../screens/TransactionsScreen';
import AccountsScreen from '../screens/AccountsScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Home = () => {
    const [activeTab, setActiveTab] = useState('transactions');

    const renderContent = () => {
        switch (activeTab) {
            case 'transactions':
                return <TransactionsScreen />;
            case 'accounts':
                return <AccountsScreen />;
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
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textPrimary,
        textAlign: 'center',
    },
});