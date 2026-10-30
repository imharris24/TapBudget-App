import { categoriesRepository } from '@/db/repositories';
import { defaultCategories } from './defaults';

export async function seedDefaultCategories(locale = 'en'): Promise<number> {
  return categoriesRepository.seedDefaults(defaultCategories(locale));
}
