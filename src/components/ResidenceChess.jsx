import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  ChevronUp,
  Info,
  LayoutGrid,
  List,
  Palette,
  Phone,
  RotateCcw,
  SlidersHorizontal,
  UserRound,
  X,
} from 'lucide-react';
import chessApartments, {
  AR_APARTMENT_COUNTS,
  COMMERCIAL_UNIT_COUNT,
  CHESS_ENTRANCES,
  CHESS_FLOORS,
} from '../data/chessApartments';
import { APARTMENT_STATUSES, featuredApartment } from '../data/apartments';
import { addShowroomBooking } from '../data/crmStore';
import { assetUrl } from '../utils/assets';
import './ResidenceChess.css';

const STATUS_ORDER = ['available', 'reserved', 'sold', 'unavailable'];
const moneyFormatter = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 1 });
const AR_TOTAL = Object.values(AR_APARTMENT_COUNTS).reduce((sum, count) => sum + count, 0);

function getBlockId(apartment) {
  return String(apartment.blockId ?? apartment.building);
}

function getPlan(apartment) {
  if (apartment.id === featuredApartment.id) return featuredApartment.plan;
  return assetUrl(`/drawings/block-${getBlockId(apartment)}-typical.png`);
}

function formatMoney(value) {
  return Number.isFinite(value) ? `${moneyFormatter.format(value)} so‘m` : 'Narx aniqlanmoqda';
}

function ApartmentDrawer({ apartment, onClose, onOpenShowroom, showToast }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const [form, setForm] = useState({ name: '', phone: '+998 ' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const nameErrorId = useId();
  const phoneErrorId = useId();
  const blockId = getBlockId(apartment);
  const isFeatured = apartment.id === featuredApartment.id;
  const isAvailable = apartment.status === 'available';
  const sourceLabel = isFeatured ? 'Foydalanuvchi bergan haqiqiy namuna' : 'AR · screenshot inventari';
  const planLabel = isFeatured ? 'Xonadon rejasi' : 'Tipik qavat rejasi · AR';

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setSubmitError('');
  };

  const submitBooking = (event) => {
    event.preventDefault();
    if (submitting || !isAvailable) return;
    const nextErrors = {};
    const phoneDigits = form.phone.replace(/\D/g, '');
    if (form.name.trim().length < 3) nextErrors.name = 'Ism va familiyani to‘liq kiriting.';
    if (!/^998\d{9}$/.test(phoneDigits)) nextErrors.phone = 'Raqamni +998 90 123 45 67 formatida kiriting.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const booking = addShowroomBooking({
        apartment,
        lead: { name: form.name.trim(), phone: form.phone.trim() },
      });
      onClose();
      showToast?.(`${apartment.id} uchun bron yaratildi. Bron ID: ${booking.id}.`);
    } catch (error) {
      setSubmitting(false);
      setSubmitError(error?.message || 'Bronni CRMga saqlab bo‘lmadi. Qayta urinib ko‘ring.');
    }
  };

  const openShowroom = () => {
    onClose();
    onOpenShowroom?.(blockId);
  };

  return (
    <div className="r3d-dialog-backdrop chess-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="chess-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef} data-apartment-id={apartment.id}>
        <button type="button" className="chess-drawer-close" onClick={onClose} ref={closeRef} aria-label="Xonadon oynasini yopish"><X size={19} /></button>
        <div className="chess-plan">
          <img src={getPlan(apartment)} alt={`${apartment.id} · ${planLabel}`} />
          <span>{planLabel}</span>
        </div>
        <div className="chess-drawer-content">
          <div className="chess-drawer-badges">
            <span className={`chess-status chess-status--${apartment.status}`}><i />{APARTMENT_STATUSES[apartment.status]?.label}</span>
            <span className={isFeatured ? 'chess-real-badge' : 'chess-sample-badge'}>
              {isFeatured && <BadgeCheck size={12} />}{sourceLabel}
            </span>
          </div>
          <div className="chess-drawer-title">
            <span>TOVOQSOY RESIDENCE</span>
            <h2 id={titleId}>{apartment.id}</h2>
            <p>{blockId}-blok · {apartment.section}-podyezd · {apartment.floor}-qavat · {apartment.number}-xonadon</p>
          </div>
          <dl className="chess-apartment-stats">
            <div><dt>Turi</dt><dd>{apartment.kind === 'commercial' ? 'Do‘kon' : `${apartment.rooms} xonali`}</dd></div>
            <div><dt>Maydon</dt><dd>{Number.isFinite(apartment.area) ? `${numberFormatter.format(apartment.area)} m²` : 'Aniqlanmoqda'}</dd></div>
            <div><dt>Qavat</dt><dd>{apartment.floor} / 5</dd></div>
            <div><dt>Blok / podyezd</dt><dd>{blockId} / {apartment.section}</dd></div>
          </dl>
          <div className="chess-apartment-price">
            <span>{apartment.isSample ? 'Namuna narx' : 'Taklif narxi'}</span>
            <strong>{formatMoney(apartment.price)}</strong>
            {isFeatured && <small>Joriy xonadonlar datasidagi aniq narx</small>}
          </div>

          {isAvailable ? (
            <form className="chess-lead-form" onSubmit={submitBooking} noValidate>
              <div className="chess-form-heading">
                <CalendarCheck size={18} />
                <div><h3>Bron so‘rovi</h3><p>Mijoz ma’lumotlari CRMdagi Bronlar bo‘limiga saqlanadi.</p></div>
              </div>
              <label className="chess-field">
                <span>Ism va familiya <b>*</b></span>
                <div><UserRound size={16} /><input required value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Masalan, Aziza Karimova" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? nameErrorId : undefined} /></div>
                {errors.name && <small id={nameErrorId} role="alert">{errors.name}</small>}
              </label>
              <label className="chess-field">
                <span>Telefon raqami <b>*</b></span>
                <div><Phone size={16} /><input required type="tel" inputMode="tel" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? phoneErrorId : undefined} /></div>
                {errors.phone && <small id={phoneErrorId} role="alert">{errors.phone}</small>}
              </label>
              {submitError && <p className="chess-submit-error" role="alert">{submitError}</p>}
              <button type="submit" className="chess-primary-button" disabled={submitting}>
                <CalendarCheck size={17} />{submitting ? 'Saqlanmoqda…' : 'Bron qilish'}
              </button>
            </form>
          ) : (
            <div className="chess-unavailable">
              <Info size={18} />
              <div><strong>Bron qilish mavjud emas</strong><p>Xonadon “{APARTMENT_STATUSES[apartment.status]?.label}” holatda.</p></div>
              <button type="button" className="chess-primary-button" disabled>Bron qilish</button>
            </div>
          )}

          <button type="button" className="chess-details-button" onClick={openShowroom} disabled={!onOpenShowroom}>
            Batafsil <ArrowUpRight size={16} />
          </button>
        </div>
      </aside>
    </div>
  );
}

