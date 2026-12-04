import {
  Building2,
  CalendarCheck,
  ChevronsLeft,
  ChevronsRight,
  DoorOpen,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useApp } from '../context/useApp';

export function Sidebar() {
  const { pathname } = useLocation();
  const { isSidebarMinimized, toggleSidebar, upcomingBookingsCount } = useApp();

  const isRoomsActive = pathname === '/rooms' || pathname.startsWith('/rooms/');
  const isMyBookingsActive = pathname === '/my-bookings';

  return (
    <aside
      className={`sidebar ${isSidebarMinimized ? 'sidebar--minimized' : ''}`}
      aria-label="Main navigation"
    >
      <div className="sidebar__header">
        {!isSidebarMinimized && (
          <Link to="/rooms" className="sidebar__brand">
            <span className="sidebar__logo" aria-hidden="true">
              <Building2 size={18} />
            </span>
            <span>BinusSpace</span>
          </Link>
        )}

        <button
          type="button"
          className="sidebar__toggle"
          onClick={toggleSidebar}
          aria-label={isSidebarMinimized ? 'Expand sidebar' : 'Minimize sidebar'}
          title={isSidebarMinimized ? 'Expand sidebar' : 'Minimize sidebar'}
        >
          {isSidebarMinimized ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </div>

      <nav className="sidebar__nav">
        <Link
          to="/rooms"
          className={`sidebar__link ${isRoomsActive ? 'sidebar__link--active' : ''}`}
          aria-current={isRoomsActive ? 'page' : undefined}
        >
          <DoorOpen size={19} aria-hidden="true" />
          {!isSidebarMinimized && <span className="sidebar__label">Rooms</span>}
          {isSidebarMinimized && <span className="sidebar__tooltip">Rooms</span>}
        </Link>

        <Link
          to="/my-bookings"
          className={`sidebar__link ${isMyBookingsActive ? 'sidebar__link--active' : ''}`}
          aria-current={isMyBookingsActive ? 'page' : undefined}
        >
          <CalendarCheck size={19} aria-hidden="true" />
          {!isSidebarMinimized && <span className="sidebar__label">My Bookings</span>}
          <span
            className={`sidebar__badge ${
              upcomingBookingsCount === 0 ? 'sidebar__badge--zero' : ''
            } ${isSidebarMinimized ? 'sidebar__badge--mini' : ''}`}
            aria-label={`${upcomingBookingsCount} upcoming bookings`}
          >
            {upcomingBookingsCount}
          </span>
          {isSidebarMinimized && (
            <span className="sidebar__tooltip">
              My Bookings ({upcomingBookingsCount})
            </span>
          )}
        </Link>
      </nav>
    </aside>
  );
}
