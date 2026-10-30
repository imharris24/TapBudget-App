export const GOAL_ICON_PRESETS = [
  'PiggyBank',
  'Target',
  'Home',
  'Car',
  'Plane',
  'GraduationCap',
  'Gift',
  'Heart',
  'ShieldCheck',
  'Coins',
] as const;

export const GOAL_CELEBRATION_THRESHOLD = 100;

export interface GoalMilestone {
  reached: boolean;
  message: string;
}

export function milestoneFor(percent: number): GoalMilestone {
  if (percent >= GOAL_CELEBRATION_THRESHOLD) {
    return { reached: true, message: 'Goal reached! Nice work.' };
  }
  if (percent >= 50) {
    return { reached: true, message: 'Halfway there. Keep it up.' };
  }
  return { reached: false, message: '' };
}