export default function ResidenceChess({ selectedBlockId, onSelectBlock, onOpenShowroom, onOpenVisual, showToast }) {
  const [roomFilter, setRoomFilter] = useState('all');
  const [colorMode, setColorMode] = useState('status');
  const [expanded, setExpanded] = useState(false);
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);

  const filteredApartments = useMemo(() => chessApartments.filter((apartment) => (
    roomFilter === 'all' || apartment.rooms === Number(roomFilter)
  )), [roomFilter]);
  const statusCounts = useMemo(() => filteredApartments.reduce((counts, apartment) => ({
    ...counts,
    [apartment.status]: (counts[apartment.status] || 0) + 1,
  }), {}), [filteredApartments]);
  const selectedApartment = chessApartments.find((apartment) => apartment.id === selectedApartmentId) || null;

  const openApartment = (apartment) => {
    onSelectBlock?.(getBlockId(apartment));
    setSelectedApartmentId(apartment.id);
  };

  const resetFilters = () => {
    setRoomFilter('all');
    setColorMode('status');
    setExpanded(false);
  };

  return (
    <section className={`residence-chess chess-reference ${expanded ? 'chess-reference--plus' : ''}`} id="r3d-chess-panel" role="tabpanel" aria-labelledby="r3d-tab-chess">
      <header className="chess-heading chess-reference-heading">
        <div>
          <span>TOVOQSOY RESIDENCE</span>
          <h2>Showroom</h2>
          <p>Vizual xonadon tanlash va boshqaruv</p>
        </div>
        <div className="chess-source-totals" aria-label="Inventar ma’lumotlari">
          <span><b>{AR_TOTAL}</b> xonadon</span>
          <span><b>{COMMERCIAL_UNIT_COUNT}</b> do‘kon</span>
          <span><b>{AR_TOTAL + COMMERCIAL_UNIT_COUNT}</b> jami</span>
        </div>
      </header>

      <div className="chess-showroom-controls">
        <div className="chess-view-tabs" role="group" aria-label="Showroom ko‘rinishi">
          <button type="button" onClick={() => onOpenShowroom?.()} disabled={!onOpenShowroom}><List size={13} />Ro‘yxat</button>
          <button type="button" className={!expanded ? 'is-active' : ''} aria-pressed={!expanded} onClick={() => setExpanded(false)}><LayoutGrid size={13} />Shaxmatka</button>
          <button type="button" className={expanded ? 'is-active' : ''} aria-pressed={expanded} onClick={() => setExpanded(true)}>Shaxmatka+</button>
          <button type="button" onClick={() => onOpenVisual?.()} disabled={!onOpenVisual}>Visual ko‘rish</button>
        </div>
        <div className="chess-color-mode" role="group" aria-label="Ranglash usuli">
          <button type="button" className={colorMode === 'status' ? 'is-active' : ''} aria-pressed={colorMode === 'status'} onClick={() => setColorMode('status')}><Palette size={13} />Rangami</button>
          <button type="button" className={colorMode === 'rooms' ? 'is-active' : ''} aria-pressed={colorMode === 'rooms'} onClick={() => setColorMode('rooms')}>Xona soni</button>
        </div>
        <div className="chess-legend" aria-label="Xonadon holatlari">
          {STATUS_ORDER.map((status) => (
            <span className={`chess-status chess-status--${status}`} key={status}><i />{APARTMENT_STATUSES[status].label}<b>{statusCounts[status] || 0}</b></span>
          ))}
        </div>
        <button type="button" className="chess-reset" onClick={resetFilters} aria-label="Shaxmatka filtrlarini tiklash" title="Filtrlarni tiklash"><RotateCcw size={15} /></button>
      </div>

      <div className="chess-room-toolbar">
        <span><SlidersHorizontal size={14} />Filtr</span>
        <span>Xona:</span>
        <div className="chess-room-filter" role="group" aria-label="Xonalar soni bo‘yicha filtr">
          {['all', '1', '2', '3'].map((rooms) => (
            <button type="button" key={rooms} className={roomFilter === rooms ? 'is-active' : ''} aria-pressed={roomFilter === rooms} onClick={() => setRoomFilter(rooms)}>{rooms === 'all' ? 'Barchasi' : rooms}</button>
          ))}
        </div>
      </div>

      <div className="chess-data-note">
        <Info size={13} />
        <p>Foydalanuvchi bergan screenshotdagi <strong>1-bino inventari</strong>. Maydon va narxlar namuna; 5–6-bloklar sotuvda emas, ular 3D va renderda saqlangan.</p>
        <span>{filteredApartments.length} ta ko‘rsatilmoqda</span>
      </div>

      <div className="chess-board-scroll" tabIndex={0} aria-label="1-bino shaxmatkasi. Keng jadvalni gorizontal surish mumkin.">
        <div className="chess-reference-board">
          <header className="chess-building-title"><strong>1-bino</strong><ChevronUp size={12} /></header>
          <div className="chess-reference-content">
            <div className="chess-floor-axis" aria-hidden="true">
              <span className="chess-axis-spacer" />
              {CHESS_FLOORS.map((floor) => <span className="chess-floor-label" key={floor}><b>{floor}</b></span>)}
            </div>
            <div className="chess-entrances">
              {CHESS_ENTRANCES.map((entrance) => (
                <section className={`chess-entrance ${String(selectedBlockId) === entrance.blockId ? 'is-selected' : ''}`} key={entrance.id} aria-label={entrance.label} style={{ '--chess-slots': entrance.slotCount }}>
                  <button type="button" className="chess-entrance-title" onClick={() => onSelectBlock?.(entrance.blockId)} aria-pressed={String(selectedBlockId) === entrance.blockId}>{entrance.label}</button>
                  <div className="chess-entrance-floors">
                    {CHESS_FLOORS.map((floor) => {
                      const units = chessApartments.filter((apartment) => apartment.section === entrance.id && apartment.floor === floor);
                      return (
                        <div className="chess-reference-row" key={floor}>
                          {Array.from({ length: entrance.slotCount }, (_, slot) => {
                            const apartment = units[slot];
                            if (!apartment) return <span className="chess-cell-empty" key={`${entrance.id}-${floor}-empty-${slot}`} aria-hidden="true" />;
                            if (roomFilter !== 'all' && apartment.rooms !== Number(roomFilter)) {
                              return <span className="chess-cell-filtered" key={apartment.id} aria-hidden="true" />;
                            }
                            const statusLabel = APARTMENT_STATUSES[apartment.status]?.label;
                            const typeLabel = apartment.kind === 'commercial' ? 'do‘kon' : `${apartment.rooms} xona`;
                            const areaLabel = Number.isFinite(apartment.area) ? `${numberFormatter.format(apartment.area)} m²` : 'maydon aniqlanmoqda';
                            const roomClass = colorMode === 'rooms' ? ` chess-cell--room-${apartment.rooms || 'commercial'}` : '';
                            return (
                              <button
                                type="button"
                                className={`chess-cell chess-cell--${apartment.status}${roomClass}`}
                                key={apartment.id}
                                data-apartment-id={apartment.id}
                                data-status={apartment.status}
                                data-rooms={apartment.rooms ?? undefined}
                                data-commercial={apartment.kind === 'commercial' || undefined}
                                onClick={() => openApartment(apartment)}
                                aria-label={`${apartment.id}, ${typeLabel}, ${areaLabel}, ${statusLabel}`}
                                title={`${apartment.id} · ${typeLabel} · ${areaLabel} · ${statusLabel}`}
                              >
                                <strong>{apartment.number}</strong>
                                {expanded && <small>{apartment.kind === 'commercial' ? 'D' : `${apartment.rooms}x`}</small>}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selectedApartment && createPortal(
        <ApartmentDrawer
          key={selectedApartment.id}
          apartment={selectedApartment}
          onClose={() => setSelectedApartmentId(null)}
          onOpenShowroom={onOpenShowroom}
          showToast={showToast}
        />,
        document.body,
      )}
    </section>
  );
}
