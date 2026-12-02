export type RoomType = 'classroom' | 'lab' | 'meeting' | 'auditorium';

export interface Room {
  id: number;
  code: string;
  name: string;
  building: string;
  floor: number;
  type: RoomType;
  capacity: number;
  facilities: string[];
  openTime: string;
  closeTime: string;
}

export interface ClassSchedule {
  id: string;
  roomId: number;
  dayOfWeek: number; // 1 = Senin .. 6 = Sabtu, 0 = Minggu (tutup)
  start: string;     // format "HH:mm"
  end: string;       // format "HH:mm"
  title: string;
}

export interface Database {
  rooms: Room[];
  schedules: ClassSchedule[];
}

export interface Booking {
  id: string;
  roomId: number;
  date: string;      
  startTime: string; 
  endTime: string;   
  attendees: number;
  purpose: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}