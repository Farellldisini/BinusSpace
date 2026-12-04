import {
  Building,
  DoorOpen,
  Monitor,
  Presentation,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApp } from '../context/useApp';
import type { Room, RoomType } from '../types';
import { formatFacility, formatRoomType } from '../utils/formatters';

type SortOption = 'name-asc' | 'name-desc' | 'capacity-desc' | 'capacity-asc';

const VALID_SORTS: readonly SortOption[] = [
  'name-asc',
  'name-desc',
  'capacity-desc',
  'capacity-asc',
];

function parseSortOption(value: string | null): SortOption {
  if (value && (VALID_SORTS as readonly string[]).includes(value)) {
    return value as SortOption;
  }
  return 'name-asc';
}

function RoomTypeIcon({ type }: { type: RoomType }) {
  switch (type) {
    case 'lab':
      return <Monitor size={48} />;
    case 'auditorium':
      return <Presentation size={48} />;
    case 'meeting':
      return <Users size={48} />;
    case 'classroom':
    default:
      return <DoorOpen size={48} />;
  }
}

function matchesBuildingFilter(roomBuilding: string, filterValue: string): boolean {
  if (!filterValue) return true;
  if (roomBuilding === filterValue) return true;
  // Mendukung link singkat seperti ?building=A maupun ?building=Building+A
  return roomBuilding.toLowerCase() === `building ${filterValue}`.toLowerCase();
}

