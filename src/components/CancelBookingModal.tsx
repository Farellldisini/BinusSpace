import { useEffect } from 'react';
import type { Booking } from '../types';
import { formatLongDate } from '../utils/time';

interface CancelBookingModalProps {
  booking: Booking;
  roomName: string;
  onKeep: () => void;
  onConfirmCancel: () => void;
}

export function CancelBookingModal({
  booking,
  roomName,
  onKeep,
  onConfirmCancel,
}: CancelBookingModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onKeep();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onKeep]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onKeep();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="cancel-modal-title" className="modal-title">
            Cancel this booking?
          </h2>
          <span className="modal-esc-hint">Esc to close</span>
        </div>

        <div className="cancel-summary">
          <div className="cancel-summary__title">
            {roomName} · {formatLongDate(booking.date)} · {booking.startTime}–{booking.endTime}
          </div>
          <div className="cancel-summary__sub">
            {booking.purpose} · {booking.attendees}{' '}
            {booking.attendees === 1 ? 'person' : 'people'}
          </div>
        </div>

        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          This can&apos;t be undone.
        </p>

        <div className="modal-actions">
          <button type="button" className="btn btn--secondary" onClick={onKeep}>
            Keep booking
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirmCancel}>
            Cancel booking
          </button>
        </div>
      </div>
    </div>
  );
}
