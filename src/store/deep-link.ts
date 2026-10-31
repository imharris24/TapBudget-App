import { create } from 'zustand';

export interface DeepLinkState {
  addNonce: number;
  addKind: 'expense' | 'income';
  transactionId: string | null;
  requestAdd: (kind?: 'expense' | 'income') => void;
  requestTransaction: (id: string) => void;
  clearAdd: () => void;
  clearTransaction: () => void;
}

export const useDeepLinkStore = create<DeepLinkState>((set) => ({
  addNonce: 0,
  addKind: 'expense',
  transactionId: null,
  requestAdd: (kind = 'expense') =>
    set((state) => ({ addKind: kind, addNonce: state.addNonce + 1 })),
  requestTransaction: (id) => set({ transactionId: id }),
  clearAdd: () => set({ addNonce: 0 }),
  clearTransaction: () => set({ transactionId: null }),
}));
