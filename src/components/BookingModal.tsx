import { AlertCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useApp } from '../context/useApp';
import type { Room } from '../types';
import {
  validateBookingForm,
  type BookingFormValues,
} from '../utils/bookingValidations';
import {
  addDaysToYMD,
  formatShortDate,
  generateTimeSlots,
  getTodayYMD,
} from '../utils/time';

interface BookingModalProps {
  room: Room;
  initialDate: string;
  initialStartTime?: string;
  onClose: () => void;
}

type FieldName = keyof BookingFormValues;

export function BookingModal({
  room,
  initialDate,
  initialStartTime = '',
  onClose,
}: BookingModalProps) {
  const { rooms, schedules, bookings, addBooking, showToast } = useApp();

  const todayYMD = getTodayYMD();
  const maxDateYMD = addDaysToYMD(todayYMD, 14);

  const [values, setValues] = useState<BookingFormValues>({
    date: initialDate,
    startTime: initialStartTime,
    endTime: '',
    attendees: '',
    purpose: '',
  });

  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    date: false,
    startTime: false,
    endTime: false,
    attendees: false,
    purpose: false,
  });

  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

  // Tutup modal saat menekan tombol Esc
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const allSlots = useMemo(
    () => generateTimeSlots(room.openTime, room.closeTime, 30),
    [room.openTime, room.closeTime]
  );

  const startOptions = useMemo(() => allSlots.slice(0, -1), [allSlots]);
  const endOptions = useMemo(() => allSlots.slice(1), [allSlots]);

  const validation = useMemo(
    () =>
      validateBookingForm(values, {
        room,
        schedules,
        userBookings: bookings,
        rooms,
      }),
    [values, room, schedules, bookings, rooms]
  );

  function markTouched(field: FieldName) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function updateField(field: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function getVisibleError(field: FieldName): string | undefined {
    if (!touched[field] && !hasTriedSubmit) {
      return undefined;
    }
    return validation.errors[field];
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHasTriedSubmit(true);

    if (!validation.isValid) {
      return;
    }

    const created = addBooking({
      roomId: room.id,
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      attendees: Number(values.attendees),
      purpose: values.purpose.trim(),
    });

    showToast(
      'success',
      `${room.name} booked for ${formatShortDate(created.date)}, ${created.startTime}–${created.endTime}`
    );
    onClose();
  }

  const dateError = getVisibleError('date');
  const startTimeError = getVisibleError('startTime');
  const endTimeError = getVisibleError('endTime');
  const attendeesError = getVisibleError('attendees');
  const purposeError = getVisibleError('purpose');

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="booking-modal-title" className="modal-title">
            Book {room.name}
          </h2>
          <span className="modal-esc-hint">Esc to close</span>
        </div>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              e.target instanceof HTMLElement &&
              e.target.tagName !== 'BUTTON' &&
              !validation.isValid
            ) {
              e.preventDefault();
              setHasTriedSubmit(true);
            }
          }}
          noValidate
        >
          <div className="form-field">
            <label htmlFor="booking-date" className="form-label">
              Date
            </label>
            <input
              id="booking-date"
              type="date"
              min={todayYMD}
              max={maxDateYMD}
              className={`control-input ${dateError ? 'form-control-error' : ''}`}
              value={values.date}
              onChange={(e) => updateField('date', e.target.value)}
              onBlur={() => markTouched('date')}
            />
            {dateError && (
              <div className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{dateError}</span>
              </div>
            )}
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="booking-start" className="form-label">
                Start time
              </label>
              <select
                id="booking-start"
                className={`control-select ${startTimeError ? 'form-control-error' : ''}`}
                value={values.startTime}
                onChange={(e) => updateField('startTime', e.target.value)}
                onBlur={() => markTouched('startTime')}
              >
                <option value="">Select time</option>
                {startOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {startTimeError && (
                <div className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{startTimeError}</span>
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="booking-end" className="form-label">
                End time
              </label>
              <select
                id="booking-end"
                className={`control-select ${endTimeError ? 'form-control-error' : ''}`}
                value={values.endTime}
                onChange={(e) => updateField('endTime', e.target.value)}
                onBlur={() => markTouched('endTime')}
              >
                <option value="">Select time</option>
                {endOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {endTimeError && (
                <div className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{endTimeError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="booking-attendees" className="form-label">
              Attendees
            </label>
            <input
              id="booking-attendees"
              type="number"
              min={1}
              className={`control-input ${attendeesError ? 'form-control-error' : ''}`}
              placeholder={`1–${room.capacity} people`}
              value={values.attendees}
              onChange={(e) => updateField('attendees', e.target.value)}
              onBlur={() => markTouched('attendees')}
            />
            {attendeesError && (
              <div className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{attendeesError}</span>
              </div>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="booking-purpose" className="form-label">
              Purpose
            </label>
            <input
              id="booking-purpose"
              type="text"
              className={`control-input ${purposeError ? 'form-control-error' : ''}`}
              placeholder="e.g. Study group for final exam"
              value={values.purpose}
              onChange={(e) => updateField('purpose', e.target.value)}
              onBlur={() => markTouched('purpose')}
            />
            {purposeError && (
              <div className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{purposeError}</span>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={!validation.isValid}
            >
              Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
