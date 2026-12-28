import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Box,
  Building2,
  CalendarCheck,
  ChevronRight,
  FileText,
  Info,
  Layers3,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Move,
  Phone,
  Presentation,
  RotateCcw,
  Ruler,
  UserRound,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import apartments from '../data/chessApartments';
import { APARTMENT_STATUSES, featuredApartment, SALES_MANAGER } from '../data/apartments';
import { addShowroomBooking } from '../data/crmStore';
import { assetUrl } from '../utils/assets';
import './showroom.css';

const SHOWROOM_MODE = 'interactive-raster-renders';
const SECTIONS = ['A1', 'A2', 'A3', 'A4'];
const PAGE_SIZE = 18;
const VIEW_MODES = [
  { id: 'render', label: 'Vizual / 3D', icon: Box },
  { id: 'chess', label: 'Shaxmatka', icon: LayoutGrid },
  { id: 'list', label: 'Ro‘yxat', icon: List },
];
const RENDER_VIEWS = [
  {
    id: 'aerial',
    label: '3D aerial maket',
    eyebrow: 'Aerial · 01',
    image: assetUrl('/images/residence-aerial.png'),
    description: 'Butun uchastkani ko‘ring va kerakli binoni tanlang.',
  },
  {
    id: 'front',
    label: 'Old fasad',
    eyebrow: 'Front · 02',
    image: assetUrl('/images/residence-front.png'),
    description: 'Fasad kompozitsiyasi va kirish qismlarini ko‘ring.',
  },
  {
    id: 'side',
    label: 'Yon tomondan',
    eyebrow: 'Side · 03',
    image: assetUrl('/images/residence-side.png'),
    description: 'Bino hajmi va yon fasad ritmini baholang.',
  },
];
const HOTSPOT_POSITIONS = {
  aerial: [{ left: 31.5, top: 57 }, { left: 45, top: 36 }, { left: 56, top: 35 }, { left: 69.5, top: 44 }],
  front: [{ left: 28, top: 48 }, { left: 42, top: 47 }, { left: 58, top: 47 }, { left: 73, top: 55 }],
  side: [{ left: 28, top: 51 }, { left: 42, top: 49 }, { left: 56, top: 49 }, { left: 70, top: 52 }],
};

function sectionLabel(sectionId) {
  return `${String(sectionId).replace(/\D/g, '')} bino`;
}

function formatRooms(apartment, long = false) {
  if (apartment.kind === 'commercial') return 'Do‘kon';
  return `${apartment.rooms} ${long ? 'xonali' : 'xona'}`;
}

function formatPaymentTerm(apartment, withMultiplier = false) {
  if (!Number.isFinite(apartment.termMonths)) return 'To‘lov shartlari menejer bilan';
  return withMultiplier ? `${apartment.termMonths} oy ×` : `${apartment.termMonths} oyga oylik to‘lov`;
}

