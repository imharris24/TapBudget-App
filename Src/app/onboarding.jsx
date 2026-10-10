import { useState, useRef, useCallback, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, useWindowDimensions, Animated, PanResponder } from 'react-native';
import { useRouter } from 'expo-router';
import { setOnboardingStatus } from '../utils/database';
import { Button } from '../components/ui';
import OnboardingScreen1 from '../components/onboarding/Screen1';
import OnboardingScreen2 from '../components/onboarding/Screen2';
import OnboardingScreen3 from '../components/onboarding/Screen3';
import CurrencySetupScreen from '../components/onboarding/CurrencySetupScreen';
import AccountSetupScreen from '../components/onboarding/AccountSetupScreen';
import CategoryReviewScreen from '../components/onboarding/CategoryReviewScreen';
import Colors from '../constants/colors';
import theme from '../constants/theme';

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
  const { width } = useWindowDimensions();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const dotAnim = useRef(new Animated.Value(0)).current;

  // Keep the pager aligned when the window width changes (rotation,
  // fold/unfold, split-screen) — but never interfere with slide animations.
  const prevWidthRef = useRef(width);
  useEffect(() => {
    if (prevWidthRef.current === width) return;
    prevWidthRef.current = width;
    slideAnim.setValue(-currentScreen * width);
  }, [width, currentScreen, slideAnim]);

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
    <View style={styles.container}>
      {/* Skip Button */}
      <Button
        label="Skip"
        variant="ghost"
        size="sm"
        onPress={completeOnboarding}
        style={styles.skipButton}
      />

      {/* Screens Container */}
      <View style={styles.screenContainer} {...panResponder.panHandlers}>
        <Animated.View 
          style={[
            styles.slidesContainer,
            { width: width * screens.length, transform: [{ translateX: slideAnim }] }
          ]}
        >
          {screens.map((Screen, index) => (
            <View key={index} style={[styles.slide, { width }]}>
              <Screen.component />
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
              hitSlop={13}
              accessibilityRole="button"
              accessibilityLabel={`Go to page ${index + 1}`}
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
          <Button label="Next" variant="primary" fullWidth onPress={handleNext} />
        ) : (
          <Button label="Get Started" variant="primary" fullWidth onPress={completeOnboarding} />
        )}
      </View>
    </View>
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
    backgroundColor: 'rgba(13,148,136,0.08)',
  },
  screenContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  slidesContainer: {
    flexDirection: 'row',
    height: '100%',
  },
  slide: {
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
});

export default Onboarding;
