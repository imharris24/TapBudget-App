import { useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, PanResponder, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { setOnboardingStatus } from '../utils/database';
import OnboardingScreen1 from './onboarding/Screen1';
import OnboardingScreen2 from './onboarding/Screen2';
import OnboardingScreen3 from './onboarding/Screen3';
import Colors from '../constants/colors';

const { width } = Dimensions.get('window');

const Onboarding = () => {
  const [currentScreen, setCurrentScreen] = useState(0);
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const dotAnim = useRef(new Animated.Value(0)).current;

  const screens = [
    { component: OnboardingScreen1 },
    { component: OnboardingScreen2 },
    { component: OnboardingScreen3 },
  ];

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
      router.replace('/screens/SecuritySetupScreen');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
      router.replace('/screens/SecuritySetupScreen');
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
    <SafeAreaView style={styles.container}>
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
    top: 20,
    right: 20,
    zIndex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(13,148,136,0.08)',
  },
  skipText: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '600',
  },
  screenContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  slidesContainer: {
    flexDirection: 'row',
    width: width * 3,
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
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  navigationContainer: {
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 17,
    borderRadius: 28,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  nextText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

export default Onboarding;
