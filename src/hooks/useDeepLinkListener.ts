import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { parseDeepLink, routeForNotification, type DeepLink } from '@/lib/deep-links';
import { useDeepLinkStore } from '@/store';

export function navigateToDeepLink(link: DeepLink, router: ReturnType<typeof useRouter>): void {
  switch (link.route) {
    case 'add':
      useDeepLinkStore.getState().requestAdd(link.kind);
      return;
    case 'transaction':
      router.push(`/transaction/${link.id}`);
      return;
    case 'tab':
      router.push(`/${link.tab}`);
      return;
  }
}

export function useDeepLinkListener(): void {
  const router = useRouter();

  useEffect(() => {
    const handleUrl = (url: string) => {
      const link = parseDeepLink(url);
      if (link) {
        navigateToDeepLink(link, router);
      }
    };

    const handleNotification = (data: Record<string, unknown>) => {
      const route = routeForNotification(data);
      if (!route) {
        return;
      }
      switch (route.route) {
        case 'add':
          useDeepLinkStore.getState().requestAdd(route.kind);
          return;
        case 'transaction':
          router.push(`/transaction/${route.id}`);
          return;
        case 'recurring':
          router.push('/recurring');
          return;
        case 'budgets':
          router.push('/budgets');
          return;
      }
    };

    const urlSubscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    let notificationSubscription: { remove: () => void } | undefined;
    try {
      const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
        handleNotification(response.notification.request.content.data ?? {});
      });
      if (subscription && typeof subscription.remove === 'function') {
        notificationSubscription = subscription as { remove: () => void };
      }
    } catch {
      notificationSubscription = undefined;
    }

    Linking.getInitialURL()
      .then((initial) => {
        if (initial) {
          handleUrl(initial);
        }
      })
      .catch(() => undefined);

    return () => {
      urlSubscription.remove();
      notificationSubscription?.remove();
    };
  }, [router]);
}
