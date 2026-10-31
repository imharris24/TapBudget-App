import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import type { CategoryKind, CreateCategoryInput, UpdateCategoryInput } from '@/lib/schemas';

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  kind: CategoryKind;
  isDefault: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

interface CategoryRow {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  kind: CategoryKind;
  is_default: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

const CATEGORY_COLUMNS = `id, name, icon, color, kind, is_default, sort_order, created_at, updated_at, deleted_at`;

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    kind: row.kind,
    isDefault: row.is_default === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export interface SeedCategory {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  kind: CategoryKind;
  sortOrder: number;
}

export function createCategoriesRepository(provider: DbProvider) {
  async function list(kind?: CategoryKind): Promise<Category[]> {
    const db = await provider();
    const rows = kind
      ? await db.getAllAsync<CategoryRow>(
          `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE deleted_at IS NULL AND kind = ? ORDER BY sort_order, created_at`,
          kind,
        )
      : await db.getAllAsync<CategoryRow>(
          `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE deleted_at IS NULL ORDER BY sort_order, created_at`,
        );
    return rows.map(mapCategory);
  }

  async function get(id: string): Promise<Category | null> {
    const db = await provider();
    const row = await db.getFirstAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapCategory(row) : null;
  }

  async function create(input: CreateCategoryInput): Promise<Category> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    const maxOrder = await db.getFirstAsync<{ max: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) AS max FROM categories WHERE kind = ?',
      input.kind,
    );
    await db.runAsync(
      `INSERT INTO categories (id, name, icon, color, kind, is_default, sort_order, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      input.name,
      input.icon ?? null,
      input.color ?? null,
      input.kind,
      0,
      (maxOrder?.max ?? 0) + 1,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create category');
    }
    await syncUpsert('categories', created as unknown as Record<string, unknown>);
    return created;
  }

  async function update(input: UpdateCategoryInput): Promise<Category> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Category not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE categories SET name = ?, icon = ?, color = ?, kind = ?, is_default = ?, sort_order = ?, updated_at = ? WHERE id = ?`,
      input.name ?? existing.name,
      input.icon !== undefined ? input.icon : existing.icon,
      input.color !== undefined ? input.color : existing.color,
      input.kind ?? existing.kind,
      input.isDefault !== undefined ? (input.isDefault ? 1 : 0) : existing.isDefault ? 1 : 0,
      input.sortOrder ?? existing.sortOrder,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Category not found after update');
    }
    await syncUpsert('categories', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function reorder(ids: string[]): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.withTransactionAsync(async () => {
      for (let i = 0; i < ids.length; i += 1) {
        const id = ids[i];
        if (!id) {
          continue;
        }
        await db.runAsync(
          'UPDATE categories SET sort_order = ?, updated_at = ? WHERE id = ?',
          i,
          now,
          id,
        );
      }
    });
    for (const id of ids) {
      if (!id) {
        continue;
      }
      const updated = await get(id);
      if (updated) {
        await syncUpsert('categories', updated as unknown as Record<string, unknown>);
      }
    }
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE categories SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    await syncDelete('categories', id, now, now);
  }

  async function seedDefaults(defaults: SeedCategory[]): Promise<number> {
    const db = await provider();
    let count = 0;
    await db.withTransactionAsync(async () => {
      for (const d of defaults) {
        const now = nowMs();
        const result = await db.runAsync(
          `INSERT OR IGNORE INTO categories (id, name, icon, color, kind, is_default, sort_order, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, NULL)`,
          d.id,
          d.name,
          d.icon ?? null,
          d.color ?? null,
          d.kind,
          d.sortOrder,
          now,
          now,
        );
        count += result.changes;
        if (result.changes > 0) {
          const created = await get(d.id);
          if (created) {
            await syncUpsert('categories', created as unknown as Record<string, unknown>);
          }
        }
      }
    });
    return count;
  }

  return { list, get, create, update, reorder, softDelete, seedDefaults };
}

export type CategoriesRepository = ReturnType<typeof createCategoriesRepository>;
