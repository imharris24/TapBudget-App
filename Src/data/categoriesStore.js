import INITIAL_CATEGORIES from './dummyCategories.json';

let nextCategoryId = 100;
let nextSubcategoryId = 1000;

const deepClone = (arr) => arr.map(c => ({
  ...c,
  subcategories: c.subcategories ? c.subcategories.map(s => ({ ...s })) : [],
}));

let categories = deepClone(INITIAL_CATEGORIES);

export const getCategories = () => categories;

export const getCategoriesByType = (type) => categories.filter(c => c.type === type);

export const getCategoryById = (id) => categories.find(c => c.id === id);

export const addCategory = (data) => {
  const id = nextCategoryId++;
  const category = {
    id,
    name: data.name,
    type: data.type,
    icon: data.icon,
    accent_color: data.accentColor,
    monthly_budget: data.monthly_budget || 0,
    subcategories: (data.subcategories || []).map(s => ({
      id: nextSubcategoryId++,
      name: s.name,
      icon: s.icon,
      monthly_budget: s.monthly_budget || 0,
    })),
  };
  categories = [...categories, category];
  return id;
};

export const updateCategory = (id, data) => {
  categories = categories.map(c => {
    if (c.id !== id) return c;
    return {
      ...c,
      name: data.name ?? c.name,
      type: data.type ?? c.type,
      icon: data.icon ?? c.icon,
      accent_color: data.accentColor ?? c.accent_color,
      monthly_budget: data.monthly_budget ?? c.monthly_budget,
      subcategories: data.subcategories
        ? data.subcategories.map(s => ({
            ...s,
            monthly_budget: s.monthly_budget || 0,
          }))
        : c.subcategories,
    };
  });
};

export const deleteCategory = (id) => {
  categories = categories.filter(c => c.id !== id);
};
