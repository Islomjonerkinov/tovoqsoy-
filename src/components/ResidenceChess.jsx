import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  Info,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import chessApartments, {
  AR_APARTMENT_COUNTS,
  BR_VISUAL_SAMPLE_COUNTS,
  CHESS_BLOCKS,
  CHESS_FLOORS,
  CHESS_GROUPS,
  CHESS_SECTIONS,
} from '../data/chessApartments';
import { APARTMENT_STATUSES, featuredApartment } from '../data/apartments';
import { addShowroomBooking } from '../data/crmStore';
import { assetUrl } from '../utils/assets';

const STATUS_ORDER = ['available', 'reserved', 'sold', 'unavailable'];
const moneyFormatter = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 1 });
const AR_TOTAL = Object.values(AR_APARTMENT_COUNTS).reduce((sum, count) => sum + count, 0);
const BR_TOTAL = Object.values(BR_VISUAL_SAMPLE_COUNTS).reduce((sum, count) => sum + count, 0);

function getBlockId(apartment) {
  return String(apartment.blockId ?? apartment.building);
}

function getPlan(apartment) {
  if (apartment.id === featuredApartment.id) return featuredApartment.plan;
  return Number(getBlockId(apartment)) <= 4
    ? assetUrl(`/drawings/block-${getBlockId(apartment)}-typical.png`)
    : assetUrl('/drawings/masterplan.png');
}

function formatMoney(value) {
  return `${moneyFormatter.format(value)} so‘m`;
}

function createLayout(blockId) {
  const blockApartments = chessApartments.filter((apartment) => getBlockId(apartment) === blockId);
  const sections = CHESS_SECTIONS.map((section) => {
    const sectionApartments = blockApartments.filter((apartment) => apartment.section === section);
    const slotCount = Math.max(...CHESS_FLOORS.map((floor) => (
      sectionApartments.filter((apartment) => apartment.floor === floor).length
    )));
    return { id: section, slotCount };
  });
  return {
    sections,
    totalSlots: sections.reduce((sum, section) => sum + section.slotCount, 0),
  };
}

const BLOCK_LAYOUTS = Object.fromEntries(CHESS_BLOCKS.map((block) => [block.id, createLayout(block.id)]));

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
  const sourceLabel = isFeatured
    ? 'Haqiqiy taklif'
    : Number(blockId) <= 4 ? 'AR · namuna inventar' : 'BR · vizual namuna';
  const planLabel = isFeatured
    ? 'Xonadon rejasi'
    : Number(blockId) <= 4 ? 'Tipik qavat rejasi · AR' : 'BR bosh reja · vizual namuna';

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
            <div><dt>Xonalar</dt><dd>{apartment.rooms} xonali</dd></div>
            <div><dt>Maydon</dt><dd>{numberFormatter.format(apartment.area)} m²</dd></div>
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

