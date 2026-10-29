import React from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Image } from 'react-native';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import onboarding3Image from '../../assets/img/onboarding-3.png';

const { width, height } = Dimensions.get('window');

const OnboardingScreen3 = ({ onGetStarted }) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Illustration Area */}
        <View style={styles.illustrationContainer}>
          <Image 
            source={onboarding3Image}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.headline}>Start simple, grow smart</Text>
          <Text style={styles.subtext}>
            Begin with basics. Your budget evolves with you.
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
    height: height * 0.45,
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

export default OnboardingScreen3;
