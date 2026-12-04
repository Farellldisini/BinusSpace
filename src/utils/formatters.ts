import type { RoomType } from '../types';

const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  classroom: 'Classroom',
  lab: 'Lab',
  meeting: 'Meeting',
  auditorium: 'Auditorium',
};

const FACILITY_LABELS: Record<string, string> = {
  projector: 'Projector',
  whiteboard: 'Whiteboard',
  ac: 'AC',
  pcs: 'PCs',
  'sound-system': 'Sound system',
};

export function formatRoomType(type: RoomType): string {
  return ROOM_TYPE_LABELS[type] ?? type;
}

export function formatFacility(facility: string): string {
  const normalized = facility.toLowerCase();
  if (FACILITY_LABELS[normalized]) {
    return FACILITY_LABELS[normalized];
  }
  return facility
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
