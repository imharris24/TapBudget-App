import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { getEntitlementStatus, isPro, setPro } from '@/services/premium/gate';
import { checkLimitSync, type LimitCheck, type LimitKind } from '@/services/premium/limits';
import {
  getProducts,
  openManagement,
  purchaseProduct,
  restorePurchases,
  syncEntitlement,
} from '@/services/payments/service';
import type { ProductId } from '@/services/payments/products';
import { paymentKeys, settingsKeys } from './keys';

export function useIsPro() {
  return useQuery({
    queryKey: settingsKeys.entitlement,
    queryFn: isPro,
  });
}

export function useSetPro() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (active: boolean) => setPro(active),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useEntitlementStatus() {
  return useQuery({
    queryKey: settingsKeys.entitlementStatus,
    queryFn: getEntitlementStatus,
  });
}

export function useProducts() {
  return useQuery({
    queryKey: paymentKeys.products,
    queryFn: getProducts,
    staleTime: 5 * 60_000,
  });
}

export function usePurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: ProductId) => purchaseProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      queryClient.invalidateQueries({ queryKey: paymentKeys.products });
    },
  });
}

export function useRestore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restorePurchases,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useSyncEntitlement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: syncEntitlement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useManageSubscription() {
  return useMutation({
    mutationFn: openManagement,
  });
}

export function useFreeLimit(kind: LimitKind, current: number): LimitCheck {
  const { data: pro = false } = useIsPro();
  return useMemo(() => checkLimitSync(kind, current, pro), [kind, current, pro]);
}

export function usePremiumUpsell() {
  const [context, setContext] = useState<string | null>(null);
  const show = useCallback((ctx = 'generic') => setContext(ctx), []);
  const hide = useCallback(() => setContext(null), []);
  return { visible: context !== null, context, show, hide };
}
