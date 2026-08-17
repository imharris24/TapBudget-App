import React from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';
import Colors from '../../constants/colors';
import onboarding2Image from '../../assets/img/onboarding-2.png';

const { width, height } = Dimensions.get('window');

const OnboardingScreen2 = () => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Illustration Area */}
        <View style={styles.illustrationContainer}>
          <Image 
            source={onboarding2Image}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.headline}>Your money, your data</Text>
          <Text style={styles.subtext}>
            Everything stays on your phone. No accounts to create. No data to sell. Just you and your budget.
          </Text>
        </View>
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
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  illustrationContainer: {
    height: height * 0.45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 250,
    height: 250,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  headline: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  subtext: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default OnboardingScreen2;
