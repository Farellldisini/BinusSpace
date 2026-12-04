import { createContext, useContext } from 'react';
import type { Booking, ClassSchedule, Room, ToastMessage } from '../types';

export interface NewBookingInput {
  roomId: number;
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose: string;
}

export interface AppContextValue {
  rooms: Room[];
  schedules: ClassSchedule[];
  isLoading: boolean;
  fetchError: string | null;
  bookings: Booking[];
  upcomingBookingsCount: number;
  isSidebarMinimized: boolean;
  toggleSidebar: () => void;
  toasts: ToastMessage[];
  showToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  addBooking: (input: NewBookingInput) => Booking;
  updateBookingTime: (bookingId: string, startTime: string, endTime: string) => void;
  cancelBooking: (bookingId: string) => void;
  getRoomById: (roomId: number) => Room | undefined;
}

export const AppContext = createContext<AppContextValue | undefined>(undefined);

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
