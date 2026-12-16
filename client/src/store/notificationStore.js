import { create } from 'zustand';

const useNotificationStore = create((set) => ({
  notifications: [],
  addNotification: (item) =>
    set((state) => {
      if (state.notifications.some((n) => n.id === item.id)) return state;
      return { notifications: [{ ...item, read: false }, ...state.notifications].slice(0, 20) };
    }),
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));

export default useNotificationStore;