export default function ResidenceChess({ selectedBlockId, onSelectBlock, onOpenShowroom, showToast }) {
  const [blockFilter, setBlockFilter] = useState('all');
  const [roomFilter, setRoomFilter] = useState('all');
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);

  const visibleBlocks = useMemo(() => (
    blockFilter === 'all' ? CHESS_BLOCKS : CHESS_BLOCKS.filter((block) => block.id === blockFilter)
  ), [blockFilter]);
  const filteredApartments = useMemo(() => chessApartments.filter((apartment) => (
    (blockFilter === 'all' || getBlockId(apartment) === blockFilter)
    && (roomFilter === 'all' || apartment.rooms === Number(roomFilter))
  )), [blockFilter, roomFilter]);
  const statusCounts = useMemo(() => filteredApartments.reduce((counts, apartment) => ({
    ...counts,
    [apartment.status]: (counts[apartment.status] || 0) + 1,
  }), {}), [filteredApartments]);
  const selectedApartment = chessApartments.find((apartment) => apartment.id === selectedApartmentId) || null;

  const selectBlock = (blockId) => {
    setBlockFilter(blockId);
    onSelectBlock?.(blockId);
  };

  const openApartment = (apartment) => {
    onSelectBlock?.(getBlockId(apartment));
    setSelectedApartmentId(apartment.id);
  };

  return (
    <section className="residence-chess" id="r3d-chess-panel" role="tabpanel" aria-labelledby="r3d-tab-chess">
      <header className="chess-heading">
        <div>
          <span>TOVOQSOY RESIDENCE · SHAXMATKA</span>
          <h2>Xonadonni blok va qavat bo‘yicha tanlang</h2>
        </div>
        <div className="chess-source-totals" aria-label="Inventar ma’lumotlari">
          <span><b>{AR_TOTAL}</b> AR</span>
          <span><b>{BR_TOTAL}</b> BR vizual namuna</span>
          <span><b>{AR_TOTAL + BR_TOTAL}</b> jami</span>
        </div>
      </header>

      <div className="chess-toolbar">
        <div className="chess-block-filter" role="group" aria-label="Blok bo‘yicha filtr">
          <button type="button" className={blockFilter === 'all' ? 'is-active' : ''} aria-pressed={blockFilter === 'all'} onClick={() => setBlockFilter('all')}>Barchasi</button>
          {CHESS_BLOCKS.map((block) => (
            <button type="button" key={block.id} className={blockFilter === block.id ? 'is-active' : ''} aria-pressed={blockFilter === block.id} onClick={() => selectBlock(block.id)}>{block.id}</button>
          ))}
        </div>
        <div className="chess-room-filter" role="group" aria-label="Xonalar soni bo‘yicha filtr">
          {['all', '1', '2', '3'].map((rooms) => (
            <button type="button" key={rooms} className={roomFilter === rooms ? 'is-active' : ''} aria-pressed={roomFilter === rooms} onClick={() => setRoomFilter(rooms)}>{rooms === 'all' ? 'Barcha xonalar' : `${rooms} xona`}</button>
          ))}
        </div>
      </div>

      <div className="chess-group-labels" aria-label="Blok guruhlarining parallel joylashuvi">
        {CHESS_GROUPS.map((group) => (
          <span key={group.id}><strong>{group.label} · {group.range}</strong> {group.layout}</span>
        ))}
      </div>

      <div className="chess-data-note">
        <Info size={13} />
        <p><strong>1–4 AR:</strong> blok inventari sonlari hujjat asosida. <strong>5–6 BR:</strong> alohida vizual namuna. Barcha narxlar, {featuredApartment.id} bundan mustasno, namuna.</p>
        <span>{filteredApartments.length} ta ko‘rsatilmoqda</span>
      </div>

      <div className="chess-board-scroll" tabIndex={0} aria-label="Shaxmatka jadvali. Keng jadvalni gorizontal surish mumkin.">
        <div className="chess-board">
          <div className="chess-floor-axis" aria-hidden="true">
            <span className="chess-axis-spacer" />
            {CHESS_FLOORS.map((floor) => <span className="chess-floor-label" key={floor}><b>{floor}</b> qavat</span>)}
          </div>
          <div className="chess-blocks">
            {visibleBlocks.map((block) => {
              const layout = BLOCK_LAYOUTS[block.id];
              const gridStyle = { gridTemplateColumns: `repeat(${layout.totalSlots}, var(--chess-cell-size))` };
              return (
                <section className={`chess-block ${String(selectedBlockId) === block.id ? 'is-selected' : ''}`} key={block.id} data-group-id={block.groupId} aria-label={`${block.label}, ${block.groupLabel} ${block.groupRange} ${block.groupLayout}, ${block.apartmentCount} xonadon`}>
                  <button type="button" className="chess-block-heading" onClick={() => selectBlock(block.id)} aria-pressed={blockFilter === block.id}>
                    <span><Building2 size={14} />{block.label}</span>
                    <small>{block.apartmentCount} · {block.source}{block.isVisualSample ? ' namuna' : ''}</small>
                  </button>
                  <div className="chess-sections-head" style={gridStyle}>
                    {layout.sections.map((section) => <span key={section.id} style={{ gridColumn: `span ${section.slotCount}` }}>{section.id}-podyezd</span>)}
                  </div>
                  <div className="chess-block-floors">
                    {CHESS_FLOORS.map((floor) => (
                      <div className="chess-floor-row" style={gridStyle} key={floor}>
                        {layout.sections.flatMap((section) => {
                          const units = chessApartments.filter((apartment) => (
                            getBlockId(apartment) === block.id && apartment.floor === floor && apartment.section === section.id
                          ));
                          return Array.from({ length: section.slotCount }, (_, slot) => {
                            const apartment = units[slot];
                            if (!apartment) return <span className="chess-cell-empty" key={`${section.id}-empty-${slot}`} aria-hidden="true" />;
                            if (roomFilter !== 'all' && apartment.rooms !== Number(roomFilter)) {
                              return <span className="chess-cell-filtered" key={apartment.id} aria-hidden="true" />;
                            }
                            const statusLabel = APARTMENT_STATUSES[apartment.status]?.label;
                            return (
                              <button
                                type="button"
                                className={`chess-cell chess-cell--${apartment.status}`}
                                key={apartment.id}
                                data-apartment-id={apartment.id}
                                data-status={apartment.status}
                                data-rooms={apartment.rooms}
                                onClick={() => openApartment(apartment)}
                                aria-label={`${apartment.id}, ${apartment.rooms} xona, ${numberFormatter.format(apartment.area)} metr kvadrat, ${statusLabel}`}
                                title={`${apartment.id} · ${apartment.rooms} xona · ${numberFormatter.format(apartment.area)} m² · ${statusLabel}`}
                              >
                                <strong>{apartment.number}</strong>
                                <small>{apartment.rooms}x</small>
                              </button>
                            );
                          });
                        })}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="chess-legend" aria-label="Xonadon holatlari">
        {STATUS_ORDER.map((status) => (
          <span className={`chess-status chess-status--${status}`} key={status}><i />{APARTMENT_STATUSES[status].label}<b>{statusCounts[status] || 0}</b></span>
        ))}
      </footer>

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
