import { useEffect, type ReactNode } from 'react';

import { useTransactions } from '@/hooks/useTransactions';
import { useWallets } from '@/hooks/useWallets';
import { refreshWidgetData } from '@/services/widget/service';

export function WidgetProvider({ children }: { children: ReactNode }) {
  const { data: wallets = [] } = useWallets(false);
  const { data: transactions = [] } = useTransactions({ limit: 5 });

  useEffect(() => {
    if (wallets.length === 0) {
      return;
    }
    void refreshWidgetData(wallets, transactions).catch(() => undefined);
  }, [wallets, transactions]);

  return children;
}
