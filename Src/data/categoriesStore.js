import {
  getCategories as dbGetCategories,
  getCategoriesByType as dbGetCategoriesByType,
  getCategoryById as dbGetCategoryById,
  saveCategory,
  updateCategory as dbUpdateCategory,
  deleteCategory as dbDeleteCategory,
  restoreDefaultCategories as dbRestoreDefaults,
  deleteDefaultCategories as dbDeleteDefaults,
} from '../utils/database';

export const getCategories = async () => dbGetCategories();

export const getCategoriesByType = async (type) => dbGetCategoriesByType(type);

export const getCategoryById = async (id) => dbGetCategoryById(id);

export const addCategory = async (data) => saveCategory(data);

export const updateCategory = async (id, data) => dbUpdateCategory(id, data);

export const deleteCategory = async (id) => dbDeleteCategory(id);

export const restoreDefaultCategories = async () => dbRestoreDefaults();

export const deleteDefaultCategories = async () => dbDeleteDefaults();
