import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isPro, setPro } from '@/services/premium/gate';
import { settingsKeys } from './keys';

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
      queryClient.invalidateQueries({ queryKey: settingsKeys.entitlement });
    },
  });
}
