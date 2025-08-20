import { create } from 'zustand';
import type { Feedback, FeedbackFilters, DashboardStats } from '../types';

interface FeedbackStore {
  // Data
  feedback: Feedback[];
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  
  // Filters
  filters: FeedbackFilters;
  
  // Actions
  setFeedback: (feedback: Feedback[]) => void;
  addFeedback: (feedback: Feedback) => void;
  updateFeedback: (id: string, feedback: Partial<Feedback>) => void;
  deleteFeedback: (id: string) => void;
  setStats: (stats: DashboardStats) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setFilters: (filters: FeedbackFilters) => void;
  clearFilters: () => void;
}

export const useFeedbackStore = create<FeedbackStore>((set, get) => ({
  // Initial state
  feedback: [],
  stats: null,
  loading: false,
  error: null,
  filters: {},
  
  // Actions
  setFeedback: (feedback) => set({ feedback }),
  
  addFeedback: (newFeedback) =>
    set((state) => ({
      feedback: [newFeedback, ...state.feedback],
    })),
  
  updateFeedback: (id, updates) =>
    set((state) => ({
      feedback: state.feedback.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    })),
  
  deleteFeedback: (id) =>
    set((state) => ({
      feedback: state.feedback.filter((item) => item.id !== id),
    })),
  
  setStats: (stats) => set({ stats }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setFilters: (filters) => set({ filters }),
  clearFilters: () => set({ filters: {} }),
}));