import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { categoriesRepository } from '@/db/repositories';
import { seedDefaultCategories } from '@/features/categories';
import type { CategoryKind, CreateCategoryInput, UpdateCategoryInput } from '@/lib/schemas';
import { categoryKeys } from './keys';

export function useCategories(kind?: CategoryKind) {
  return useQuery({
    queryKey: categoryKeys.list(kind ?? 'all'),
    queryFn: () => categoriesRepository.list(kind),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCategoryInput) => categoriesRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCategoryInput) => categoriesRepository.update(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => categoriesRepository.softDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useReorderCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => categoriesRepository.reorder(ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useEnsureDefaultCategories() {
  const queryClient = useQueryClient();
  const { data: categories = [], isSuccess } = useCategories();
  const seeded = useRef(false);

  useEffect(() => {
    if (isSuccess && categories.length === 0 && !seeded.current) {
      seeded.current = true;
      void seedDefaultCategories().then(() =>
        queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
      );
    }
  }, [isSuccess, categories.length, queryClient]);
}
