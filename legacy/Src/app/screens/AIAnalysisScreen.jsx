import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Easing } from 'react-native';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import PageHeader from '../../components/PageHeader';
import DonutChart from '../../components/charts/DonutChart';
import { getTransactions, getAccounts, getCategories, getCurrency, CURRENCIES } from '../../utils/database';
import useReloadOnActive from '../../utils/useReloadOnActive';
import { analyzeFinances, getPeriodRange, formatMoney } from '../../utils/statsEngine';

const ANALYSIS_STEPS = [
  'Scanning transaction history',
  'Detecting spending patterns',
  'Comparing month-over-month trends',
  'Evaluating budgets & accounts',
  'Compiling personalized insights',
];

const toneStyles = {
  positive: { color: '#059669', bg: 'rgba(5,150,105,0.12)', icon: 'checkmark-circle-outline' },
  warning: { color: '#D97706', bg: 'rgba(217,119,6,0.12)', icon: 'alert-circle-outline' },
  neutral: { color: '#0D9488', bg: 'rgba(13,148,136,0.12)', icon: 'information-circle-outline' },
};

const InsightCard = ({ icon, tone, title, message }) => {
  const ts = toneStyles[tone] || toneStyles.neutral;
  return (
    <View style={styles.insightCard}>
      <View style={[styles.insightIcon, { backgroundColor: ts.bg }]}>
        <Ionicons name={icon || ts.icon} size={20} color={ts.color} />
      </View>
      <View style={styles.insightText}>
        <Text style={styles.insightTitle}>{title}</Text>
        <Text style={styles.insightMessage}>{message}</Text>
      </View>
    </View>
  );
};

