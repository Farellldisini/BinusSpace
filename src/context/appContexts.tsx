import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type { Booking, ClassSchedule, Database, Room, ToastMessage } from '../types';
import { isBookingPast } from '../utils/time';
import {
  AppContext,
  type AppContextValue,
  type NewBookingInput,
} from './useApp';

const BOOKINGS_STORAGE_KEY = 'binusspace_bookings';
const SIDEBAR_STORAGE_KEY = 'binusspace_sidebar_minimized';
const TOAST_DURATION_MS = 4000;

function isBookingRecord(value: unknown): value is Booking {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.roomId === 'number' &&
    typeof obj.date === 'string' &&
    typeof obj.startTime === 'string' &&
    typeof obj.endTime === 'string' &&
    typeof obj.attendees === 'number' &&
    typeof obj.purpose === 'string' &&
    typeof obj.createdAt === 'string'
  );
}

function loadBookingsFromStorage(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBookingRecord);
  } catch {
    return [];
  }
}

function loadSidebarState(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function safeSaveToStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`Failed to save ${key} to localStorage:`, err);
  }
}

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>(loadBookingsFromStorage);
  const [isSidebarMinimized, setIsSidebarMinimized] = useState<boolean>(loadSidebarState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const controller = new AbortController();

    async function loadDatabase() {
      try {
        setIsLoading(true);
        setFetchError(null);
        const response = await fetch('/data/db.json', { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Failed to load data (${response.status})`);
        }
        const data = (await response.json()) as Partial<Database>;
        if (!Array.isArray(data.rooms) || !Array.isArray(data.schedules)) {
          throw new Error('Invalid database format');
        }
        setRooms(data.rooms);
        setSchedules(data.schedules);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to load room data.';
        setFetchError(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDatabase();

    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    safeSaveToStorage(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    safeSaveToStorage(SIDEBAR_STORAGE_KEY, String(isSidebarMinimized));
  }, [isSidebarMinimized]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarMinimized((prev) => !prev);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = createUniqueId('toast');
      setToasts((prev) => [...prev, { id, type, message }]);

      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, TOAST_DURATION_MS);

      toastTimersRef.current.set(id, timerId);
    },
    []
  );

  const addBooking = useCallback((input: NewBookingInput): Booking => {
    const newBooking: Booking = {
      id: createUniqueId('bk'),
      roomId: input.roomId,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      attendees: input.attendees,
      purpose: input.purpose.trim(),
      createdAt: new Date().toISOString(),
    };
    setBookings((prev) => [...prev, newBooking]);
    return newBooking;
  }, []);

  const updateBookingTime = useCallback(
    (bookingId: string, startTime: string, endTime: string) => {
      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId ? { ...booking, startTime, endTime } : booking
        )
      );
    },
    []
  );

  const cancelBooking = useCallback((bookingId: string) => {
    setBookings((prev) => prev.filter((booking) => booking.id !== bookingId));
  }, []);

  const getRoomById = useCallback(
    (roomId: number) => rooms.find((room) => room.id === roomId),
    [rooms]
  );

  const upcomingBookingsCount = useMemo(
    () => bookings.filter((booking) => !isBookingPast(booking)).length,
    [bookings]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      rooms,
      schedules,
      isLoading,
      fetchError,
      bookings,
      upcomingBookingsCount,
      isSidebarMinimized,
      toggleSidebar,
      toasts,
      showToast,
      dismissToast,
      addBooking,
      updateBookingTime,
      cancelBooking,
      getRoomById,
    }),
    [
      rooms,
      schedules,
      isLoading,
      fetchError,
      bookings,
      upcomingBookingsCount,
      isSidebarMinimized,
      toggleSidebar,
      toasts,
      showToast,
      dismissToast,
      addBooking,
      updateBookingTime,
      cancelBooking,
      getRoomById,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
