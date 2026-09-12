import { useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, PanResponder } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { setOnboardingStatus } from '../utils/database';
import OnboardingScreen1 from '../components/onboarding/Screen1';
import OnboardingScreen2 from '../components/onboarding/Screen2';
import OnboardingScreen3 from '../components/onboarding/Screen3';
import CurrencySetupScreen from '../components/onboarding/CurrencySetupScreen';
import AccountSetupScreen from '../components/onboarding/AccountSetupScreen';
import CategoryReviewScreen from '../components/onboarding/CategoryReviewScreen';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';

const { width } = Dimensions.get('window');

const screens = [
  { component: OnboardingScreen1 },
  { component: OnboardingScreen2 },
  { component: OnboardingScreen3 },
  { component: CurrencySetupScreen },
  { component: AccountSetupScreen },
  { component: CategoryReviewScreen },
];

const Onboarding = () => {
  const [currentScreen, setCurrentScreen] = useState(0);
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const dotAnim = useRef(new Animated.Value(0)).current;

  const animateToScreen = (screenIndex) => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -screenIndex * width,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(dotAnim, {
        toValue: screenIndex,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handleNext = () => {
    if (currentScreen < screens.length - 1) {
      const nextScreen = currentScreen + 1;
      setCurrentScreen(nextScreen);
      animateToScreen(nextScreen);
    }
  };

  const completeOnboarding = async () => {
    try {
      await setOnboardingStatus();
      router.replace('/SecuritySetupScreen');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
      router.replace('/SecuritySetupScreen');
    }
  };

  const handleDotPress = (index) => {
    if (index !== currentScreen) {
      setCurrentScreen(index);
      animateToScreen(index);
    }
  };

  const panResponder = useCallback(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10;
      },
      onPanResponderRelease: (_, gestureState) => {
        const swipeThreshold = 50;
        const swipeVelocityThreshold = 0.3;
        
        if (Math.abs(gestureState.dx) > swipeThreshold || Math.abs(gestureState.vx) > swipeVelocityThreshold) {
          if (gestureState.dx > 0 && currentScreen > 0) {
            // Swipe right - go to previous screen
            const prevScreen = currentScreen - 1;
            setCurrentScreen(prevScreen);
            animateToScreen(prevScreen);
          } else if (gestureState.dx < 0 && currentScreen < screens.length - 1) {
            // Swipe left - go to next screen
            const nextScreen = currentScreen + 1;
            setCurrentScreen(nextScreen);
            animateToScreen(nextScreen);
          }
        }
      },
    }),
    [currentScreen, screens.length]
  );

  return (
    <SafeAreaView style={styles.container} edges={['left','right']}>
      {/* Skip Button */}
      <TouchableOpacity style={styles.skipButton} onPress={completeOnboarding}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Screens Container */}
      <View style={styles.screenContainer} {...panResponder.panHandlers}>
        <Animated.View 
          style={[
            styles.slidesContainer,
            { transform: [{ translateX: slideAnim }] }
          ]}
        >
          {screens.map((Screen, index) => (
            <View key={index} style={styles.slide}>
              <Screen.component onGetStarted={completeOnboarding} />
            </View>
          ))}
        </Animated.View>
      </View>

      {/* Pagination Dots */}
      <View style={styles.paginationContainer}>
        {screens.map((_, index) => {
          const dotWidth = dotAnim.interpolate({
            inputRange: [index - 1, index, index + 1],
            outputRange: [8, 24, 8],
            extrapolate: 'clamp',
          });
          
          const dotOpacity = dotAnim.interpolate({
            inputRange: [index - 1, index, index + 1],
            outputRange: [0.5, 1, 0.5],
            extrapolate: 'clamp',
          });

          return (
            <TouchableOpacity
              key={index}
              onPress={() => handleDotPress(index)}
              activeOpacity={0.7}
            >
              <Animated.View
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: index === currentScreen ? Colors.primary : '#CBD5E1',
                  },
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Navigation Buttons */}
      <View style={styles.navigationContainer}>
        {currentScreen < screens.length - 1 ? (
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextText}>Next</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.nextButton} onPress={completeOnboarding}>
            <Text style={styles.nextText}>Get Started</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  skipButton: {
    position: 'absolute',
    top: theme.spacing.xl,
    right: theme.spacing.xl,
    zIndex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.xxl,
    backgroundColor: 'rgba(13,148,136,0.08)',
  },
  skipText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.primary,
    fontWeight: '600',
  },
  screenContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  slidesContainer: {
    flexDirection: 'row',
    width: width * screens.length,
    height: '100%',
  },
  slide: {
    width: width,
    flex: 1,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.xxxl,
  },
  dot: {
    height: theme.spacing.sm,
    borderRadius: theme.spacing.xs,
    marginHorizontal: theme.spacing.xs,
  },
  navigationContainer: {
    paddingHorizontal: theme.spacing.xxxl,
    paddingBottom: theme.spacing.xxl,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    paddingVertical: theme.spacing.lg + theme.spacing.xs,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    ...theme.shadow.primary,
  },
  nextText: {
    fontSize: theme.typography.moneyLarge.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

export default Onboarding;
