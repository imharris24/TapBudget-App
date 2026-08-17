import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';

const PageHeader = ({ title, showBackArrow = false, onBackPress, rightIcon, onRightPress }) => {
  return (
    <View style={styles.header}>
      {showBackArrow && (
        <TouchableOpacity style={styles.backButton} onPress={onBackPress} activeOpacity={0.7} hitSlop={8}>
          <View style={styles.backButtonInner}>
            <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
          </View>
        </TouchableOpacity>
      )}
      <Text style={[styles.headerTitle, (showBackArrow || rightIcon) && styles.headerTitleFlex]}>{title}</Text>
      {rightIcon && (
        <TouchableOpacity style={styles.rightButton} onPress={onRightPress} activeOpacity={0.7} hitSlop={8}>
          <View style={styles.rightButtonInner}>
            <Ionicons name={rightIcon} size={22} color={Colors.textPrimary} />
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: Platform.OS === 'ios' ? 6 : 14,
    paddingBottom: 14,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 10,
  },
  backButtonInner: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerTitleFlex: {
    flex: 1,
  },
  rightButton: {},
  rightButtonInner: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
});

export default PageHeader;