function formatNumber(value) {
  return String(Math.round(Number(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatMoney(value) {
  return Number.isFinite(value) ? `${formatNumber(value)} so‘m` : 'Aniqlanmoqda';
}

function formatArea(value) {
  return Number.isFinite(value) ? Number(value).toFixed(1).replace('.', ',') : '—';
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

function downloadSalesOffer(apartment, lead) {
  const offerDate = new Intl.DateTimeFormat('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
  const dataNote = apartment.isSample
    ? 'NAMUNA: bu xonadon va moliyaviy ko‘rsatkichlar real inventar emas.'
    : 'Foydalanuvchi taqdim etgan haqiqiy xonadon taklifi.';
  const html = `<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TOVOQSOY — ${escapeHtml(apartment.id)} sotuv taklifi</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:48px 20px;color:#20382e;background:#f1f4ee;font-family:Arial,sans-serif}.offer{max-width:760px;margin:auto;background:#fff;border:1px solid #dce4da;border-radius:20px;overflow:hidden}.head{padding:30px 34px;color:#fff;background:#173d33}.brand{color:#d7e6b4;font-size:12px;font-weight:700;letter-spacing:2px}.head h1{margin:18px 0 6px;font-size:32px}.head p{margin:0;color:#b7c9bd;font-size:13px}.body{padding:30px 34px}.note{padding:12px 14px;color:#7a663f;background:#faf5e8;border-radius:8px;font-size:12px;line-height:1.5}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:24px 0}.item{padding:15px;background:#f4f7f1;border-radius:10px}.item span,.price span{display:block;color:#819087;font-size:11px}.item strong{display:block;margin-top:6px;font-size:16px}.price{padding:23px;color:#fff;background:#173d33;border-radius:12px}.price>strong{display:block;margin:7px 0 20px;font-size:27px}.terms{display:grid;grid-template-columns:1fr 1fr;gap:15px;padding-top:17px;border-top:1px solid #38594d}.terms strong{display:block;margin-top:5px;color:#d7e6b4;font-size:15px}.client{margin-top:24px;padding-top:20px;border-top:1px solid #e2e8df;font-size:13px;line-height:1.8}.manager{display:flex;justify-content:space-between;gap:20px;margin-top:24px;padding:18px;background:#eef3e9;border-radius:10px;font-size:13px}.manager a{color:#245345;font-weight:700;text-decoration:none}.foot{padding:16px 34px;color:#8b978f;background:#fafbf9;font-size:10px;text-align:center}@media(max-width:560px){body{padding:12px}.head,.body{padding:23px}.grid,.terms{grid-template-columns:1fr}.manager{flex-direction:column}}@media print{body{padding:0;background:#fff}.offer{border:0;border-radius:0}}
</style></head><body><main class="offer"><header class="head"><div class="brand">TOVOQSOY RESIDENCE</div><h1>${escapeHtml(apartment.id)}</h1><p>Sotuv taklifi · ${escapeHtml(offerDate)}</p></header><div class="body"><div class="note">${escapeHtml(dataNote)}</div><div class="grid"><div class="item"><span>Bino va qavat</span><strong>${escapeHtml(sectionLabel(apartment.section))} · ${escapeHtml(apartment.floor)}-qavat</strong></div><div class="item"><span>Xonadon</span><strong>${escapeHtml(formatRooms(apartment, true))} · ${escapeHtml(formatArea(apartment.area))} m²</strong></div></div><section class="price"><span>Umumiy narx</span><strong>${escapeHtml(formatMoney(apartment.price))}</strong><div class="terms"><div><span>Boshlang‘ich to‘lov</span><strong>${escapeHtml(formatMoney(apartment.initialPayment))}</strong></div><div><span>${escapeHtml(formatPaymentTerm(apartment))}</span><strong>${escapeHtml(formatMoney(apartment.monthlyPayment))}</strong></div></div></section><div class="client"><strong>Mijoz:</strong> ${escapeHtml(lead.name)}<br><strong>Telefon:</strong> ${escapeHtml(lead.phone)}${lead.email ? `<br><strong>Elektron pochta:</strong> ${escapeHtml(lead.email)}` : ''}</div><div class="manager"><span>Savdo menejeri<br><strong>${escapeHtml(SALES_MANAGER.name)}</strong></span><a href="tel:${escapeHtml(SALES_MANAGER.phoneHref)}">${escapeHtml(SALES_MANAGER.phone)}</a></div></div><footer class="foot">Narx va to‘lov shartlarini menejer bilan tasdiqlang. Ushbu hujjat brauzerda chop etish uchun ham moslangan.</footer></main></body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TOVOQSOY-${apartment.id}-sotuv-taklifi.html`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function apartmentLabel(apartment) {
  return `${apartment.id}, ${formatRooms(apartment, true)}, ${formatArea(apartment.area)} m², ${apartment.floor}-qavat, ${APARTMENT_STATUSES[apartment.status].label}${apartment.isSample ? ', namuna' : ', haqiqiy taklif'}`;
}

function StatusBadge({ status }) {
  return <span className={`showroom-status showroom-status--${status}`}><i />{APARTMENT_STATUSES[status].label}</span>;
}

function ApartmentPlan({ apartment }) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="showroom-plan">
      {hasError ? (
        <div className="showroom-plan-fallback"><Building2 size={32} /><strong>Reja renderi tayyorlanmoqda</strong></div>
      ) : (
        <img src={apartment.plan} alt={`${apartment.id} xonadon reja${apartment.isSample ? ' namunasi' : 'si'}`} onError={() => setHasError(true)} />
      )}
      <span className="showroom-plan-label">{apartment.isSample ? 'Namuna reja' : 'Xonadon rejasi'}</span>
      <span className="showroom-plan-area"><Ruler size={14} />{formatArea(apartment.area)} m²</span>
    </div>
  );
}

function ApartmentActionForm({ apartment, action, onBack, onComplete }) {
  const [form, setForm] = useState({ name: '', phone: '+998 ', email: '' });
  const [errors, setErrors] = useState({});
  const isBooking = action === 'booking';

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const phoneDigits = form.phone.replace(/\D/g, '');

    if (form.name.trim().length < 3) nextErrors.name = 'Ism va familiyani to‘liq kiriting.';
    if (!/^998\d{9}$/.test(phoneDigits)) nextErrors.phone = 'Raqamni +998 90 123 45 67 formatida kiriting.';
    if (!isBooking && form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Elektron pochta manzilini tekshiring.';
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    onComplete({ name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() });
  };

  return (
    <form className="showroom-action-form" onSubmit={submit} noValidate>
      <button className="showroom-back-button" type="button" onClick={onBack}><ArrowLeft size={16} />Xonadon ma’lumotlari</button>
      <div className="showroom-action-heading">
        <span className="showroom-action-icon">{isBooking ? <CalendarCheck size={21} /> : <FileText size={21} />}</span>
        <div>
          <h3>{isBooking ? 'Bron so‘rovini shakllantirish' : 'Sotuv taklifini tayyorlash'}</h3>
          <p>{apartment.id} · {formatRooms(apartment, true)} · {formatArea(apartment.area)} m²</p>
        </div>
      </div>

      <label className="showroom-field">
        <span>Ism va familiya <b>*</b></span>
        <div className="showroom-input-wrap"><UserRound size={17} /><input autoFocus value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Masalan, Aziza Karimova" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'showroom-name-error' : undefined} /></div>
        {errors.name && <small className="showroom-field-error" id="showroom-name-error" role="alert">{errors.name}</small>}
      </label>

      <label className="showroom-field">
        <span>Telefon raqami <b>*</b></span>
        <div className="showroom-input-wrap"><Phone size={17} /><input type="tel" inputMode="tel" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'showroom-phone-error' : undefined} /></div>
        {errors.phone && <small className="showroom-field-error" id="showroom-phone-error" role="alert">{errors.phone}</small>}
      </label>

      {!isBooking && (
        <label className="showroom-field">
          <span>Elektron pochta <em>ixtiyoriy</em></span>
          <div className="showroom-input-wrap"><FileText size={17} /><input type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="ism@misol.uz" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'showroom-email-error' : undefined} /></div>
          {errors.email && <small className="showroom-field-error" id="showroom-email-error" role="alert">{errors.email}</small>}
        </label>
      )}

      <div className="showroom-form-finance">
        <div><span>Boshlang‘ich to‘lov</span><strong>{formatMoney(apartment.initialPayment)}</strong></div>
        <div><span>{formatPaymentTerm(apartment)}</span><strong>{formatMoney(apartment.monthlyPayment)}</strong></div>
      </div>

      <p className="showroom-form-note"><Info size={15} />{isBooking ? 'So‘rov shakllantiriladi. Tasdiqlash uchun menejer bilan telefon orqali bog‘lanishingiz mumkin.' : 'Mijoz ma’lumotlari va to‘lov shartlari kiritilgan, chop etishga tayyor HTML fayl yuklab olinadi.'}</p>
      <button className="showroom-primary-button showroom-submit-button" type="submit">
        {isBooking ? 'Bron so‘rovini tayyorlash' : 'Taklifni yuklab olish'}<ArrowRight size={17} />
      </button>
    </form>
  );
}

export default function Showroom({ showToast, focus, onToggleFocus, onOpenPresentation }) {
  const [viewMode, setViewMode] = useState('render');
  const [renderView, setRenderView] = useState('aerial');
  const [section, setSection] = useState('all');
  const [floor, setFloor] = useState('all');
  const [rooms, setRooms] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imageErrors, setImageErrors] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [action, setAction] = useState(null);
  const [internalFocus, setInternalFocus] = useState(false);
  const dragRef = useRef(null);
  const drawerRef = useRef(null);
  const drawerCloseRef = useRef(null);

  const isFocused = typeof focus === 'boolean' ? focus : internalFocus;
  const selectedApartment = apartments.find((apartment) => apartment.id === selectedId) || null;
  const activeRender = RENDER_VIEWS.find((view) => view.id === renderView) || RENDER_VIEWS[0];

  const notify = useCallback((message) => {
    if (typeof showToast === 'function') showToast(message);
  }, [showToast]);

  const toggleFocus = useCallback(() => {
    if (typeof onToggleFocus === 'function') onToggleFocus();
    else setInternalFocus((current) => !current);
  }, [onToggleFocus]);

  const resetCamera = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragRef.current = null;
  }, []);

  const chooseRenderView = (viewId) => {
    setRenderView(viewId);
    resetCamera();
  };

  const changeZoom = useCallback((amount) => {
    const nextZoom = Math.min(2, Math.max(1, Number((zoom + amount).toFixed(2))));
    setZoom(nextZoom);
    if (nextZoom === 1) setPan({ x: 0, y: 0 });
  }, [zoom]);

  const resetFilters = useCallback(() => {
    setSection('all');
    setFloor('all');
    setRooms('all');
    setStatus('all');
  }, []);

  const openApartment = useCallback((apartment) => {
    setSelectedId(apartment.id);
    setAction(null);
  }, []);

  const openOffer = useCallback((apartment) => {
    setSelectedId(apartment.id);
    setAction('offer');
  }, []);

  const closeApartment = useCallback(() => {
    setSelectedId(null);
    setAction(null);
  }, []);

  const baseFilteredApartments = useMemo(() => apartments.filter((apartment) => (
    (section === 'all' || apartment.section === section)
    && (floor === 'all' || apartment.floor === Number(floor))
    && (rooms === 'all' || apartment.rooms === Number(rooms))
  )), [section, floor, rooms]);

  const filteredApartments = useMemo(() => baseFilteredApartments.filter((apartment) => (
    status === 'all' || apartment.status === status
  )), [baseFilteredApartments, status]);

  const statusCounts = useMemo(() => baseFilteredApartments.reduce((counts, apartment) => ({
    ...counts,
    [apartment.status]: (counts[apartment.status] || 0) + 1,
  }), {}), [baseFilteredApartments]);

  const sortedApartments = useMemo(() => [...filteredApartments].sort((first, second) => {
    if (sort === 'price-asc') return (first.price ?? Infinity) - (second.price ?? Infinity);
    if (sort === 'price-desc') return (second.price ?? -Infinity) - (first.price ?? -Infinity);
    if (sort === 'area-desc') return (second.area ?? -Infinity) - (first.area ?? -Infinity);
    return Number(first.isSample) - Number(second.isSample)
      || APARTMENT_STATUSES[first.status].order - APARTMENT_STATUSES[second.status].order
      || first.floor - second.floor
      || first.number - second.number;
  }), [filteredApartments, sort]);

  const chessFloors = useMemo(() => [...new Set(filteredApartments.map((apartment) => apartment.floor))].sort((a, b) => b - a), [filteredApartments]);
  const visibleSections = section === 'all' ? SECTIONS : [section];
  const hasFilters = section !== 'all' || floor !== 'all' || rooms !== 'all' || status !== 'all';

  useEffect(() => setVisibleCount(PAGE_SIZE), [viewMode, section, floor, rooms, status, sort]);

  useEffect(() => {
    if (!selectedApartment && !isFocused) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [selectedApartment, isFocused]);

  useEffect(() => {
    if (!selectedApartment) return undefined;
    const previouslyFocused = document.activeElement;
    const focusTimer = window.setTimeout(() => drawerCloseRef.current?.focus(), 0);
    const handleDialogKeys = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeApartment();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = [...drawerRef.current.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]')];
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
    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleDialogKeys);
      previouslyFocused?.focus?.();
    };
  }, [selectedApartment, closeApartment]);

  useEffect(() => {
    if (!isFocused || selectedApartment) return undefined;
    const handleFocusEscape = (event) => {
      if (event.key === 'Escape') toggleFocus();
    };
    document.addEventListener('keydown', handleFocusEscape);
    return () => document.removeEventListener('keydown', handleFocusEscape);
  }, [isFocused, selectedApartment, toggleFocus]);

  const handlePointerDown = (event) => {
    if (zoom === 1 || event.button !== 0 || event.target.closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, panX: pan.x, panY: pan.y };
    setIsDragging(true);
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current) return;
    const limitX = event.currentTarget.clientWidth * (zoom - 1) * 0.45;
    const limitY = event.currentTarget.clientHeight * (zoom - 1) * 0.45;
    const nextX = dragRef.current.panX + event.clientX - dragRef.current.startX;
    const nextY = dragRef.current.panY + event.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-limitX, Math.min(limitX, nextX)),
      y: Math.max(-limitY, Math.min(limitY, nextY)),
    });
  };

  const handlePointerEnd = (event) => {
    if (!dragRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleStageKeys = (event) => {
    if (event.target.closest('button')) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      changeZoom(0.2);
    } else if (event.key === '-') {
      event.preventDefault();
      changeZoom(-0.2);
    } else if (event.key === '0') {
      event.preventDefault();
      resetCamera();
    } else if (zoom > 1 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const movement = 24;
      setPan((current) => ({
        x: current.x + (event.key === 'ArrowLeft' ? movement : event.key === 'ArrowRight' ? -movement : 0),
        y: current.y + (event.key === 'ArrowUp' ? movement : event.key === 'ArrowDown' ? -movement : 0),
      }));
    }
  };

  const hotspotCount = (sectionId) => apartments.filter((apartment) => (
    apartment.section === sectionId
    && (floor === 'all' || apartment.floor === Number(floor))
    && (rooms === 'all' || apartment.rooms === Number(rooms))
    && (status === 'all' ? apartment.status === 'available' : apartment.status === status)
  )).length;

  const selectHotspot = (sectionId) => {
    setSection(sectionId);
    setViewMode('chess');
    resetCamera();
  };

  const completeAction = (lead) => {
    if (!selectedApartment) return;
    const completedAction = action;
    const apartment = selectedApartment;

    if (completedAction === 'booking') {
      try {
        const booking = addShowroomBooking({ apartment, lead });
        closeApartment();
        notify(`${apartment.id} uchun bron yaratildi. Bron ID: ${booking.id}. Menejer: ${SALES_MANAGER.name}, ${SALES_MANAGER.phone}`);
      } catch {
        notify(`${apartment.id} uchun bronni CRMga saqlab bo‘lmadi. Qayta urinib ko‘ring.`);
      }
      return;
    }

    closeApartment();
    downloadSalesOffer(apartment, lead);
    notify(`${apartment.id} sotuv taklifi HTML formatda yuklab olindi`);
    if (typeof onOpenPresentation === 'function') onOpenPresentation(apartment, { ...lead, manager: SALES_MANAGER });
  };

  const renderEmpty = () => (
    <div className="showroom-empty">
      <span><Building2 size={28} /></span>
      <h3>Mos xonadon topilmadi</h3>
      <p>Qavat, xonalar soni yoki holat filtrini o‘zgartirib ko‘ring.</p>
      <button className="showroom-secondary-button" onClick={resetFilters}><RotateCcw size={16} />Filtrlarni tozalash</button>
    </div>
  );

  return (
    <section className={`showroom ${isFocused ? 'showroom--focus' : ''}`} data-showroom-mode={SHOWROOM_MODE} aria-label="TOVOQSOY Residence interaktiv showroom">
      <header className="showroom-header">
        <div className="showroom-heading-copy">
          <span className="showroom-eyebrow"><i />TOVOQSOY RESIDENCE · INTERAKTIV SHOWROOM</span>
          <h1>Yashash makoningizni tanlang</h1>
          <p>Aerial maketda binoni tanlang, qavat va xonadonlarni bir oynada solishtiring.</p>
        </div>
        <div className="showroom-heading-actions">
          <button className="showroom-secondary-button" onClick={() => openOffer(featuredApartment)}><Presentation size={17} /><span>Taqdimot</span></button>
          <button className="showroom-secondary-button showroom-focus-button" onClick={toggleFocus} aria-pressed={isFocused}>
            {isFocused ? <Minimize2 size={17} /> : <Maximize2 size={17} />}<span>{isFocused ? 'Kichraytirish' : 'To‘liq ekran'}</span>
          </button>
        </div>
      </header>

      <div className="showroom-sample-notice"><Info size={16} /><p><strong>TS-1A4-16 — haqiqiy taklif.</strong> Qolgan xonadonlar, narxlar va holatlar interfeys namunasi; real inventar hisoblanmaydi.</p></div>

      <div className="showroom-toolbar">
        <div className="showroom-view-tabs" aria-label="Showroom ko‘rinishlari">
          {VIEW_MODES.map((mode) => {
            const Icon = mode.icon;
            return <button key={mode.id} className={viewMode === mode.id ? 'showroom-view-tab showroom-view-tab--active' : 'showroom-view-tab'} onClick={() => setViewMode(mode.id)} aria-pressed={viewMode === mode.id}><Icon size={17} /><span>{mode.label}</span></button>;
          })}
        </div>
        <div className="showroom-result-count"><strong>{formatNumber(filteredApartments.length)}</strong><span>ta xonadon<br />filtrda</span></div>
      </div>

      <div className="showroom-filter-panel">
        <div className="showroom-flow" aria-label="Xonadon tanlash bosqichlari">
          {['Bino', 'Qavat', 'Xonadon', 'Uy plani'].map((label, index) => {
            const step = index + 1;
            const currentStep = selectedApartment ? 4 : floor !== 'all' ? 3 : section !== 'all' ? 2 : 1;
            const stepClass = step === currentStep ? 'showroom-flow-step--active' : step < currentStep ? 'showroom-flow-step--complete' : '';
            return <React.Fragment key={label}>{index > 0 && <i className="showroom-flow-arrow" />}<span className={`showroom-flow-step ${stepClass}`} aria-current={step === currentStep ? 'step' : undefined}><span>{step < currentStep ? '✓' : step}</span>{label}</span></React.Fragment>;
          })}
        </div>
        <div className="showroom-filter-row">
          <label className="showroom-filter-select"><Building2 size={16} /><span>Bino</span><select value={section} onChange={(event) => setSection(event.target.value)} aria-label="Bino bo‘yicha filtr"><option value="all">Barchasi</option>{SECTIONS.map((item) => <option key={item} value={item}>{sectionLabel(item)}</option>)}</select></label>
          <label className="showroom-filter-select"><Layers3 size={16} /><span>Qavat</span><select value={floor} onChange={(event) => setFloor(event.target.value)} aria-label="Qavat bo‘yicha filtr"><option value="all">Barchasi</option>{Array.from({ length: 5 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}-qavat</option>)}</select></label>
          <div className="showroom-room-filter" aria-label="Xonalar soni bo‘yicha filtr">
            <span>Xonalar</span>
            <div>{['all', '1', '2', '3'].map((item) => <button key={item} className={rooms === item ? 'showroom-room-button showroom-room-button--active' : 'showroom-room-button'} onClick={() => setRooms(item)} aria-pressed={rooms === item}>{item === 'all' ? 'Barchasi' : `${item} xona`}</button>)}</div>
          </div>
          {hasFilters && <button className="showroom-reset-button" onClick={resetFilters}><RotateCcw size={15} />Tozalash</button>}
        </div>
        <div className="showroom-legend" aria-label="Xonadon holatlari">
          <span className="showroom-legend-title">Holatlar</span>
          {Object.entries(APARTMENT_STATUSES).map(([statusId, statusInfo]) => (
            <button key={statusId} className={`showroom-legend-item showroom-legend-item--${statusId} ${status === statusId ? 'showroom-legend-item--active' : ''}`} onClick={() => setStatus((current) => current === statusId ? 'all' : statusId)} aria-pressed={status === statusId} title={`${statusInfo.label} xonadonlarni filtrlash`}>
              <i /><span>{statusInfo.label}</span><small>{statusCounts[statusId] || 0}</small>
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'render' && (
        <div className="showroom-render-stage" id="showroom-render-panel">
          <div
            className={`showroom-render-viewport ${isDragging ? 'showroom-render-viewport--dragging' : ''} ${zoom > 1 ? 'showroom-render-viewport--zoomed' : ''}`}
            tabIndex={0}
            role="application"
            aria-label={`${activeRender.label} interaktiv raster renderi. Kattalashtirish tugmalari yoki klaviatura + va − tugmalaridan foydalaning.`}
            style={{ touchAction: zoom > 1 ? 'none' : 'pan-y' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={handleStageKeys}
            onDoubleClick={() => zoom === 1 ? changeZoom(0.4) : resetCamera()}
          >
            <div className="showroom-render-transform" style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}>
              <div className="showroom-render-artboard" style={{ aspectRatio: activeRender.id === 'aerial' ? '1250 / 467' : activeRender.id === 'front' ? '590 / 290' : '590 / 235' }}>
                {RENDER_VIEWS.map((view) => (
                  <img
                    key={view.id}
                    className={`showroom-render-image ${renderView === view.id ? 'showroom-render-image--active' : ''} ${imageErrors[view.id] ? 'showroom-render-image--error' : ''}`}
                    src={view.image}
                    alt={renderView === view.id ? `TOVOQSOY Residence — ${view.label.toLowerCase()} renderi` : ''}
                    aria-hidden={renderView !== view.id}
                    draggable="false"
                    onError={() => setImageErrors((current) => ({ ...current, [view.id]: true }))}
                    onLoad={() => setImageErrors((current) => ({ ...current, [view.id]: false }))}
                  />
                ))}
                {!imageErrors[renderView] && (
                  <div className="showroom-hotspots" aria-label="Bino hotspotlari">
                    {HOTSPOT_POSITIONS[renderView].map((position, index) => {
                      const sectionId = SECTIONS[index];
                      const count = hotspotCount(sectionId);
                      return (
                        <button
                          key={sectionId}
                          className={`showroom-hotspot ${section === sectionId ? 'showroom-hotspot--active' : ''}`}
                          style={{ left: `${position.left}%`, top: `${position.top}%`, '--sr-counter-zoom': 1 / zoom }}
                          onClick={() => selectHotspot(sectionId)}
                          aria-label={`${sectionLabel(sectionId)} xonadonlarini ko‘rish`}
                        >
                          <span className="showroom-hotspot-pulse" />
                          <span className="showroom-hotspot-label"><strong>{sectionLabel(sectionId).replace(' bino', '')}</strong><span>bino</span><small>{count} ta {status === 'all' ? 'bo‘sh' : APARTMENT_STATUSES[status].label.toLowerCase()}</small></span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="showroom-render-copy">
              <span>{activeRender.eyebrow}</span>
              <h2>{activeRender.label}</h2>
              <p>{activeRender.description}</p>
            </div>
            <span className="showroom-raster-badge"><Box size={13} />Interaktiv raster render</span>

            {imageErrors[renderView] && <div className="showroom-image-fallback"><Building2 size={38} /><strong>Render fayli tayyorlanmoqda</strong><span>{activeRender.label} ko‘rinishi shu yerda namoyish etiladi.</span></div>}

            <button className="showroom-featured-card" onClick={() => openApartment(featuredApartment)}>
              <span className="showroom-featured-badge"><BadgeCheck size={14} />HAQIQIY TAKLIF</span>
              <strong>{featuredApartment.id}</strong>
              <span className="showroom-featured-meta">{featuredApartment.rooms} xona · {formatArea(featuredApartment.area)} m² · {featuredApartment.floor}-qavat</span>
              <b>{formatMoney(featuredApartment.price)}</b>
              <span className="showroom-featured-link">Xonadonni ochish<ArrowRight size={15} /></span>
            </button>

            <div className="showroom-zoom-controls" aria-label="Render masshtabi">
              <button onClick={() => changeZoom(0.2)} disabled={zoom >= 2} aria-label="Kattalashtirish" title="Kattalashtirish"><ZoomIn size={18} /></button>
              <span>{Math.round(zoom * 100)}%</span>
              <button onClick={() => changeZoom(-0.2)} disabled={zoom <= 1} aria-label="Kichiklashtirish" title="Kichiklashtirish"><ZoomOut size={18} /></button>
              <i />
              <button onClick={resetCamera} disabled={zoom === 1 && pan.x === 0 && pan.y === 0} aria-label="Masshtabni tiklash" title="Masshtabni tiklash"><RotateCcw size={16} /></button>
            </div>

            <div className="showroom-camera-switcher" aria-label="Render rakurslari">
              {RENDER_VIEWS.map((view) => <button key={view.id} className={renderView === view.id ? 'showroom-camera-button showroom-camera-button--active' : 'showroom-camera-button'} onClick={() => chooseRenderView(view.id)} aria-pressed={renderView === view.id}><span>{view.eyebrow.split(' · ')[0]}</span>{view.label}</button>)}
            </div>
            <span className="showroom-pan-hint"><Move size={14} />{zoom > 1 ? 'Renderni sudrab ko‘ring' : 'Bino nuqtasini tanlang'}</span>
          </div>
        </div>
      )}

      {viewMode === 'chess' && (
        <section className="showroom-catalog-panel" id="showroom-chess-panel">
          <header className="showroom-catalog-header"><div><span className="showroom-catalog-eyebrow">QAVATLAR KESIMIDA</span><h2>Xonadonlar shaxmatkasi</h2><p>Kartochkani bosib, reja va to‘lov shartlarini ko‘ring.</p></div><span className="showroom-catalog-mode"><LayoutGrid size={16} />{visibleSections.length} bino</span></header>
          {filteredApartments.length ? (
            <div className="showroom-chess-scroll">
              <div className={`showroom-chess-grid ${visibleSections.length === 1 ? 'showroom-chess-grid--single' : ''}`}>
                <div className="showroom-chess-head"><span>Qavat</span><div style={{ '--sr-section-count': visibleSections.length }}>{visibleSections.map((sectionId) => <strong key={sectionId}>{sectionLabel(sectionId)}</strong>)}</div></div>
                {chessFloors.map((floorNumber) => (
                  <div className="showroom-chess-row" key={floorNumber}>
                    <div className="showroom-floor-label"><strong>{floorNumber}</strong><span>qavat</span></div>
                    <div className="showroom-chess-sections" style={{ '--sr-section-count': visibleSections.length }}>
                      {visibleSections.map((sectionId) => {
                        const floorApartments = filteredApartments.filter((apartment) => apartment.floor === floorNumber && apartment.section === sectionId).sort((a, b) => a.number - b.number);
                        return (
                          <div className="showroom-chess-section" key={sectionId}>
                            {floorApartments.length ? floorApartments.map((apartment) => (
                              <button key={apartment.id} className={`showroom-chess-cell showroom-chess-cell--${apartment.status} ${!apartment.isSample ? 'showroom-chess-cell--featured' : ''}`} onClick={() => openApartment(apartment)} aria-label={apartmentLabel(apartment)} title={apartment.id}>
                                {!apartment.isSample && <BadgeCheck className="showroom-chess-featured-icon" size={12} />}
                                <strong>{apartment.number}</strong><span>{formatRooms(apartment)}</span><small>{formatArea(apartment.area)} m²</small>
                              </button>
                            )) : <span className="showroom-chess-no-units">Variant yo‘q</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : renderEmpty()}
          <footer className="showroom-catalog-footnote"><Info size={14} />Ranglar namuna holatlarini bildiradi. Aniq inventarni menejer bilan tasdiqlang.</footer>
        </section>
      )}

      {viewMode === 'list' && (
        <section className="showroom-catalog-panel" id="showroom-list-panel">
          <header className="showroom-catalog-header showroom-list-header"><div><span className="showroom-catalog-eyebrow">BATAFSIL TAQQOSLASH</span><h2>Xonadonlar ro‘yxati</h2><p>Narx, maydon va to‘lov shartlarini solishtiring.</p></div><label className="showroom-sort-select"><span>Saralash</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Tavsiya etilgan</option><option value="price-asc">Narx: o‘sish</option><option value="price-desc">Narx: kamayish</option><option value="area-desc">Maydon: kattadan</option></select></label></header>
          {filteredApartments.length ? (
            <>
              <div className="showroom-apartment-grid">
                {sortedApartments.slice(0, visibleCount).map((apartment) => (
                  <button className={`showroom-apartment-card ${!apartment.isSample ? 'showroom-apartment-card--featured' : ''}`} key={apartment.id} onClick={() => openApartment(apartment)} aria-label={apartmentLabel(apartment)}>
                    <span className="showroom-card-top"><StatusBadge status={apartment.status} /><span className={apartment.isSample ? 'showroom-sample-badge' : 'showroom-real-badge'}>{apartment.isSample ? 'Namuna' : <><BadgeCheck size={12} />Haqiqiy</>}</span></span>
                    <span className="showroom-card-title"><span><small>TOVOQSOY RESIDENCE</small><strong>{apartment.id}</strong></span><span className="showroom-card-arrow"><ChevronRight size={18} /></span></span>
                    <span className="showroom-card-specs"><span><BedDouble size={15} />{formatRooms(apartment)}</span><span><Ruler size={15} />{formatArea(apartment.area)} m²</span><span><Layers3 size={15} />{apartment.floor}-qavat</span></span>
                    <span className="showroom-card-price"><small>Umumiy narx</small><strong>{formatMoney(apartment.price)}</strong></span>
                    <span className="showroom-card-payment"><span>Boshlang‘ich <strong>{formatMoney(apartment.initialPayment)}</strong></span><span>{formatPaymentTerm(apartment, true)} <strong>{formatMoney(apartment.monthlyPayment)}</strong></span></span>
                  </button>
                ))}
              </div>
              {visibleCount < sortedApartments.length && <button className="showroom-load-more" onClick={() => setVisibleCount((current) => current + PAGE_SIZE)}>Yana {Math.min(PAGE_SIZE, sortedApartments.length - visibleCount)} ta xonadon<ArrowRight size={16} /></button>}
            </>
          ) : renderEmpty()}
        </section>
      )}

      <footer className="showroom-footer">
        <span><Box size={14} />Lokal renderlar asosidagi interaktiv showroom · 360° model emas</span>
        <a href={`tel:${SALES_MANAGER.phoneHref}`}><Phone size={14} /><span>{SALES_MANAGER.name}</span><strong>{SALES_MANAGER.phone}</strong></a>
      </footer>

      {selectedApartment && createPortal(
        <div className="showroom-drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && closeApartment()}>
          <aside className="showroom-drawer" role="dialog" aria-modal="true" aria-labelledby="showroom-drawer-title" ref={drawerRef}>
            <button className="showroom-drawer-close" onClick={closeApartment} ref={drawerCloseRef} aria-label="Xonadon oynasini yopish"><X size={20} /></button>
            <ApartmentPlan key={selectedApartment.id} apartment={selectedApartment} />
            <div className="showroom-drawer-content">
              <div className="showroom-drawer-badges"><StatusBadge status={selectedApartment.status} /><span className={selectedApartment.isSample ? 'showroom-sample-badge' : 'showroom-real-badge'}>{selectedApartment.isSample ? 'Namuna inventar' : <><BadgeCheck size={12} />Haqiqiy taklif</>}</span></div>
              <div className="showroom-drawer-title"><span>TOVOQSOY RESIDENCE</span><h2 id="showroom-drawer-title">{selectedApartment.id}</h2><p>{sectionLabel(selectedApartment.section)} · {selectedApartment.floor}-qavat · {selectedApartment.number}-xonadon</p></div>
              <p className={`showroom-drawer-data-note ${!selectedApartment.isSample ? 'showroom-drawer-data-note--real' : ''}`}><Info size={14} />{selectedApartment.isSample ? 'Xonadon va moliyaviy ko‘rsatkichlar interfeys namunasi.' : 'Foydalanuvchi taqdim etgan haqiqiy xonadon ma’lumotlari.'}</p>

              <div className="showroom-detail-grid">
                <div><BedDouble size={17} /><span>{selectedApartment.kind === 'commercial' ? 'Turi' : 'Xonalar'}</span><strong>{formatRooms(selectedApartment, true)}</strong></div>
                <div><Ruler size={17} /><span>Maydon</span><strong>{formatArea(selectedApartment.area)} m²</strong></div>
                <div><Layers3 size={17} /><span>Qavat</span><strong>{selectedApartment.floor} / 5</strong></div>
                <div><Building2 size={17} /><span>Bino</span><strong>{sectionLabel(selectedApartment.section)}</strong></div>
              </div>

              <div className="showroom-finance-card">
                <span>Umumiy narx</span><strong>{formatMoney(selectedApartment.price)}</strong>
                <div><span><small>Boshlang‘ich to‘lov</small><b>{formatMoney(selectedApartment.initialPayment)}</b></span><span><small>{formatPaymentTerm(selectedApartment)}</small><b>{formatMoney(selectedApartment.monthlyPayment)}</b></span></div>
              </div>

              {!action ? (
                <>
                  {selectedApartment.status === 'available' ? (
                    <div className="showroom-drawer-actions">
                      <button className="showroom-primary-button" onClick={() => setAction('booking')}><CalendarCheck size={17} />Bron qilish</button>
                      <button className="showroom-secondary-button" onClick={() => setAction('offer')}><FileText size={17} />Sotuv taklifi</button>
                    </div>
                  ) : (
                    <div className="showroom-unavailable-note"><Info size={17} /><p><strong>Bron qilish mavjud emas</strong><span>Bu variant “{APARTMENT_STATUSES[selectedApartment.status].label}” holatda. Boshqa bo‘sh xonadonlarni tanlang.</span></p></div>
                  )}
                </>
              ) : (
                <ApartmentActionForm key={`${selectedApartment.id}-${action}`} apartment={selectedApartment} action={action} onBack={() => setAction(null)} onComplete={completeAction} />
              )}

              <div className="showroom-manager-card">
                <span className="showroom-manager-avatar">FR</span>
                <div><small>Savdo menejeri</small><strong>{SALES_MANAGER.name}</strong><a href={`tel:${SALES_MANAGER.phoneHref}`}>{SALES_MANAGER.phone}</a></div>
                <a className="showroom-manager-call" href={`tel:${SALES_MANAGER.phoneHref}`} aria-label={`${SALES_MANAGER.name}ga qo‘ng‘iroq qilish`}><Phone size={18} /></a>
              </div>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </section>
  );
}