export function RoomsPage() {
  const { rooms, isLoading, fetchError } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') ?? '';
  const urlBuilding = searchParams.get('building') ?? '';
  const urlMinCapacity = searchParams.get('minCapacity') ?? '';
  const urlFacilitiesRaw = searchParams.get('facilities') ?? '';
  const urlSort = parseSortOption(searchParams.get('sort'));

  const [searchInput, setSearchInput] = useState<string>(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState<string>(urlQuery);

  // Sinkronkan input search jika URL berubah (mis. Clear filters atau back/forward browser)
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchInput(urlQuery);
  }

  // Debounce 300ms untuk search bar sebelum memperbarui URL & hasil filter
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlQuery) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) {
            next.set('q', trimmed);
          } else {
            next.delete('q');
          }
          return next;
        },
        { replace: true }
      );
    }, 300);

    return () => window.clearTimeout(timerId);
  }, [searchInput, urlQuery, setSearchParams]);

  const selectedFacilities = useMemo(
    () =>
      urlFacilitiesRaw
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    [urlFacilitiesRaw]
  );

  const uniqueBuildings = useMemo(() => {
    const set = new Set(rooms.map((room) => room.building));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rooms]);

  const uniqueFacilities = useMemo(() => {
    const set = new Set<string>();
    rooms.forEach((room) => {
      room.facilities.forEach((facility) => set.add(facility.toLowerCase()));
    });
    return Array.from(set);
  }, [rooms]);

  const resolvedBuildingSelectValue = useMemo(() => {
    if (!urlBuilding) return '';
    const exactOrShort = uniqueBuildings.find((b) =>
      matchesBuildingFilter(b, urlBuilding)
    );
    return exactOrShort ?? urlBuilding;
  }, [urlBuilding, uniqueBuildings]);

  const filteredRooms = useMemo(() => {
    const queryLower = urlQuery.toLowerCase();
    const minCap = Number(urlMinCapacity);
    const hasMinCap = urlMinCapacity.trim() !== '' && !Number.isNaN(minCap) && minCap > 0;

    const matched = rooms.filter((room: Room) => {
      if (queryLower) {
        const matchesName = room.name.toLowerCase().includes(queryLower);
        const matchesBuilding = room.building.toLowerCase().includes(queryLower);
        if (!matchesName && !matchesBuilding) {
          return false;
        }
      }

      if (!matchesBuildingFilter(room.building, urlBuilding)) {
        return false;
      }

      if (hasMinCap && room.capacity < minCap) {
        return false;
      }

      if (selectedFacilities.length > 0) {
        const roomFacilitiesLower = room.facilities.map((f) => f.toLowerCase());
        const hasAll = selectedFacilities.every((req) =>
          roomFacilitiesLower.includes(req)
        );
        if (!hasAll) {
          return false;
        }
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      switch (urlSort) {
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'capacity-desc':
          return b.capacity - a.capacity || a.name.localeCompare(b.name);
        case 'capacity-asc':
          return a.capacity - b.capacity || a.name.localeCompare(b.name);
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [rooms, urlQuery, urlBuilding, urlMinCapacity, selectedFacilities, urlSort]);

  const hasActiveFilters = Boolean(
    urlQuery || urlBuilding || urlMinCapacity || selectedFacilities.length > 0
  );

  function updateParam(key: string, value: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleFacilityToggle(facility: string) {
    const lower = facility.toLowerCase();
    const nextList = selectedFacilities.includes(lower)
      ? selectedFacilities.filter((f) => f !== lower)
      : [...selectedFacilities, lower];
    updateParam('facilities', nextList.join(','));
  }

  function handleClearFilters() {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }

  if (isLoading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Rooms</h1>
        </div>
        <div className="empty-box">
          <p className="empty-box__desc">Loading rooms...</p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Rooms</h1>
        </div>
        <div className="empty-box">
          <p className="empty-box__title">Unable to load rooms</p>
          <p className="empty-box__desc">{fetchError}</p>
        </div>
      </div>
    );
  }

  const countLabel = hasActiveFilters
    ? `${filteredRooms.length} ${filteredRooms.length === 1 ? 'room' : 'rooms'} found`
    : `${filteredRooms.length} ${filteredRooms.length === 1 ? 'room' : 'rooms'}`;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rooms</h1>
      </div>

      <section className="filters-panel" aria-label="Search and filter rooms">
        <div className="filters-row">
          <div className="input-wrap">
            <Search size={16} className="input-icon" aria-hidden="true" />
            <input
              type="text"
              className="control-input control-input--with-icon"
              placeholder="Search room or building..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search room or building"
            />
          </div>

          <select
            className="control-select"
            value={resolvedBuildingSelectValue}
            onChange={(e) => updateParam('building', e.target.value)}
            aria-label="Filter by building"
          >
            <option value="">All buildings</option>
            {uniqueBuildings.map((building) => (
              <option key={building} value={building}>
                {building}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            className="control-input"
            placeholder="Min. capacity"
            value={urlMinCapacity}
            onChange={(e) => updateParam('minCapacity', e.target.value)}
            aria-label="Minimum capacity"
          />

          <select
            className="control-select"
            value={urlSort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort rooms"
          >
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="name-desc">Sort: Name (Z–A)</option>
            <option value="capacity-desc">Sort: Capacity (high–low)</option>
            <option value="capacity-asc">Sort: Capacity (low–high)</option>
          </select>
        </div>

        <div className="facilities-bar">
          <div className="facilities-chips">
            <span className="facilities-label">Facilities:</span>
            {uniqueFacilities.map((facility) => {
              const isActive = selectedFacilities.includes(facility);
              return (
                <button
                  key={facility}
                  type="button"
                  className={`chip-btn ${isActive ? 'chip-btn--active' : ''}`}
                  onClick={() => handleFacilityToggle(facility)}
                  aria-pressed={isActive}
                >
                  {formatFacility(facility)}
                </button>
              );
            })}
          </div>
          <span className="rooms-count">{countLabel}</span>
        </div>
      </section>

      {filteredRooms.length === 0 ? (
        <div className="empty-box">
          <Building size={32} aria-hidden="true" />
          <p className="empty-box__title">No rooms match your search.</p>
          <p className="empty-box__desc">
            Try adjusting your search keywords or selected filters.
          </p>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleClearFilters}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="rooms-grid">
          {filteredRooms.map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`} className="room-card">
              <div className={`room-card__thumb room-card__thumb--${room.type}`}>
                <span className="room-card__type-pill">
                  {formatRoomType(room.type)}
                </span>
                <span className="room-card__thumb-icon" aria-hidden="true">
                  <RoomTypeIcon type={room.type} />
                </span>
              </div>

              <div className="room-card__body">
                <h2 className="room-card__title">{room.name}</h2>
                <div className="room-card__meta">
                  {room.building} · Floor {room.floor} · {formatRoomType(room.type)}
                </div>
                <div className="room-card__capacity">
                  <Users size={14} aria-hidden="true" />
                  <span>{room.capacity} seats</span>
                </div>
                <div className="room-card__tags">
                  {room.facilities.map((facility) => (
                    <span key={facility} className="tag">
                      {formatFacility(facility)}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
