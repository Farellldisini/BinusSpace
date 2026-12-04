import { CalendarX2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CancelBookingModal } from '../components/CancelBookingModal';
import { useApp } from '../context/useApp';
import type { Booking } from '../types';
import { formatShortDate, isBookingPast } from '../utils/time';

type BookingTab = 'upcoming' | 'past';

export function MyBookingsPage() {
  const { bookings, isLoading, getRoomById, cancelBooking, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming');
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);

  const { upcomingBookings, pastBookings } = useMemo(() => {
    const now = new Date();
    const upcoming: Booking[] = [];
    const past: Booking[] = [];

    bookings.forEach((booking) => {
      if (isBookingPast(booking, now)) {
        past.push(booking);
      } else {
        upcoming.push(booking);
      }
    });

    // Tab Upcoming diurutkan dari booking yang paling dekat
    upcoming.sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
    );

    // Tab Past diurutkan dari yang terbaru selesai
    past.sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
    );

    return { upcomingBookings: upcoming, pastBookings: past };
  }, [bookings]);

  const displayedBookings =
    activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  function getRoomName(roomId: number): string {
    return getRoomById(roomId)?.name ?? `Room ${roomId}`;
  }

  function handleConfirmCancel() {
    if (!bookingToCancel) return;
    const roomName = getRoomName(bookingToCancel.roomId);
    cancelBooking(bookingToCancel.id);
    showToast(
      'success',
      `Cancelled ${roomName} for ${formatShortDate(bookingToCancel.date)}, ${bookingToCancel.startTime}–${bookingToCancel.endTime}`
    );
    setBookingToCancel(null);
  }

  if (isLoading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">My Bookings</h1>
        </div>
        <div className="empty-box">
          <p className="empty-box__desc">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Bookings</h1>
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Booking history tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upcoming'}
          className={`tab-btn ${activeTab === 'upcoming' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming ({upcomingBookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'past'}
          className={`tab-btn ${activeTab === 'past' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('past')}
        >
          Past ({pastBookings.length})
        </button>
      </div>

      {displayedBookings.length === 0 ? (
        <div className="empty-box">
          <CalendarX2 size={32} aria-hidden="true" />
          <p className="empty-box__title">
            {activeTab === 'upcoming'
              ? 'No upcoming bookings.'
              : 'No past bookings.'}
          </p>
          <p className="empty-box__desc">
            {activeTab === 'upcoming'
              ? 'Find an available campus room and schedule your next session.'
              : 'Your completed bookings will appear here.'}
          </p>
          <Link to="/rooms" className="btn btn--secondary btn--sm">
            Browse rooms
          </Link>
        </div>
      ) : (
        <div className="bookings-list">
          {displayedBookings.map((booking) => {
            const roomName = getRoomName(booking.roomId);
            return (
              <div key={booking.id} className="booking-row">
                <div className="booking-row__date">
                  {formatShortDate(booking.date)}
                </div>
                <div className="booking-row__time">
                  {booking.startTime}–{booking.endTime}
                </div>
                <div className="booking-row__main">
                  <Link to={`/rooms/${booking.roomId}`} className="booking-row__room">
                    {roomName}
                  </Link>
                  <span className="booking-row__purpose"> · {booking.purpose}</span>
                </div>
                <div className="booking-row__attendees">
                  {booking.attendees}{' '}
                  {booking.attendees === 1 ? 'person' : 'people'}
                </div>
                <div>
                  {activeTab === 'upcoming' && (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => setBookingToCancel(booking)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bookingToCancel && (
        <CancelBookingModal
          booking={bookingToCancel}
          roomName={getRoomName(bookingToCancel.roomId)}
          onKeep={() => setBookingToCancel(null)}
          onConfirmCancel={handleConfirmCancel}
        />
      )}
    </div>
  );
}
