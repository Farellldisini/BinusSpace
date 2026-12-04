import { AlertCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useApp } from '../context/useApp';
import type { Booking, Room } from '../types';
import { validateBookingTime } from '../utils/bookingValidations';
import { formatLongDate, formatShortDate, generateTimeSlots } from '../utils/time';

interface EditTimeModalProps {
  booking: Booking;
  room: Room;
  onClose: () => void;
}

export function EditTimeModal({ booking, room, onClose }: EditTimeModalProps) {
  const { rooms, schedules, bookings, updateBookingTime, showToast } = useApp();

  const [startTime, setStartTime] = useState(booking.startTime);
  const [endTime, setEndTime] = useState(booking.endTime);
  const [touchedStart, setTouchedStart] = useState(false);
  const [touchedEnd, setTouchedEnd] = useState(false);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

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
      validateBookingTime({
        room,
        date: booking.date,
        startTime,
        endTime,
        schedules,
        userBookings: bookings,
        rooms,
        excludeBookingId: booking.id,
      }),
    [room, booking.date, booking.id, startTime, endTime, schedules, bookings, rooms]
  );

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHasTriedSubmit(true);

    if (!validation.isValid) {
      return;
    }

    updateBookingTime(booking.id, startTime, endTime);
    showToast(
      'success',
      `Booking moved to ${formatShortDate(booking.date)}, ${startTime}–${endTime}`
    );
    onClose();
  }

  const visibleStartError =
    touchedStart || hasTriedSubmit ? validation.startTimeError : undefined;
  const visibleEndError =
    touchedEnd || hasTriedSubmit ? validation.endTimeError : undefined;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-time-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="edit-time-modal-title" className="modal-title">
            Edit booking time
          </h2>
          <span className="modal-esc-hint">Esc to close</span>
        </div>

        <div className="cancel-summary">
          <div className="cancel-summary__title">
            {room.name} · {booking.purpose}
          </div>
          <div className="cancel-summary__sub">
            {formatLongDate(booking.date)} · {booking.attendees}{' '}
            {booking.attendees === 1 ? 'person' : 'people'}
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="edit-start" className="form-label">
                Start time
              </label>
              <select
                id="edit-start"
                className={`control-select ${visibleStartError ? 'form-control-error' : ''}`}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                onBlur={() => setTouchedStart(true)}
              >
                {startOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {visibleStartError && (
                <div className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{visibleStartError}</span>
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="edit-end" className="form-label">
                End time
              </label>
              <select
                id="edit-end"
                className={`control-select ${visibleEndError ? 'form-control-error' : ''}`}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                onBlur={() => setTouchedEnd(true)}
              >
                {endOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {visibleEndError && (
                <div className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{visibleEndError}</span>
                </div>
              )}
            </div>
          </div>

          {validation.dateError && (
            <div className="field-error">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{validation.dateError}</span>
            </div>
          )}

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