const AIAnalysisScreen = () => {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [phase, setPhase] = useState('loading');
  const [stepIndex, setStepIndex] = useState(0);
  const [analysisKey, setAnalysisKey] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const timers = useRef([]);

  const runSteps = useCallback(() => {
    setPhase('loading');
    setStepIndex(0);
    progress.setValue(0);

    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];

    Animated.timing(progress, {
      toValue: 1,
      duration: ANALYSIS_STEPS.length * 650,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    ANALYSIS_STEPS.forEach((_, i) => {
      const t = setTimeout(() => setStepIndex(i), i * 650);
      timers.current.push(t);
    });
    const done = setTimeout(() => setPhase('done'), ANALYSIS_STEPS.length * 650 + 250);
    timers.current.push(done);
  }, [progress]);

  useFocusEffect(
    useCallback(() => {
      loadData();
      runSteps();
      return () => {
        timers.current.forEach((t) => clearTimeout(t));
        timers.current = [];
      };
    }, [analysisKey])
  );

  const loadData = async () => {
    try {
      const [txns, accs, cats, currency] = await Promise.all([
        getTransactions(),
        getAccounts(),
        getCategories(),
        getCurrency(),
      ]);
      const cur = CURRENCIES.find((c) => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setTransactions(txns);
      setAccounts(accs);
      setCategories(cats);
    } catch (_) {}
  };

  useReloadOnActive(loadData);

  const analysis = useMemo(
    () => analyzeFinances({ transactions, accounts, categories, range: getPeriodRange('all'), currencySymbol }),
    [transactions, accounts, categories, currencySymbol]
  );

  useEffect(() => () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  }, []);

  const fmt = (v) => formatMoney(v, currencySymbol);
  const scoreColor = analysis.score >= 80 ? '#10B981' : analysis.score >= 60 ? '#0D9488' : analysis.score >= 40 ? '#F59E0B' : '#EF4444';
  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.container}>
      <PageHeader title="AI Analysis" showBackArrow onBackPress={() => router.back()} />

      {phase === 'loading' ? (
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            style={styles.aiBrain}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="sparkles" size={44} color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.loadingTitle}>Analyzing your finances</Text>
          <Text style={styles.loadingSubtitle}>
            TapBudget AI is reading {transactions.length} transaction{transactions.length === 1 ? '' : 's'} across {accounts.length} account{accounts.length === 1 ? '' : 's'}...
          </Text>

          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>

          <View style={styles.stepsList}>
            {ANALYSIS_STEPS.map((label, i) => {
              const done = i < stepIndex;
              const active = i === stepIndex;
              return (
                <View key={label} style={[styles.stepRow, active && styles.stepRowActive]}>
                  <View style={[styles.stepDot, (done || active) && styles.stepDotActive]}>
                    {done ? (
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    ) : active ? (
                      <Ionicons name="ellipsis-horizontal" size={13} color="#FFFFFF" />
                    ) : null}
                  </View>
                  <Text style={[styles.stepLabel, (done || active) && styles.stepLabelActive]}>{label}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Score hero */}
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            style={styles.scoreCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.scoreHeaderLabel}>FINANCIAL HEALTH SCORE</Text>
            <View style={styles.scoreHeroRow}>
              <DonutChart data={[{ value: analysis.score, color: '#FFFFFF' }]} size={140} strokeWidth={16} trackColor="rgba(255,255,255,0.25)">
                <Text style={[styles.scoreValue, { color: scoreColor }]}>{analysis.score}</Text>
                <Text style={styles.scoreMax}>/100</Text>
              </DonutChart>
              <View style={styles.scoreInfo}>
                <Text style={styles.scoreLabel}>{analysis.scoreLabel}</Text>
                <Text style={styles.scoreSubtitle}>{analysis.summaryText}</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Quick numbers */}
          <View style={styles.quickRow}>
            <View style={styles.quickItem}>
              <Text style={styles.quickValue}>{fmt(analysis.totals.income)}</Text>
              <Text style={styles.quickLabel}>Income</Text>
            </View>
            <View style={styles.quickDivider} />
            <View style={styles.quickItem}>
              <Text style={styles.quickValue}>{fmt(analysis.totals.expense)}</Text>
              <Text style={styles.quickLabel}>Expenses</Text>
            </View>
            <View style={styles.quickDivider} />
            <View style={styles.quickItem}>
              <Text style={[styles.quickValue, { color: analysis.totals.net >= 0 ? '#059669' : '#DC2626' }]}>
                {fmt(analysis.totals.net)}
              </Text>
              <Text style={styles.quickLabel}>Net</Text>
            </View>
          </View>

          {/* Findings */}
          <Text style={styles.sectionLabel}>Key Findings</Text>
          <View style={styles.cardGroup}>
            {analysis.findings.map((f, i) => (
              <InsightCard key={`f-${i}`} {...f} />
            ))}
          </View>

          {/* Anomalies */}
          {analysis.anomalies.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>Anomalies Detected</Text>
              <View style={styles.cardGroup}>
                {analysis.anomalies.map((a, i) => (
                  <InsightCard key={`a-${i}`} {...a} tone="warning" />
                ))}
              </View>
            </>
          )}

          {/* Recommendations */}
          <Text style={styles.sectionLabel}>Recommendations</Text>
          <View style={styles.cardGroup}>
            {analysis.recommendations.map((r, i) => (
              <InsightCard key={`r-${i}`} {...r} tone="positive" />
            ))}
          </View>

          <TouchableOpacity style={styles.retryButton} onPress={() => setAnalysisKey((k) => k + 1)} activeOpacity={0.8}>
            <Ionicons name="refresh" size={18} color={Colors.primary} />
            <Text style={styles.retryText}>Re-run Analysis</Text>
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            Generated on-device by TapBudget's analysis engine. Your data never leaves your phone.
          </Text>
        </ScrollView>
      )}
    </View>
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

  // Loading
  loadingContainer: {
    flex: 1,
    paddingHorizontal: theme.spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBrain: {
    width: rs(88),
    height: rs(88),
    borderRadius: rs(44),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xxl,
    ...theme.shadow.primary,
  },
  loadingTitle: {
    fontSize: theme.typography.title.fontSize - 8,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  loadingSubtitle: {
    fontSize: theme.typography.caption.fontSize + 1,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xxl + 4,
  },
  progressTrack: {
    width: '100%',
    height: theme.spacing.sm,
    borderRadius: theme.spacing.xs,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: theme.spacing.xxl + 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: theme.spacing.xs,
    backgroundColor: '#8B5CF6',
  },
  stepsList: {
    width: '100%',
    gap: theme.spacing.md + 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    opacity: 0.4,
  },
  stepRowActive: {
    opacity: 1,
  },
  stepDot: {
    width: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  stepDotActive: {
    backgroundColor: '#8B5CF6',
  },
  stepLabel: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  stepLabelActive: {
    fontWeight: '700',
  },

  // Score hero
  scoreCard: {
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
    ...theme.shadow.primary,
  },
  scoreHeaderLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 1,
    marginBottom: theme.spacing.md,
  },
  scoreHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: theme.typography.display.fontSize,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scoreMax: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  scoreInfo: {
    flex: 1,
    marginLeft: theme.spacing.xl,
  },
  scoreLabel: {
    fontSize: theme.typography.title.fontSize - 6,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: theme.spacing.xs,
  },
  scoreSubtitle: {
    fontSize: theme.typography.caption.fontSize,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: theme.spacing.lg + 2,
  },

  // Quick numbers
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.sm + 2,
    marginBottom: theme.spacing.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
  },
  quickDivider: {
    width: 1,
    height: rs(30),
    backgroundColor: '#F1F5F9',
  },
  quickValue: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  quickLabel: {
    fontSize: theme.typography.micro.fontSize,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Sections
  sectionLabel: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm + 2,
    marginTop: theme.spacing.xs,
  },
  cardGroup: {
    gap: theme.spacing.sm + 2,
    marginBottom: theme.spacing.xl,
  },
  insightCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  insightIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  insightText: {
    flex: 1,
  },
  insightTitle: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  insightMessage: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    lineHeight: theme.spacing.lg + 2,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.lg - 1,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    marginTop: theme.spacing.xs,
  },
  retryText: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.primary,
  },
  disclaimer: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    lineHeight: theme.spacing.lg,
  },
});

export default AIAnalysisScreen;
