'use client';

interface ColumnPreference {
  id: string;
  visible: boolean;
  order: number;
  width?: number;
}

interface TablePreferences {
  tableId: string;
  columns: ColumnPreference[];
  updatedAt: string;
}

const STORAGE_KEY = 'table-column-preferences';

export class ColumnPreferencesManager {
  private static instance: ColumnPreferencesManager;
  private preferences: Map<string, TablePreferences> = new Map();

  private constructor() {
    this.loadFromStorage();
  }

  static getInstance(): ColumnPreferencesManager {
    if (!ColumnPreferencesManager.instance) {
      ColumnPreferencesManager.instance = new ColumnPreferencesManager();
    }
    return ColumnPreferencesManager.instance;
  }

  private loadFromStorage(): void {
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored) as TablePreferences[];
        data.forEach((pref) => {
          this.preferences.set(pref.tableId, pref);
        });
      }
    } catch (error) {
      console.error('Failed to load column preferences:', error);
    }
  }

  private saveToStorage(): void {
    if (typeof window === 'undefined') return;

    try {
      const data = Array.from(this.preferences.values());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save column preferences:', error);
    }
  }

  getPreferences(tableId: string): TablePreferences | null {
    return this.preferences.get(tableId) || null;
  }

  setPreferences(tableId: string, columns: ColumnPreference[]): void {
    const preferences: TablePreferences = {
      tableId,
      columns,
      updatedAt: new Date().toISOString()
    };

    this.preferences.set(tableId, preferences);
    this.saveToStorage();
  }

  updateColumnVisibility(
    tableId: string,
    columnId: string,
    visible: boolean
  ): void {
    const existing = this.getPreferences(tableId);
    if (!existing) return;

    const updatedColumns = existing.columns.map((col) =>
      col.id === columnId ? { ...col, visible } : col
    );

    this.setPreferences(tableId, updatedColumns);
  }

  updateColumnOrder(
    tableId: string,
    columnOrders: { id: string; order: number }[]
  ): void {
    const existing = this.getPreferences(tableId);
    if (!existing) return;

    const updatedColumns = existing.columns.map((col) => {
      const orderUpdate = columnOrders.find((o) => o.id === col.id);
      return orderUpdate ? { ...col, order: orderUpdate.order } : col;
    });

    this.setPreferences(tableId, updatedColumns);
  }

  resetPreferences(tableId: string): void {
    this.preferences.delete(tableId);
    this.saveToStorage();
  }

  exportPreferences(): string {
    return JSON.stringify(Array.from(this.preferences.values()), null, 2);
  }

  importPreferences(data: string): boolean {
    try {
      const preferences = JSON.parse(data) as TablePreferences[];
      preferences.forEach((pref) => {
        this.preferences.set(pref.tableId, pref);
      });
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Failed to import preferences:', error);
      return false;
    }
  }
}

// Hook for using column preferences in React components
export function useColumnPreferences(tableId: string) {
  const manager = ColumnPreferencesManager.getInstance();

  const getPreferences = () => manager.getPreferences(tableId);

  const setPreferences = (columns: ColumnPreference[]) => {
    manager.setPreferences(tableId, columns);
  };

  const updateVisibility = (columnId: string, visible: boolean) => {
    manager.updateColumnVisibility(tableId, columnId, visible);
  };

  const updateOrder = (columnOrders: { id: string; order: number }[]) => {
    manager.updateColumnOrder(tableId, columnOrders);
  };

  const reset = () => {
    manager.resetPreferences(tableId);
  };

  return {
    getPreferences,
    setPreferences,
    updateVisibility,
    updateOrder,
    reset
  };
}
