import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const InitialScreen = () => {
  const router = useRouter();

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const hasCompletedOnboarding = await AsyncStorage.getItem('hasCompletedOnboarding');
        
        if (hasCompletedOnboarding === null) {
          // First time user, redirect to onboarding
          router.replace('/onboarding');
        } else {
          // Returning user, redirect to main app
          router.replace('/');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        // Fallback to onboarding if there's an error
        router.replace('/onboarding');
      }
    };

    checkOnboardingStatus();
  }, [router]);

  return null;
};

export default InitialScreen;
