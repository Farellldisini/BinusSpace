import { ChevronLeft, ChevronRight, GripVertical, HelpCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Link, useParams } from 'react-router';
import { BookingModal } from '../components/BookingModal';
import { EditTimeModal } from '../components/EditTimeModal';
import { useApp } from '../context/useApp';
import type { Booking } from '../types';
import { validateBookingTime } from '../utils/bookingValidations';
import { formatFacility, formatRoomType } from '../utils/formatters';
import {
  addDaysToYMD,
  formatLongDate,
  formatShortDate,
  generateTimeSlots,
  getDayOfWeek,
  getDiffDaysFromToday,
  getTodayYMD,
  isBookingPast,
  isOverlapping,
  isValidYMD,
  minutesToTime,
  timeToMinutes,
} from '../utils/time';

const SLOT_HEIGHT = 34;

interface DragState {
  booking: Booking;
  durationSlots: number;
  grabOffsetSlots: number;
  previewStartSlot: number | null;
}

function formatMoveErrorReason(reason: string | undefined): string {
  if (!reason) return 'invalid time slot.';
  return reason.charAt(0).toLowerCase() + reason.slice(1);
}

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    rooms,
    schedules,
    bookings,
    isLoading,
    fetchError,
    updateBookingTime,
    showToast,
  } = useApp();

  const todayYMD = getTodayYMD();
  const maxDateYMD = addDaysToYMD(todayYMD, 14);

  const [selectedDate, setSelectedDate] = useState<string>(todayYMD);
  const [bookingModalState, setBookingModalState] = useState<{
    isOpen: boolean;
    initialStartTime: string;
  }>({ isOpen: false, initialStartTime: '' });
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);

  const parsedRoomId = id && /^\d+$/.test(id) ? Number(id) : NaN;
  const room = useMemo(
    () =>
      Number.isNaN(parsedRoomId)
        ? undefined
        : rooms.find((item) => item.id === parsedRoomId),
    [rooms, parsedRoomId]
  );

  const dayOfWeek = getDayOfWeek(selectedDate);
  const isSunday = dayOfWeek === 0;

  const slotTimes = useMemo(() => {
    if (!room) return [];
    return generateTimeSlots(room.openTime, room.closeTime, 30);
  }, [room]);

  const intervalSlots = useMemo(() => slotTimes.slice(0, -1), [slotTimes]);

  const daySchedules = useMemo(() => {
    if (!room || isSunday) return [];
    return schedules.filter(
      (schedule) => schedule.roomId === room.id && schedule.dayOfWeek === dayOfWeek
    );
  }, [room, isSunday, schedules, dayOfWeek]);

  const dayBookings = useMemo(() => {
    if (!room || isSunday) return [];
    return bookings.filter(
      (booking) => booking.roomId === room.id && booking.date === selectedDate
    );
  }, [room, isSunday, bookings, selectedDate]);

  if (isLoading) {
    return (
      <div className="empty-box">
        <p className="empty-box__desc">Loading room details...</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="empty-box">
        <p className="empty-box__title">Unable to load room details</p>
        <p className="empty-box__desc">{fetchError}</p>
        <Link to="/rooms" className="btn btn--secondary btn--sm">
          Back to rooms
        </Link>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="not-found-card">
        <div className="not-found-card__code" aria-hidden="true">
          <HelpCircle size={48} style={{ display: 'inline' }} />
        </div>
        <h1 className="not-found-card__title">Room not found</h1>
        <p className="not-found-card__desc">
          There is no room with ID {id ?? ''}.
        </p>
        <Link to="/rooms" className="btn btn--secondary">
          Back to rooms
        </Link>
      </div>
    );
  }

  const activeRoom = room;
  const openMinutes = timeToMinutes(activeRoom.openTime);
  const totalSlots = intervalSlots.length;
  const trackHeight = totalSlots * SLOT_HEIGHT;

  const canGoPrev = selectedDate > todayYMD;
  const canGoNext = selectedDate < maxDateYMD;

  function handlePrevDay() {
    if (canGoPrev) {
      setSelectedDate((prev) => addDaysToYMD(prev, -1));
    }
  }

  function handleNextDay() {
    if (canGoNext) {
      setSelectedDate((prev) => addDaysToYMD(prev, 1));
    }
  }

  function handleDateInputChange(value: string) {
    if (!isValidYMD(value)) return;
    const diff = getDiffDaysFromToday(value);
    if (diff < 0 || diff > 14) return;
    setSelectedDate(value);
  }

  function isSlotOccupied(slotStartMins: number): boolean {
    const slotEndMins = slotStartMins + 30;
    const usedByClass = daySchedules.some((s) =>
      isOverlapping(
        slotStartMins,
        slotEndMins,
        timeToMinutes(s.start),
        timeToMinutes(s.end)
      )
    );
    if (usedByClass) return true;

    return dayBookings.some((b) =>
      isOverlapping(
        slotStartMins,
        slotEndMins,
        timeToMinutes(b.startTime),
        timeToMinutes(b.endTime)
      )
    );
  }

  function handleBookingDragStart(e: DragEvent<HTMLDivElement>, booking: Booking) {
    const startMins = timeToMinutes(booking.startTime);
    const endMins = timeToMinutes(booking.endTime);
    const durationSlots = Math.max(1, Math.round((endMins - startMins) / 30));

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = Math.max(0, e.clientY - rect.top);
    const grabOffsetSlots = Math.min(
      durationSlots - 1,
      Math.floor(offsetY / SLOT_HEIGHT)
    );

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', booking.id);

    setDragState({
      booking,
      durationSlots,
      grabOffsetSlots,
      previewStartSlot: null,
    });
  }

  function computeTargetStartSlot(clientY: number, state: DragState): number {
    const trackEl = trackRef.current;
    if (!trackEl) return 0;
    const rect = trackEl.getBoundingClientRect();
    const relativeY = clientY - rect.top;
    const rawSlot = Math.floor(relativeY / SLOT_HEIGHT) - state.grabOffsetSlots;
    return Math.max(0, Math.min(totalSlots - state.durationSlots, rawSlot));
  }

  function handleTrackDragOver(e: DragEvent<HTMLDivElement>) {
    if (!dragState) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const nextSlot = computeTargetStartSlot(e.clientY, dragState);
    if (nextSlot !== dragState.previewStartSlot) {
      setDragState((prev) => (prev ? { ...prev, previewStartSlot: nextSlot } : null));
    }
  }

  function handleTrackDrop(e: DragEvent<HTMLDivElement>) {
    if (!dragState) return;
    e.preventDefault();

    const targetSlot = computeTargetStartSlot(e.clientY, dragState);
    const newStartMins = openMinutes + targetSlot * 30;
    const newEndMins = newStartMins + dragState.durationSlots * 30;
    const newStartTime = minutesToTime(newStartMins);
    const newEndTime = minutesToTime(newEndMins);

    const movedBooking = dragState.booking;
    setDragState(null);

    if (newStartTime === movedBooking.startTime) {
      return;
    }

    const result = validateBookingTime({
      room: activeRoom,
      date: movedBooking.date,
      startTime: newStartTime,
      endTime: newEndTime,
      schedules,
      userBookings: bookings,
      rooms,
      excludeBookingId: movedBooking.id,
    });

    if (result.isValid) {
      updateBookingTime(movedBooking.id, newStartTime, newEndTime);
      showToast(
        'success',
        `Booking moved to ${formatShortDate(movedBooking.date)}, ${newStartTime}–${newEndTime}`
      );
    } else {
      showToast(
        'error',
        `Can't move here: ${formatMoveErrorReason(result.firstError)}`
      );
    }
  }

  // Hitung preview validitas saat dragging
  let previewInfo: {
    startSlot: number;
    durationSlots: number;
    startTime: string;
    endTime: string;
    isValid: boolean;
  } | null = null;

  if (dragState && dragState.previewStartSlot !== null) {
    const pStartMins = openMinutes + dragState.previewStartSlot * 30;
    const pEndMins = pStartMins + dragState.durationSlots * 30;
    const pStartTime = minutesToTime(pStartMins);
    const pEndTime = minutesToTime(pEndMins);
    const check = validateBookingTime({
      room: activeRoom,
      date: dragState.booking.date,
      startTime: pStartTime,
      endTime: pEndTime,
      schedules,
      userBookings: bookings,
      rooms,
      excludeBookingId: dragState.booking.id,
    });
    previewInfo = {
      startSlot: dragState.previewStartSlot,
      durationSlots: dragState.durationSlots,
      startTime: pStartTime,
      endTime: pEndTime,
      isValid: check.isValid,
    };
  }

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/rooms">Rooms</Link>
        <span>/</span>
        <span>{activeRoom.name}</span>
      </nav>

      <div className="page-header">
        <h1 className="page-title">{activeRoom.name}</h1>
      </div>

      <div className="detail-layout">
        <section className="info-card" aria-label="Room information">
          <h2 className="info-card__title">Room info</h2>
          <div className="info-list">
            <div className="info-row">
              <span className="info-row__label">Building</span>
              <span className="info-row__value">
                {activeRoom.building}, Floor {activeRoom.floor}
              </span>
            </div>
            <div className="info-row">
              <span className="info-row__label">Type</span>
              <span className="info-row__value">{formatRoomType(activeRoom.type)}</span>
            </div>
            <div className="info-row">
              <span className="info-row__label">Capacity</span>
              <span className="info-row__value">{activeRoom.capacity} people</span>
            </div>
            <div className="info-row">
              <span className="info-row__label">Hours</span>
              <span className="info-row__value">
                {activeRoom.openTime}–{activeRoom.closeTime}, Mon–Sat
              </span>
            </div>
            <div className="info-row">
              <span className="info-row__label">Facilities</span>
              <span className="info-row__value">
                {activeRoom.facilities.map(formatFacility).join(', ')}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--primary btn--full"
            onClick={() =>
              setBookingModalState({ isOpen: true, initialStartTime: '' })
            }
          >
            Book this room
          </button>
        </section>

        <section className="timeline-card" aria-label="Room schedule timeline">
          <div className="timeline-toolbar">
            <div className="date-nav">
              <button
                type="button"
                className="icon-btn"
                onClick={handlePrevDay}
                disabled={!canGoPrev}
                aria-label="Previous day"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="date-nav__label">{formatLongDate(selectedDate)}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={handleNextDay}
                disabled={!canGoNext}
                aria-label="Next day"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <input
              type="date"
              className="date-picker-input"
              min={todayYMD}
              max={maxDateYMD}
              value={selectedDate}
              onChange={(e) => handleDateInputChange(e.target.value)}
              aria-label="Choose schedule date"
            />
          </div>

          {isSunday ? (
            <div className="timeline-closed">
              <h3>Closed</h3>
              <p>This room is closed on Sundays.</p>
            </div>
          ) : (
            <>
              <div className="timeline-body">
                <div className="timeline-hours" style={{ height: trackHeight }}>
                  {slotTimes.map((slot, index) => {
                    const mins = timeToMinutes(slot);
                    if (mins % 60 !== 0) return null;
                    return (
                      <span
                        key={slot}
                        className="timeline-hour-label"
                        style={{ top: index * SLOT_HEIGHT }}
                      >
                        {slot}
                      </span>
                    );
                  })}
                </div>

                <div
                  ref={trackRef}
                  className="timeline-track"
                  style={{ height: trackHeight }}
                  onDragOver={handleTrackDragOver}
                  onDrop={handleTrackDrop}
                >
                  {intervalSlots.map((slot) => {
                    const slotMins = timeToMinutes(slot);
                    const occupied = isSlotOccupied(slotMins);
                    const isHourBoundary = (slotMins + 30) % 60 === 0;
                    const now = new Date();
                    const isTodayPastSlot =
                      selectedDate === todayYMD &&
                      slotMins <= now.getHours() * 60 + now.getMinutes();

                    return (
                      <div
                        key={slot}
                        className={`timeline-slot ${
                          isHourBoundary ? 'timeline-slot--hour' : ''
                        } ${
                          !occupied
                            ? isTodayPastSlot
                              ? 'timeline-slot--past timeline-slot--free'
                              : 'timeline-slot--free'
                            : ''
                        }`}
                        style={{ height: SLOT_HEIGHT }}
                        role={!occupied ? 'button' : undefined}
                        tabIndex={!occupied ? 0 : undefined}
                        aria-label={!occupied ? `Book starting at ${slot}` : undefined}
                        onClick={() => {
                          if (!occupied) {
                            setBookingModalState({
                              isOpen: true,
                              initialStartTime: slot,
                            });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (!occupied && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setBookingModalState({
                              isOpen: true,
                              initialStartTime: slot,
                            });
                          }
                        }}
                      >
                        {!occupied && <span>+ Book {slot}</span>}
                      </div>
                    );
                  })}

                  {/* Jadwal Kelas (Read-only) */}
                  {daySchedules.map((schedule) => {
                    const startOffset =
                      (timeToMinutes(schedule.start) - openMinutes) / 30;
                    const durationSlots =
                      (timeToMinutes(schedule.end) - timeToMinutes(schedule.start)) / 30;
                    return (
                      <div
                        key={schedule.id}
                        className="timeline-block timeline-block--class"
                        style={{
                          top: startOffset * SLOT_HEIGHT + 2,
                          height: durationSlots * SLOT_HEIGHT - 4,
                        }}
                      >
                        <div className="timeline-block__info">
                          <span className="timeline-block__title">{schedule.title}</span>
                          <span className="timeline-block__time">
                            · {schedule.start}–{schedule.end}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Booking Milik User */}
                  {dayBookings.map((booking) => {
                    const startOffset =
                      (timeToMinutes(booking.startTime) - openMinutes) / 30;
                    const durationSlots =
                      (timeToMinutes(booking.endTime) -
                        timeToMinutes(booking.startTime)) /
                      30;
                    const isPast = isBookingPast(booking);
                    const isDraggingThis = dragState?.booking.id === booking.id;

                    return (
                      <div
                        key={booking.id}
                        draggable={!isPast}
                        onDragStart={(e) => {
                          if (!isPast) {
                            handleBookingDragStart(e, booking);
                          }
                        }}
                        onDragEnd={() => setDragState(null)}
                        className={`timeline-block ${
                          isPast
                            ? 'timeline-block--past-booking'
                            : 'timeline-block--booking timeline-block--draggable'
                        } ${isDraggingThis ? 'timeline-block--dragging' : ''}`}
                        style={{
                          top: startOffset * SLOT_HEIGHT + 2,
                          height: durationSlots * SLOT_HEIGHT - 4,
                        }}
                      >
                        <div className="timeline-block__info">
                          {!isPast && (
                            <GripVertical
                              size={14}
                              aria-hidden="true"
                              style={{ flexShrink: 0, opacity: 0.7 }}
                            />
                          )}
                          <span className="timeline-block__title">
                            Your booking · {booking.purpose}
                          </span>
                          <span className="timeline-block__time">
                            · {booking.startTime}–{booking.endTime}
                          </span>
                        </div>

                        {!isPast && (
                          <button
                            type="button"
                            className="edit-time-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingBooking(booking);
                            }}
                          >
                            Edit time
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* Preview Drop saat Dragging */}
                  {previewInfo && (
                    <div
                      className={`timeline-drop-preview ${
                        previewInfo.isValid ? '' : 'timeline-drop-preview--invalid'
                      }`}
                      style={{
                        top: previewInfo.startSlot * SLOT_HEIGHT + 2,
                        height: previewInfo.durationSlots * SLOT_HEIGHT - 4,
                      }}
                    >
                      Drop: {previewInfo.startTime}–{previewInfo.endTime}
                    </div>
                  )}
                </div>
              </div>

              <div className="timeline-legend">
                <span className="legend-item">
                  <span className="legend-swatch legend-swatch--class" />
                  Class (from data)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch legend-swatch--booking" />
                  Your booking (drag or Edit time to move)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch legend-swatch--free" />
                  Free: click to book
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      {bookingModalState.isOpen && (
        <BookingModal
          room={activeRoom}
          initialDate={selectedDate}
          initialStartTime={bookingModalState.initialStartTime}
          onClose={() =>
            setBookingModalState({ isOpen: false, initialStartTime: '' })
          }
        />
      )}

      {editingBooking && (
        <EditTimeModal
          booking={editingBooking}
          room={activeRoom}
          onClose={() => setEditingBooking(null)}
        />
      )}
    </div>
  );
}
