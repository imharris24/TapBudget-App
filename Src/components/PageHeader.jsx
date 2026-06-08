import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';

const PageHeader = ({ title, showBackArrow = false, onBackPress, rightIcon, onRightPress }) => {
  return (
    <View style={styles.header}>
      {showBackArrow && (
        <TouchableOpacity style={styles.backButton} onPress={onBackPress}>
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
      )}
      <Text style={[styles.headerTitle, (showBackArrow || rightIcon) && styles.headerTitleFlex]}>{title}</Text>
      {rightIcon && (
        <TouchableOpacity style={styles.rightButton} onPress={onRightPress}>
          <Ionicons name={rightIcon} size={28} color={Colors.textPrimary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 8 : 16,
    paddingBottom: 16,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerTitleFlex: {
    flex: 1,
  },
  rightButton: {
    padding: 4,
  },
});

export default PageHeader;
