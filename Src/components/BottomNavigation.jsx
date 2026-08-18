import React, { useState, useCallback, useRef } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Platform, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';

const BottomNavigation = ({ activeTab, onTabPress }) => {
  const [pressedTab, setPressedTab] = useState(null);
  const animatedValues = useRef({}).current;
  
  const tabs = [
    { id: 'transactions', label: 'Transactions', icon: 'list-outline', iconActive: 'list' },
    { id: 'accounts',     label: 'Accounts',     icon: 'wallet-outline', iconActive: 'wallet' },
    { id: 'budget',       label: 'Budget',       icon: 'pie-chart-outline', iconActive: 'pie-chart' },
    { id: 'stats',        label: 'Stats',        icon: 'bar-chart-outline', iconActive: 'bar-chart' },
    { id: 'settings',     label: 'Settings',     icon: 'settings-outline', iconActive: 'settings' },
  ];
  
  // Initialize animated values for each tab immediately
  tabs.forEach(tab => {
    if (!animatedValues[tab.id]) {
      animatedValues[tab.id] = {
        scale: new Animated.Value(1),
        opacity: new Animated.Value(1),
        pillHeight: new Animated.Value(activeTab === tab.id ? 3 : 0),
        iconBgScale: new Animated.Value(activeTab === tab.id ? 1 : 0),
      };
    }
  });

  const handleTabPress = useCallback((tabId) => {
    setPressedTab(tabId);
    
    // Ensure animated values exist
    if (!animatedValues[tabId]) {
      animatedValues[tabId] = {
        scale: new Animated.Value(1),
        opacity: new Animated.Value(1),
        pillHeight: new Animated.Value(activeTab === tabId ? 3 : 0),
        iconBgScale: new Animated.Value(activeTab === tabId ? 1 : 0),
      };
    }
    
    // Press animation
    Animated.parallel([
      Animated.timing(animatedValues[tabId].scale, {
        toValue: 0.93,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(animatedValues[tabId].opacity, {
        toValue: 0.7,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Release animation
      Animated.parallel([
        Animated.spring(animatedValues[tabId].scale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(animatedValues[tabId].opacity, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    });
    
    setTimeout(() => setPressedTab(null), 150);
    onTabPress(tabId);
  }, [onTabPress, animatedValues, activeTab]);
  
  // Animate active state changes
  React.useEffect(() => {
    tabs.forEach(tab => {
      const isActive = activeTab === tab.id;
      
      // Ensure animated values exist
      if (!animatedValues[tab.id]) {
        animatedValues[tab.id] = {
          scale: new Animated.Value(1),
          opacity: new Animated.Value(1),
          pillHeight: new Animated.Value(isActive ? 3 : 0),
          iconBgScale: new Animated.Value(isActive ? 1 : 0),
        };
      }
      
      // Animate pill height
      Animated.spring(animatedValues[tab.id].pillHeight, {
        toValue: isActive ? 3 : 0,
        tension: 200,
        friction: 7,
        useNativeDriver: false,
      }).start();
      
      // Animate icon background
      Animated.spring(animatedValues[tab.id].iconBgScale, {
        toValue: isActive ? 1 : 0,
        tension: 150,
        friction: 8,
        useNativeDriver: true,
      }).start();
    });
  }, [activeTab, animatedValues]);


  const renderTab = useCallback((tab) => {
    const isActive  = activeTab === tab.id;
    const isPressed = pressedTab === tab.id;
    
    // Get animated values with fallbacks
    const animValues = animatedValues[tab.id] || {
      scale: new Animated.Value(1),
      opacity: new Animated.Value(1),
      pillHeight: new Animated.Value(isActive ? 3 : 0),
      iconBgScale: new Animated.Value(isActive ? 1 : 0),
    };

    return (
      <TouchableOpacity
        key={tab.id}
        style={[
          styles.navItem,
          {
            transform: [{ scale: animValues.scale }],
            opacity: animValues.opacity,
          }
        ]}
        onPress={() => handleTabPress(tab.id)}
        activeOpacity={1}
      >
        {/* Active pill indicator */}
        <Animated.View 
          style={[
            styles.activePill,
            {
              height: animValues.pillHeight,
              opacity: animValues.pillHeight,
            }
          ]} 
        />

        <View style={styles.iconWrap}>
          <Animated.View style={[
            styles.iconBg,
            isActive && styles.iconBgActive,
            {
              transform: [{ scale: animValues.iconBgScale }],
            }
          ]} />
          <Ionicons
            name={isActive ? tab.iconActive : tab.icon}
            size={22}
            color={isActive ? Colors.background : Colors.textPrimary}
            style={styles.icon}
          />
        </View>

        <Text
          style={[styles.label, isActive ? styles.labelActive : styles.labelInactive]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  }, [activeTab, pressedTab, handleTabPress]);

  return (
    <View style={styles.safeArea}>
      <View style={styles.navContainer}>

        {/* All tabs distributed evenly */}
        {tabs.map(renderTab)}

      </View>
    </View>
  );
};

const NAV_HEIGHT = rs(72);

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: Colors.surface,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
      },
      android: { elevation: 12 },
    }),
  },

  navContainer: {
    flexDirection: 'row',
    height: NAV_HEIGHT,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(15,23,42,0.06)',
    position: 'relative',
  },


  /* ── Individual tab ── */
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.xs - 1,
  },
  navItemPressed: {
    opacity: 0.6,
    transform: [{ scale: 0.93 }],
  },

  activePill: {
    position: 'absolute',
    top: 0,
    width: rs(32),
    height: 3,
    borderRadius: theme.radius.full,
    backgroundColor: Colors.primary,
  },

  iconWrap: {
    width: rs(40),
    height: rs(40),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconBg: {
    position: 'absolute',
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    backgroundColor: Colors.primary,
  },
  iconBgActive: {
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
    }),
  },
  icon: {
    zIndex: 1,
  },

  label: {
    fontSize: theme.typography.micro.fontSize,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  labelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  labelInactive: {
    color: Colors.textMuted,
  },

});

export default BottomNavigation;