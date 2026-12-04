import type { Booking, ClassSchedule, Room } from '../types';
import {
  getDayOfWeek,
  getDiffDaysFromToday,
  isOverlapping,
  isValidYMD,
  timeToMinutes,
} from './time';

export interface BookingFormValues {
  date: string;
  startTime: string;
  endTime: string;
  attendees: string;
  purpose: string;
}

export interface BookingFieldErrors {
  date?: string;
  startTime?: string;
  endTime?: string;
  attendees?: string;
  purpose?: string;
}

export interface TimeValidationParams {
  room: Room;
  date: string;
  startTime: string;
  endTime: string;
  schedules: ClassSchedule[];
  userBookings: Booking[];
  rooms: Room[];
  excludeBookingId?: string;
  now?: Date;
}

export interface TimeValidationResult {
  isValid: boolean;
  dateError?: string;
  startTimeError?: string;
  endTimeError?: string;
  firstError?: string;
}

export interface FormValidationResult {
  isValid: boolean;
  errors: BookingFieldErrors;
}

const MIN_DURATION_MINUTES = 30;
const MAX_DURATION_MINUTES = 180;
const MAX_DAYS_AHEAD = 14;


export function validateBookingTime({
  room,
  date,
  startTime,
  endTime,
  schedules,
  userBookings,
  rooms,
  excludeBookingId,
  now = new Date(),
}: TimeValidationParams): TimeValidationResult {
  let dateError: string | undefined;
  let startTimeError: string | undefined;
  let endTimeError: string | undefined;

  if (!date || !isValidYMD(date)) {
    dateError = 'Select a valid date.';
  } else {
    const dayOfWeek = getDayOfWeek(date);
    const diffDays = getDiffDaysFromToday(date, now);

    if (dayOfWeek === 0) {
      dateError = 'This room is closed on Sundays.';
    } else if (diffDays < 0) {
      dateError = 'You cannot book a date in the past.';
    } else if (diffDays > MAX_DAYS_AHEAD) {
      dateError = `You can book up to ${MAX_DAYS_AHEAD} days ahead.`;
    }
  }

  if (!startTime) {
    startTimeError = 'Select a start time.';
  }
  if (!endTime) {
    endTimeError = 'Select an end time.';
  }

  if (startTime && endTime) {
    const startMins = timeToMinutes(startTime);
    const endMins = timeToMinutes(endTime);
    const openMins = timeToMinutes(room.openTime);
    const closeMins = timeToMinutes(room.closeTime);

    if (Number.isNaN(startMins) || startMins % 30 !== 0) {
      startTimeError = 'Start time must be in 30-minute increments.';
    } else if (startMins < openMins || startMins >= closeMins) {
      startTimeError = `Start time must be within ${room.openTime}–${room.closeTime}.`;
    }

    if (Number.isNaN(endMins) || endMins % 30 !== 0) {
      endTimeError = 'End time must be in 30-minute increments.';
    } else if (endMins <= startMins) {
      endTimeError = 'End time must be after start time.';
    } else if (endMins > closeMins) {
      endTimeError = `End time must be within ${room.openTime}–${room.closeTime}.`;
    } else {
      const duration = endMins - startMins;
      if (duration < MIN_DURATION_MINUTES) {
        endTimeError = 'Bookings must last at least 30 minutes.';
      } else if (duration > MAX_DURATION_MINUTES) {
        endTimeError = 'Bookings can last at most 3 hours.';
      }
    }

    if (!dateError && getDiffDaysFromToday(date, now) === 0 && !startTimeError) {
      const currentMins = now.getHours() * 60 + now.getMinutes();
      if (startMins <= currentMins) {
        startTimeError = 'Start time must be after the current time.';
      }
    }

    if (!dateError && !startTimeError && !endTimeError) {
      const dayOfWeek = getDayOfWeek(date);

      const conflictingClass = schedules.find((schedule) => {
        if (schedule.roomId !== room.id || schedule.dayOfWeek !== dayOfWeek) {
          return false;
        }
        return isOverlapping(
          startMins,
          endMins,
          timeToMinutes(schedule.start),
          timeToMinutes(schedule.end)
        );
      });

      if (conflictingClass) {
        startTimeError = `Overlaps ${conflictingClass.title} (${conflictingClass.start}–${conflictingClass.end}).`;
      } else {
        const conflictingBooking = userBookings.find((booking) => {
          if (booking.id === excludeBookingId || booking.date !== date) {
            return false;
          }
          return isOverlapping(
            startMins,
            endMins,
            timeToMinutes(booking.startTime),
            timeToMinutes(booking.endTime)
          );
        });

        if (conflictingBooking) {
          if (conflictingBooking.roomId === room.id) {
            startTimeError = `Overlaps your booking (${conflictingBooking.startTime}–${conflictingBooking.endTime}).`;
          } else {
            const otherRoom = rooms.find((r) => r.id === conflictingBooking.roomId);
            const roomLabel = otherRoom ? otherRoom.code : `Room ${conflictingBooking.roomId}`;
            startTimeError = `You already have a booking in ${roomLabel} at this time.`;
          }
        }
      }
    }
  }

  const firstError = dateError ?? startTimeError ?? endTimeError;

  return {
    isValid: !dateError && !startTimeError && !endTimeError,
    dateError,
    startTimeError,
    endTimeError,
    firstError,
  };
}


export function validateBookingForm(
  values: BookingFormValues,
  params: Omit<TimeValidationParams, 'date' | 'startTime' | 'endTime'>
): FormValidationResult {
  const timeResult = validateBookingTime({
    ...params,
    date: values.date,
    startTime: values.startTime,
    endTime: values.endTime,
  });

  const errors: BookingFieldErrors = {};
  if (timeResult.dateError) errors.date = timeResult.dateError;
  if (timeResult.startTimeError) errors.startTime = timeResult.startTimeError;
  if (timeResult.endTimeError) errors.endTime = timeResult.endTimeError;

  const attendeesTrimmed = values.attendees.trim();
  const attendeesNum = Number(attendeesTrimmed);
  if (
    attendeesTrimmed === '' ||
    !Number.isInteger(attendeesNum) ||
    attendeesNum < 1
  ) {
    errors.attendees = 'At least 1 attendee is required.';
  } else if (attendeesNum > params.room.capacity) {
    errors.attendees = `This room fits ${params.room.capacity} people.`;
  }

  const purposeLength = values.purpose.trim().length;
  if (purposeLength < 3 || purposeLength > 100) {
    errors.purpose = 'Add a purpose (3–100 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}