import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PageHeader from '../components/PageHeader';

const CONTACT_EMAIL = 'info@peachxtechnologies.com';

const DOCUMENTS = {
  help: {
    title: 'Help & Support',
    sections: [
      {
        heading: 'Getting Started',
        body: 'TapBudget helps you track expenses, income, and budgets in seconds. Add your first account from the Accounts tab, then log transactions from the Transactions tab or tap the + button.',
      },
      {
        heading: 'Accounts & Transactions',
        body: 'Create accounts for cash, bank cards, or savings. Record expenses and income with categories and optional notes. Transfer money between accounts using the Transfer type when adding a transaction.',
      },
      {
        heading: 'Budgets & Categories',
        body: 'Set monthly budgets per category on the Budget tab. Tap a category to add subcategories and fine-tune limits. Stats shows spending trends and charts based on your data.',
      },
      {
        heading: 'Daily Reminders',
        body: 'Enable Daily Reminder in Settings to get a nudge to log your spending. Choose the time and days that work for you. On Android, allow notifications and exact alarms so reminders arrive on schedule.',
      },
      {
        heading: 'Security',
        body: 'Protect TapBudget with a PIN and optional biometric unlock. Your PIN is stored securely on your device. Data never leaves your phone unless you choose to share it.',
      },
      {
        heading: 'AI Analysis',
        body: 'The AI Analysis feature reviews your spending patterns and offers insights. It runs locally against your stored transactions — no account linking required.',
      },
      {
        heading: 'Need More Help?',
        body: 'Our team is happy to assist with questions, feedback, or bug reports. Reach out anytime and we\'ll get back to you as soon as possible.',
        contact: true,
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    lastUpdated: 'August 18, 2026',
    sections: [
      {
        heading: 'Overview',
        body: 'TapBudget is developed by PeachX Technologies. Privacy is a core principle of the app: your financial data belongs to you and stays on your device. This policy explains what information TapBudget handles and how we protect it.',
      },
      {
        heading: 'Data Stored on Your Device',
        body: 'TapBudget stores the data you enter — accounts, transactions, categories, budgets, statistics, and preferences — locally on your device using on-device storage. The app works offline and does not require registration, bank linking, or cloud sync.',
      },
      {
        heading: 'Data We Do Not Collect',
        body: 'We do not collect, sell, or share your personal or financial information. TapBudget does not access your bank accounts or payment cards, does not collect your name, email, or location, and does not transmit your transaction data to PeachX Technologies during normal use.',
      },
      {
        heading: 'How Your Data Is Used',
        body: 'Your data is used only to provide the features you choose: recording and displaying transactions, computing budgets and statistics, and generating local insights. The AI Analysis feature runs entirely on your device using your stored data.',
      },
      {
        heading: 'Permissions',
        body: 'TapBudget asks for notifications, "Alarms & reminders", and battery optimization exemption so daily reminders can be delivered reliably. Permissions are requested when you first open the app and can be granted, denied, or revoked anytime in your device settings. Denying them only disables optional features such as reminders — tracking your spending always works.',
      },
      {
        heading: 'Security Features',
        body: 'Optional PIN and biometric lock protect access to the app. Your PIN is stored as a salted hash in your device\'s secure storage (Android Keystore / iOS Keychain), and biometric data is processed only by your device\'s operating system. We recommend keeping your device OS updated and using a strong PIN.',
      },
      {
        heading: 'Notifications',
        body: 'If you enable daily reminders, TapBudget schedules local notifications on your device. Notification preferences are stored locally and can be disabled at any time in Settings.',
      },
      {
        heading: 'Third-Party Services',
        body: 'TapBudget is distributed through the Google Play Store, and platform services (such as biometric authentication) are provided by your device\'s operating system. These services are governed by their respective privacy policies. The current version of TapBudget contains no advertising or third-party analytics SDKs.',
      },
      {
        heading: 'Data Retention & Deletion',
        body: 'Your data remains on your device until you delete it or uninstall the app. You can remove individual transactions, accounts, categories, and budgets within the app. Uninstalling TapBudget removes all locally stored data. If you forget your PIN, the "Erase All Data" option on the lock screen permanently deletes app data so you can regain access — this cannot be undone.',
      },
      {
        heading: 'Children\'s Privacy',
        body: 'TapBudget is not directed at children under 13. We do not knowingly collect personal information from children.',
      },
      {
        heading: 'Changes to This Policy',
        body: 'We may update this Privacy Policy from time to time. Material changes will be reflected in the app with an updated date. Continued use of TapBudget after changes constitutes acceptance of the revised policy.',
      },
      {
        heading: 'Contact Us',
        body: 'If you have questions about this Privacy Policy or your data, please contact us.',
        contact: true,
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    lastUpdated: 'August 12, 2026',
    sections: [
      {
        heading: 'Agreement',
        body: 'By downloading, installing, or using TapBudget ("the App"), you agree to these Terms of Service. If you do not agree, please do not use the App. TapBudget is provided by PeachX Technologies ("we", "us", or "our").',
      },
      {
        heading: 'Description of Service',
        body: 'TapBudget is a personal finance tracking tool that lets you manually record expenses, income, transfers, budgets, and view spending statistics. The App is for personal informational purposes only and is not a financial advisor, accountant, or banking service.',
      },
      {
        heading: 'Your Responsibilities',
        body: 'You are responsible for the accuracy of data you enter and for keeping your device and PIN secure. You agree to use TapBudget only for lawful purposes and in compliance with applicable laws.',
      },
      {
        heading: 'No Financial Advice',
        body: 'Insights, charts, and AI analysis in TapBudget are generated from your entered data and are provided for informational purposes only. They do not constitute financial, tax, or investment advice. Consult a qualified professional for financial decisions.',
      },
      {
        heading: 'Data & Availability',
        body: 'Your data is stored locally on your device. We are not responsible for data loss due to device failure, uninstallation, or user error. We recommend regularly reviewing your records. We strive to keep the App available but do not guarantee uninterrupted access.',
      },
      {
        heading: 'Intellectual Property',
        body: 'TapBudget, including its design, code, and branding, is owned by PeachX Technologies. You receive a limited, non-exclusive, non-transferable license to use the App for personal, non-commercial purposes.',
      },
      {
        heading: 'Disclaimer of Warranties',
        body: 'TapBudget is provided "as is" without warranties of any kind, express or implied. We do not warrant that the App will be error-free or meet your specific requirements.',
      },
      {
        heading: 'Limitation of Liability',
        body: 'To the maximum extent permitted by law, PeachX Technologies shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of TapBudget, including financial decisions made based on App data or insights.',
      },
      {
        heading: 'Termination',
        body: 'You may stop using TapBudget at any time by uninstalling the App. We may update, suspend, or discontinue features with reasonable notice where practicable.',
      },
      {
        heading: 'Changes to Terms',
        body: 'We may modify these Terms from time to time. Updated Terms will be available in the App. Continued use after changes constitutes acceptance of the revised Terms.',
      },
      {
        heading: 'Contact',
        body: 'For questions about these Terms, please contact us.',
        contact: true,
      },
    ],
  },
};

const LegalDocumentScreen = () => {
  const router = useRouter();
  const { type: rawType = 'help' } = useLocalSearchParams();
  const type = Array.isArray(rawType) ? rawType[0] : rawType;
  const doc = DOCUMENTS[type] || DOCUMENTS.help;

  const handleContact = () => {
    Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=TapBudget%20Support`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['left','right']}>
      <PageHeader
        title={doc.title}
        showBackArrow
        onBackPress={() => router.back()}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {doc.lastUpdated && (
          <Text style={styles.lastUpdated}>Last updated: {doc.lastUpdated}</Text>
        )}
        {doc.sections.map((section, index) => (
          <View key={index} style={styles.section}>
            <Text style={styles.sectionHeading}>{section.heading}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
            {section.contact && (
              <TouchableOpacity style={styles.contactButton} onPress={handleContact} activeOpacity={0.7}>
                <Ionicons name="mail-outline" size={20} color={Colors.primary} />
                <Text style={styles.contactText}>{CONTACT_EMAIL}</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        <View style={styles.footer}>
          <Text style={styles.footerText}>© {new Date().getFullYear()} PeachX Technologies</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.xxxl,
  },
  lastUpdated: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    marginBottom: theme.spacing.xl,
  },
  section: {
    marginBottom: theme.spacing.xxl,
  },
  sectionHeading: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
    letterSpacing: -0.2,
  },
  sectionBody: {
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.spacing.xxl,
    color: Colors.textSecondary,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  contactText: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '600',
    color: Colors.primary,
  },
  footer: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  footerText: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

export default LegalDocumentScreen;
