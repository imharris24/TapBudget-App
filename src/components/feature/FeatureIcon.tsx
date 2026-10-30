import type { ComponentType } from 'react';
import * as Lucide from 'lucide-react-native';

interface LucideIconProps {
  size?: number;
  color?: string;
}

const registry = Lucide as unknown as Record<string, ComponentType<LucideIconProps> | undefined>;

export interface FeatureIconProps {
  name: string;
  size?: number;
  color: string;
}

export function FeatureIcon({ name, size = 20, color }: FeatureIconProps) {
  const Icon = registry[name];
  if (!Icon) {
    return null;
  }
  return <Icon size={size} color={color} />;
}
