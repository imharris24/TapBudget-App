import { useQuery } from '@tanstack/react-query';

import { readWidgetData } from '@/services/widget/service';
import { widgetKeys } from './keys';

export function useWidgetData() {
  return useQuery({
    queryKey: widgetKeys.payload,
    queryFn: () => readWidgetData(),
  });
}
