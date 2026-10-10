import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions, Image } from 'react-native';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import onboarding2Image from '../../assets/img/onboarding-2.png';

const OnboardingScreen2 = () => {
  const { height } = useWindowDimensions();
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Illustration Area */}
        <View style={[styles.illustrationContainer, { height: height * 0.45 }]}>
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
    paddingHorizontal: theme.spacing.xxxl,
  },
  illustrationContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: rs(250),
    height: rs(250),
  },
  textContainer: {
    alignItems: 'center',
    marginTop: theme.spacing.xxxl + theme.spacing.sm,
  },
  headline: {
    fontSize: theme.typography.hero.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    letterSpacing: -0.5,
  },
  subtext: {
    fontSize: theme.typography.subheading.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xxl,
  },
});

export default OnboardingScreen2;
