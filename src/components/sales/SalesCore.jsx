import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileCheck2,
  GripVertical,
  HandCoins,
  Home,
  Info,
  ListChecks,
  MessageSquareText,
  Phone,
  Plus,
  Search,
  Target,
  TrendingUp,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import {
  leads as initialLeads,
  salesMetrics,
  tasks as initialTasks,
  upcomingPayments as initialPayments,
  leadStages,
  salesManagers,
  referenceApartment,
} from '../../data/salesData';
import './salesCore.css';

const STORAGE_KEYS = {
  leads: 'tovoqsoy.sales.leads.v1',
  tasks: 'tovoqsoy.sales.tasks.v1',
  payments: 'tovoqsoy.sales.payments.v1',
  period: 'tovoqsoy.sales.dashboard-period.v1',
};

const monthNames = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

function todayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatNumber(value) {
  return String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatMoney(value) {
  return `${formatNumber(value)} so‘m`;
}

function formatCompactMoney(value) {
  const number = Number(value) || 0;
  if (number >= 1000000000) return `${(number / 1000000000).toFixed(number % 1000000000 === 0 ? 0 : 2).replace('.', ',')} mlrd so‘m`;
  if (number >= 1000000) return `${(number / 1000000).toFixed(number % 1000000 === 0 ? 0 : 1).replace('.', ',')} mln so‘m`;
  return formatMoney(number);
}

function formatDate(value, withYear = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Sana belgilanmagan';
  const [year, month, day] = value.split('-').map(Number);
  return `${day} ${monthNames[month - 1]}${withYear ? ` ${year}` : ''}`;
}

function dayDifference(value) {
  if (!value) return null;
  const target = new Date(`${value}T12:00:00`);
  const today = new Date(`${todayISO()}T12:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target - today) / 86400000);
}

function isOverduePhoneFollowUp(lead) {
  return lead.nextContactType === 'phone' && dayDifference(lead.nextContact) < 0;
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '—';
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasStringFields(value, fields) {
  return isRecord(value) && fields.every((field) => typeof value[field] === 'string');
}

function hasOptionalStringFields(value, fields) {
  return fields.every((field) => value[field] === undefined || typeof value[field] === 'string');
}

function hasBooleanFlags(value, fields) {
  return fields.every((field) => value[field] === undefined || typeof value[field] === 'boolean');
}

function isISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime())
    && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function isValidLead(lead) {
  return hasStringFields(lead, ['id', 'name', 'phone', 'stage', 'owner', 'source', 'interest', 'nextContact', 'createdAt', 'lastActivity', 'priority'])
    && leadStages.includes(lead.stage)
    && Number.isFinite(lead.budget)
    && isISODate(lead.nextContact) && isISODate(lead.createdAt) && isISODate(lead.lastActivity)
    && hasOptionalStringFields(lead, ['ownerPhone', 'apartmentId'])
    && (lead.nextContactType === undefined || lead.nextContactType === 'phone')
    && hasBooleanFlags(lead, ['isSample', 'hasReferenceApartment'])
    && ['rooms', 'area', 'floor', 'totalPrice', 'initialPayment', 'installmentMonths', 'monthlyPayment']
      .every((field) => lead[field] === undefined || Number.isFinite(lead[field]))
    && (lead.notes === undefined || (Array.isArray(lead.notes) && lead.notes.every((note) => (
      hasStringFields(note, ['id', 'text', 'date', 'author']) && isISODate(note.date)
    ))));
}

function isValidTask(task) {
  return hasStringFields(task, ['id', 'title', 'dueDate', 'dueTime', 'owner', 'priority'])
    && isISODate(task.dueDate)
    && typeof task.completed === 'boolean'
    && hasOptionalStringFields(task, ['leadId'])
    && hasBooleanFlags(task, ['isSample']);
}

function isValidPayment(payment) {
  return hasStringFields(payment, ['id', 'customer', 'dueDate', 'owner', 'status'])
    && isISODate(payment.dueDate)
    && Number.isFinite(payment.amount)
    && hasOptionalStringFields(payment, ['clientId', 'apartmentId'])
    && (payment.paidAt === undefined || isISODate(payment.paidAt))
    && hasBooleanFlags(payment, ['isSample', 'hasReferenceApartment']);
}

function isValidStoredValue(key, value) {
  if (key === STORAGE_KEYS.period) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(salesMetrics.periods, value);
  }
  if (key === STORAGE_KEYS.leads) return Array.isArray(value) && value.every(isValidLead);
  if (key === STORAGE_KEYS.tasks) return Array.isArray(value) && value.every(isValidTask);
  if (key === STORAGE_KEYS.payments) return Array.isArray(value) && value.every(isValidPayment);
  return false;
}

function migrateStoredValue(key, value) {
  if (key !== STORAGE_KEYS.leads) return value;
  return value.map((lead) => (
    lead.id === 'LD-1008'
      && lead.name === 'Javohir Toshev'
      && lead.isSample === true
      && lead.stage === 'Muzokara'
      && lead.lastActivity === '2026-12-24'
      ? { ...lead, stage: 'Bron' }
      : lead
  ));
}

function parseStoredValue(raw, key) {
  try {
    const parsed = JSON.parse(raw);
    return isValidStoredValue(key, parsed) ? migrateStoredValue(key, parsed) : undefined;
  } catch {
    return undefined;
  }
}

function readStored(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return parseStoredValue(raw, key) ?? fallback;
  } catch {
    return fallback;
  }
}

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => readStored(key, fallback));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The CRM remains usable when storage is unavailable or full.
    }
  }, [key, value]);

  useEffect(() => {
    const syncStorage = (event) => {
      if (event.key !== key) return;
      if (event.newValue === null) {
        setValue(fallback);
        return;
      }
      const nextValue = parseStoredValue(event.newValue, key);
      if (nextValue !== undefined) setValue(nextValue);
    };
    window.addEventListener('storage', syncStorage);
    return () => window.removeEventListener('storage', syncStorage);
  }, [key, fallback]);

  return [value, setValue];
}

function useNotifications(showToast) {
  const [message, setMessage] = useState('');
  const timerRef = useRef(null);

  const notify = useCallback((text) => {
    if (typeof showToast === 'function') {
      showToast(text);
      return;
    }
    setMessage(text);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessage(''), 3500);
  }, [showToast]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const fallbackToast = typeof showToast !== 'function' && message ? (
    <div className="sc-local-toast" role="status">
      <CheckCircle2 size={18} />
      <span>{message}</span>
      <button type="button" onClick={() => setMessage('')} aria-label="Xabarni yopish"><X size={16} /></button>
    </div>
  ) : null;

  return [notify, fallbackToast];
}

function downloadCsv(filename, rows) {
  const escapeCell = (cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`;
  const content = rows.map((row) => row.map(escapeCell).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function SalesModal({ title, eyebrow, onClose, children, wide = false, drawer = false }) {
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector('[data-autofocus]')
        || panelRef.current?.querySelector('input, select, textarea, button, a[href]');
      target?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')];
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
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className={`sc-modal-backdrop ${drawer ? 'sc-drawer-backdrop' : ''}`} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`sc-modal ${wide ? 'sc-modal-wide' : ''} ${drawer ? 'sc-modal-drawer' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panelRef}>
        <header className="sc-modal-header">
          <div>
            {eyebrow && <span className="sc-eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="sc-icon-button" onClick={onClose} aria-label="Oynani yopish"><X size={20} /></button>
        </header>
        <div className="sc-modal-body">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

function Avatar({ name, small = false }) {
  return <span className={`sc-avatar ${small ? 'sc-avatar-small' : ''}`} aria-hidden="true">{initials(name)}</span>;
}

function SampleNotice({ dashboard = false }) {
  return (
    <div className="sc-sample-notice" role="note">
      <Info size={17} />
      <p>
        <strong>Namuna rejimi.</strong>{' '}
        {dashboard
          ? 'Savdo ko‘rsatkichlari demonstratsiya uchun. TS-1A4-16 narxi, to‘lov shartlari va menejer ma’lumotlari foydalanuvchi bergan haqiqiy namuna.'
          : 'Boshlang‘ich mijozlar demonstratsiya uchun. TS-1A4-16 obyekti va Firuza Risqoliyevaning ma’lumotlari haqiqiy namuna; obyektning mavjudligi bu yerda tasdiqlanmaydi.'}
      </p>
    </div>
  );
}

function PanelHeader({ title, subtitle, action }) {
  return (
    <header className="sc-panel-header">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </header>
  );
}

function EmptyState({ icon: Icon = Search, title, text }) {
  return (
    <div className="sc-empty-state">
      <span><Icon size={21} /></span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

function ContactDate({ date, compact = false }) {
  const difference = dayDifference(date);
  const className = difference !== null && difference < 0 ? 'sc-date-overdue' : difference === 0 ? 'sc-date-today' : '';
  const label = compact ? formatDate(date) : difference !== null && difference < 0 ? `${formatDate(date)} · muddati o‘tgan` : difference === 0 ? `Bugun · ${formatDate(date)}` : formatDate(date);
  return <span className={`sc-contact-date ${className}`}><CalendarDays size={14} /><time dateTime={date || undefined}>{label}</time></span>;
}

function StageDays({ date, overdue = false }) {
  const difference = dayDifference(date);
  const days = difference === null ? 0 : Math.max(0, -difference);
  return <span className={`sc-days-pill ${overdue ? 'sc-days-overdue' : ''}`} title={`Bosqichda ${days} kun${overdue ? ' · aloqa muddati o‘tgan' : ''}`}><Clock3 size={10} />{days} kun</span>;
}

function formatPercent(value) {
  return `${(Number(value) || 0).toFixed(1).replace('.', ',')}%`;
}

function GoalOverview({ current, period, leads }) {
  const goalRevenue = Math.ceil(current.revenue / 1000000000) * 1000000000 || 1000000000;
  const goalSales = current.revenue ? Math.ceil(current.monthlySales * goalRevenue / current.revenue) : current.monthlySales;
  const completionRate = current.revenue / goalRevenue * 100;
  const remainingRevenue = Math.max(goalRevenue - current.revenue, 0);
  const managerLeads = leads.filter((lead) => lead.owner === referenceApartment.manager);
  const managerShare = leads.length ? managerLeads.length / leads.length : 0;
  const managerRevenue = current.revenue * managerShare;
  const managerGoal = goalRevenue * managerShare;
  const managerSales = Math.round(current.monthlySales * managerShare);
  const managerRate = managerGoal ? managerRevenue / managerGoal * 100 : 0;

  return (
    <section className="sc-goal-grid" aria-label={`${current.label} reja va natijalar`}>
      <article className="sc-panel sc-goal-card sc-goal-team">
        <header className="sc-goal-card-header">
          <div className="sc-goal-heading"><span className="sc-goal-icon"><Target size={18} /></span><div><span className="sc-eyebrow">Reja-Maqsad</span><h2>{period === 'quarter' ? 'Jamoa davr rejasi' : 'Jamoa oylik rejasi'}</h2></div></div>
          <span className="sc-goal-period">{current.label}</span>
        </header>
        <div className="sc-goal-team-body">
          <div className="sc-goal-team-copy">
            <span>Jamoa tushumi</span>
            <strong>{formatCompactMoney(current.revenue)}</strong>
            <p>Maqsad: <b>{formatCompactMoney(goalRevenue)}</b></p>
            <div className="sc-goal-progress" role="progressbar" aria-label="Jamoa tushum rejasi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(completionRate)}><span style={{ width: `${Math.min(completionRate, 100)}%` }} /></div>
            <div className="sc-goal-progress-meta"><span>{current.monthlySales} / {goalSales} ta sotuv</span><span>{remainingRevenue > 0 ? `${formatCompactMoney(remainingRevenue)} qoldi` : 'Reja bajarildi'}</span></div>
          </div>
          <div className="sc-goal-completion">
            <div className="sc-completion-ring" style={{ '--sc-completion': `${Math.min(completionRate, 100) * 3.6}deg` }} role="img" aria-label={`Reja bajarilishi ${formatPercent(completionRate)}`}><div><strong>{formatPercent(completionRate)}</strong><span>bajarildi</span></div></div>
            <span>Reja bajarilishi</span>
          </div>
        </div>
        <footer className="sc-goal-footer"><span className={current.changes.revenue >= 0 ? 'sc-positive' : 'sc-negative'}><TrendingUp size={13} className={current.changes.revenue < 0 ? 'sc-trend-down' : ''} />{current.changes.revenue > 0 ? '+' : ''}{current.changes.revenue}%</span><span>oldingi davrga nisbatan</span></footer>
      </article>

      <article className="sc-panel sc-goal-card sc-goal-personal">
        <header className="sc-goal-card-header">
          <div className="sc-goal-heading"><span className="sc-goal-icon sc-goal-icon-muted"><UserRound size={18} /></span><div><span className="sc-eyebrow">Shaxsiy ko‘rsatkich</span><h2>Mening natijam</h2></div></div>
          <Avatar name={referenceApartment.manager} small />
        </header>
        <div className="sc-goal-personal-body">
          <span>{referenceApartment.manager}</span>
          <strong>{formatCompactMoney(managerRevenue)}</strong>
          <p>Shaxsiy maqsad: <b>{formatCompactMoney(managerGoal)}</b></p>
          <div className="sc-goal-progress" role="progressbar" aria-label="Shaxsiy tushum rejasi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(managerRate)}><span style={{ width: `${Math.min(managerRate, 100)}%` }} /></div>
        </div>
        <footer className="sc-personal-stats"><div><strong>{managerSales}</strong><span>sotuv</span></div><div><strong>{managerLeads.length}</strong><span>faol lid</span></div><div><strong>{formatPercent(managerShare * 100)}</strong><span>lid ulushi</span></div></footer>
      </article>
    </section>
  );
}

function MonthlySalesReport({ current, onExport }) {
  const items = [
    { icon: Home, label: 'Sotilgan xonadonlar', value: `${current.monthlySales} ta`, change: current.changes.monthlySales },
    { icon: FileCheck2, label: 'Shartnomalar', value: `${current.contracts} ta`, change: current.changes.contracts },
    { icon: Target, label: 'Konversiya', value: formatPercent(current.conversion), change: current.changes.conversion, percentagePoints: true },
    { icon: HandCoins, label: 'Muddati o‘tgan qarz', value: formatCompactMoney(current.overdueDebt), change: current.changes.overdueDebt, inverse: true, danger: true },
  ];

  return (
    <section className="sc-panel sc-monthly-report">
      <PanelHeader title="Oylik savdo hisoboti" subtitle={current.label} action={<span className="sc-sample-tag">Namuna</span>} />
      <div className="sc-report-hero"><span>Umumiy tushum</span><strong>{formatCompactMoney(current.revenue)}</strong><small className={current.changes.revenue >= 0 ? 'sc-positive' : 'sc-negative'}><TrendingUp size={13} className={current.changes.revenue < 0 ? 'sc-trend-down' : ''} />{current.changes.revenue > 0 ? '+' : ''}{current.changes.revenue}% o‘zgarish</small></div>
      <div className="sc-report-list">
        {items.map(({ icon: Icon, label, value, change, inverse = false, percentagePoints = false, danger = false }) => {
          const isGood = inverse ? change <= 0 : change >= 0;
          return <div className="sc-report-item" key={label}><span className={`sc-report-item-icon ${danger ? 'sc-report-item-danger' : ''}`}><Icon size={15} /></span><div><span>{label}</span><strong>{value}</strong></div><small className={isGood ? 'sc-positive' : 'sc-negative'}>{change > 0 ? '+' : ''}{String(change).replace('.', ',')}{percentagePoints ? ' fb' : '%'}</small></div>;
        })}
      </div>
      <button type="button" className="sc-panel-footer-button" onClick={onExport}><Download size={15} />CSV hisobotni yuklash</button>
    </section>
  );
}

function SalesChart({ data }) {
  const [activeIndex, setActiveIndex] = useState(data.length - 1);
  const width = 760;
  const height = 258;
  const padding = { top: 22, right: 28, bottom: 39, left: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxRevenue = Math.max(...data.map((item) => item.revenue), 1);
  const maxSales = Math.max(...data.map((item) => item.sales), 1);
  const step = plotWidth / data.length;
  const barWidth = Math.min(40, step * 0.5);
  const active = data[Math.min(activeIndex, data.length - 1)];
  const points = data.map((item, index) => ({
    x: padding.left + step * index + step / 2,
    y: padding.top + plotHeight - (item.sales / maxSales) * plotHeight * 0.82,
  }));
  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');

  return (
    <div className="sc-chart-wrap">
      <div className="sc-chart-readout" aria-live="polite">
        <div><span>{active.month} · tushum</span><strong>{formatCompactMoney(active.revenue)}</strong></div>
        <div><span>Sotuv</span><strong>{active.sales} ta</strong></div>
      </div>
      <svg className="sc-sales-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Oylar bo‘yicha tushum va sotuv dinamikasi">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + plotHeight - ratio * plotHeight;
          return (
            <g key={ratio} aria-hidden="true">
              <line className="sc-chart-grid" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <text className="sc-chart-axis-value" x={padding.left - 10} y={y + 3} textAnchor="end">{Math.round((maxRevenue * ratio) / 100000000) / 10}</text>
            </g>
          );
        })}
        {data.map((item, index) => {
          const barHeight = (item.revenue / maxRevenue) * plotHeight;
          const x = padding.left + step * index + step / 2;
          const y = padding.top + plotHeight - barHeight;
          return (
            <g
              key={item.month}
              className={`sc-chart-column ${activeIndex === index ? 'sc-chart-active' : ''}`}
              tabIndex={0}
              aria-label={`${item.month}: ${formatMoney(item.revenue)}, ${item.sales} ta sotuv`}
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
            >
              <rect className="sc-chart-hit" x={padding.left + step * index} y={padding.top} width={step} height={plotHeight} />
              <rect className="sc-chart-bar" x={x - barWidth / 2} y={y} width={barWidth} height={barHeight} rx={6} />
              <text className="sc-chart-axis-label" x={x} y={height - 14} textAnchor="middle">{item.month}</text>
            </g>
          );
        })}
        <polyline className="sc-chart-line" points={linePoints} />
        {points.map((point, index) => <circle key={data[index].month} className={`sc-chart-point ${activeIndex === index ? 'sc-chart-point-active' : ''}`} cx={point.x} cy={point.y} r={activeIndex === index ? 5 : 3.5} />)}
      </svg>
      <div className="sc-chart-legend"><span><i className="sc-legend-revenue" />Tushum, mlrd so‘m</span><span><i className="sc-legend-sales" />Sotuvlar soni</span></div>
    </div>
  );
}

function TaskModal({ leads, onClose, onSave }) {
  const [form, setForm] = useState({ title: '', dueDate: todayISO(), dueTime: '10:00', owner: referenceApartment.manager, priority: 'O‘rta', leadId: '' });
  const [error, setError] = useState('');
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = (event) => {
    event.preventDefault();
    if (form.title.trim().length < 4) {
      setError('Vazifa nomini kamida 4 ta belgi bilan kiriting.');
      return;
    }
    if (!form.dueDate || !form.dueTime) {
      setError('Bajarilish sanasi va vaqtini belgilang.');
      return;
    }
    onSave({ ...form, title: form.title.trim(), id: `TSK-${Date.now()}`, completed: false, isSample: false });
  };

  return (
    <SalesModal title="Yangi vazifa" eyebrow="Ish rejasini tuzing" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="sc-form-grid">
          <label className="sc-field sc-field-full"><span>Vazifa nomi</span><input data-autofocus value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Masalan, mijozga qayta qo‘ng‘iroq qilish" /></label>
          <label className="sc-field"><span>Sanasi</span><input type="date" value={form.dueDate} onChange={(event) => update('dueDate', event.target.value)} /></label>
          <label className="sc-field"><span>Vaqti</span><input type="time" value={form.dueTime} onChange={(event) => update('dueTime', event.target.value)} /></label>
          <label className="sc-field"><span>Mas’ul</span><select value={form.owner} onChange={(event) => update('owner', event.target.value)}>{salesManagers.map((manager) => <option key={manager.name}>{manager.name}</option>)}</select></label>
          <label className="sc-field"><span>Muhimligi</span><select value={form.priority} onChange={(event) => update('priority', event.target.value)}><option>Yuqori</option><option>O‘rta</option><option>Past</option></select></label>
          <label className="sc-field sc-field-full"><span>Bog‘liq lid <small>ixtiyoriy</small></span><select value={form.leadId} onChange={(event) => update('leadId', event.target.value)}><option value="">Lidsiz vazifa</option>{leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.id}</option>)}</select></label>
        </div>
        {error && <p className="sc-form-error" role="alert"><AlertCircle size={15} />{error}</p>}
        <footer className="sc-form-actions"><button type="button" className="sc-button sc-button-secondary" onClick={onClose}>Bekor qilish</button><button type="submit" className="sc-button sc-button-primary"><Plus size={17} />Vazifa qo‘shish</button></footer>
      </form>
    </SalesModal>
  );
}

function NewLeadModal({ leads, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', phone: '', source: 'Instagram', owner: referenceApartment.manager, interest: 'Aniqlashtirilmoqda', budget: '', nextContact: todayISO(), priority: 'O‘rta', stage: 'Yangi', note: '' });
  const [error, setError] = useState('');
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const changeInterest = (value) => {
    setForm((current) => ({ ...current, interest: value, budget: value === referenceApartment.id ? String(referenceApartment.totalPrice) : current.budget }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (form.name.trim().length < 3) {
      setError('Mijozning to‘liq ismini kiriting.');
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 9) {
      setError('Telefon raqamini to‘g‘ri formatda kiriting.');
      return;
    }
    if (!form.budget || Number(form.budget) <= 0) {
      setError('Taxminiy byudjetni musbat qiymatda kiriting.');
      return;
    }
    if (!form.nextContact) {
      setError('Keyingi aloqa sanasini belgilang.');
      return;
    }
    const nextNumber = Math.max(1000, ...leads.map((lead) => Number(String(lead.id).replace(/\D/g, '')) || 0)) + 1;
    const isReference = form.interest === referenceApartment.id;
    const owner = salesManagers.find((manager) => manager.name === form.owner);
    const newLead = {
      id: `LD-${nextNumber}`,
      name: form.name.trim(),
      phone: form.phone.trim(),
      stage: form.stage,
      owner: form.owner,
      ownerPhone: owner?.phone || '',
      source: form.source,
      interest: isReference ? `${referenceApartment.id} · ${referenceApartment.rooms} xonali` : form.interest,
      budget: Number(form.budget),
      nextContact: form.nextContact,
      createdAt: todayISO(),
      lastActivity: todayISO(),
      priority: form.priority,
      isSample: false,
      ...(isReference ? {
        apartmentId: referenceApartment.id,
        rooms: referenceApartment.rooms,
        area: referenceApartment.area,
        floor: referenceApartment.floor,
        totalPrice: referenceApartment.totalPrice,
        initialPayment: referenceApartment.initialPayment,
        installmentMonths: referenceApartment.installmentMonths,
        monthlyPayment: referenceApartment.monthlyPayment,
        hasReferenceApartment: true,
      } : {}),
      notes: form.note.trim() ? [{ id: `NT-${Date.now()}`, text: form.note.trim(), date: todayISO(), author: form.owner || 'Biriktirilmagan' }] : [],
    };
    onSave(newLead);
  };

  return (
    <SalesModal title="Yangi lid qo‘shish" eyebrow="Sotuv voronkasiga yangi murojaat" onClose={onClose} wide>
      <form onSubmit={submit}>
        <div className="sc-form-grid">
          <label className="sc-field"><span>Mijozning to‘liq ismi</span><input data-autofocus value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Ism va familiya" autoComplete="name" /></label>
          <label className="sc-field"><span>Telefon raqami</span><input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" /></label>
          <label className="sc-field"><span>Murojaat manbai</span><select value={form.source} onChange={(event) => update('source', event.target.value)}><option>Instagram</option><option>Telegram</option><option>Sayt</option><option>Tavsiya</option><option>Ochiq uy</option><option>Qo‘ng‘iroq</option><option>Boshqa</option></select></label>
          <label className="sc-field"><span>Mas’ul menejer</span><select value={form.owner} onChange={(event) => update('owner', event.target.value)}><option value="">Biriktirilmagan</option>{salesManagers.map((manager) => <option key={manager.name}>{manager.name}</option>)}</select></label>
          <label className="sc-field"><span>Qiziqayotgan variant</span><select value={form.interest} onChange={(event) => changeInterest(event.target.value)}><option>Aniqlashtirilmoqda</option><option value={referenceApartment.id}>TS-1A4-16 · 1 xonali, 46,6 m²</option><option>1 xonali · maydon aniqlanmoqda</option><option>2 xonali · maydon aniqlanmoqda</option><option>3 xonali · maydon aniqlanmoqda</option></select></label>
          <label className="sc-field"><span>Taxminiy byudjet, so‘m</span><input type="number" min="1" step="100000" value={form.budget} onChange={(event) => update('budget', event.target.value)} placeholder="350000000" /></label>
          <label className="sc-field"><span>Bosqich</span><select value={form.stage} onChange={(event) => update('stage', event.target.value)}>{leadStages.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
          <label className="sc-field"><span>Keyingi aloqa sanasi</span><input type="date" value={form.nextContact} onChange={(event) => update('nextContact', event.target.value)} /></label>
          <label className="sc-field sc-field-full"><span>Muhimligi</span><select value={form.priority} onChange={(event) => update('priority', event.target.value)}><option>Yuqori</option><option>O‘rta</option><option>Past</option></select></label>
          <label className="sc-field sc-field-full"><span>Birinchi izoh <small>ixtiyoriy</small></span><textarea rows="3" value={form.note} onChange={(event) => update('note', event.target.value)} placeholder="Mijoz ehtiyoji yoki suhbat natijasini qisqacha yozing" /></label>
        </div>
        {form.interest === referenceApartment.id && <div className="sc-reference-hint"><Info size={16} /><span>Boshlang‘ich {formatMoney(referenceApartment.initialPayment)}, {referenceApartment.installmentMonths} oy × {formatMoney(referenceApartment.monthlyPayment)}. Bu obyekt namunasi mavjudligini tasdiqlamaydi.</span></div>}
        {error && <p className="sc-form-error" role="alert"><AlertCircle size={15} />{error}</p>}
        <footer className="sc-form-actions"><button type="button" className="sc-button sc-button-secondary" onClick={onClose}>Bekor qilish</button><button type="submit" className="sc-button sc-button-primary"><Plus size={17} />Lidni saqlash</button></footer>
      </form>
    </SalesModal>
  );
}

function LeadDetailsModal({ lead, onClose, onUpdate }) {
  const [details, setDetails] = useState({ stage: lead.stage, owner: lead.owner, nextContact: lead.nextContact || '' });
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [error, setError] = useState('');
  const noteFieldId = useId();
  const noteErrorId = `${noteFieldId}-error`;
  const manager = salesManagers.find((item) => item.name === details.owner);

  const saveDetails = (event) => {
    event.preventDefault();
    if (!details.nextContact) {
      setError('Keyingi aloqa sanasini belgilang.');
      return;
    }
    setError('');
    onUpdate(lead.id, { ...details, ownerPhone: manager?.phone || '' }, 'Lid tafsilotlari saqlandi');
  };

  const addNote = (event) => {
    event.preventDefault();
    const text = note.trim();
    if (!text) {
      setNoteError('Izoh matnini kiriting.');
      return;
    }
    const notes = [...(lead.notes || []), { id: `NT-${Date.now()}`, text, date: todayISO(), author: details.owner || 'Biriktirilmagan' }];
    onUpdate(lead.id, { notes }, 'Yangi izoh qo‘shildi');
    setNote('');
    setNoteError('');
  };

  return (
    <SalesModal title={lead.name} eyebrow={`${lead.id} · ${lead.isSample ? 'namuna mijoz' : 'saqlangan lid'}`} onClose={onClose} wide drawer>
      <div className="sc-lead-detail-hero">
        <Avatar name={lead.name} />
        <div><strong>{lead.name}</strong><a href={`tel:${lead.phone.replace(/\s/g, '')}`}><Phone size={14} />{lead.phone}</a></div>
        <span className={`sc-stage-badge sc-stage-${leadStages.indexOf(lead.stage)}`}>{lead.stage}</span>
      </div>

      <div className="sc-detail-facts">
        <div><span>Qiziqishi</span><strong>{lead.interest}</strong></div>
        <div><span>Taxminiy byudjet</span><strong>{formatMoney(lead.budget)}</strong></div>
        <div><span>Manba</span><strong>{lead.source}</strong></div>
        <div><span>Yaratilgan sana</span><strong>{formatDate(lead.createdAt, true)}</strong></div>
      </div>

      {lead.hasReferenceApartment && (
        <section className="sc-reference-card">
          <header><div><span className="sc-eyebrow">Foydalanuvchi bergan haqiqiy namuna</span><h3><Home size={18} />{referenceApartment.id}</h3></div><Building2 size={27} /></header>
          <div className="sc-reference-specs"><span><b>{referenceApartment.rooms}</b> xonali</span><span><b>{String(referenceApartment.area).replace('.', ',')}</b> m²</span><span><b>{referenceApartment.floor}</b>-qavat</span></div>
          <div className="sc-reference-price"><span>Xonadon narxi</span><strong>{formatMoney(referenceApartment.totalPrice)}</strong></div>
          <div className="sc-reference-installments"><div><span>Boshlang‘ich to‘lov</span><strong>{formatMoney(referenceApartment.initialPayment)}</strong></div><div><span>Bo‘lib to‘lash</span><strong>{referenceApartment.installmentMonths} oy × {formatMoney(referenceApartment.monthlyPayment)}</strong></div></div>
          <footer><div><UserRound size={16} /><span><small>Menejer</small><strong>{referenceApartment.manager}</strong></span></div><a className="sc-button sc-button-secondary" href={`tel:${referenceApartment.managerPhone.replace(/\s/g, '')}`}><Phone size={15} />{referenceApartment.managerPhone}</a></footer>
        </section>
      )}

      <form className="sc-detail-settings" onSubmit={saveDetails}>
        <h3>Aloqa rejasini boshqarish</h3>
        <div className="sc-form-grid">
          <label className="sc-field"><span>Sotuv bosqichi</span><select value={details.stage} onChange={(event) => setDetails((current) => ({ ...current, stage: event.target.value }))}>{leadStages.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
          <label className="sc-field"><span>Mas’ul menejer</span><select value={details.owner} onChange={(event) => setDetails((current) => ({ ...current, owner: event.target.value }))}><option value="">Biriktirilmagan</option>{salesManagers.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
          <label className="sc-field sc-field-full"><span>Keyingi aloqa sanasi</span><input type="date" value={details.nextContact} onChange={(event) => setDetails((current) => ({ ...current, nextContact: event.target.value }))} /></label>
        </div>
        {error && <p className="sc-form-error" role="alert"><AlertCircle size={15} />{error}</p>}
        <div className="sc-detail-save-row"><ContactDate date={details.nextContact} /><button type="submit" className="sc-button sc-button-primary"><Check size={16} />O‘zgarishlarni saqlash</button></div>
      </form>

      <section className="sc-notes-section">
        <h3><MessageSquareText size={17} />Suhbat izohlari <span>{lead.notes?.length || 0}</span></h3>
        <div className="sc-notes-list">
          {lead.notes?.length ? [...lead.notes].reverse().map((item) => <article key={item.id}><p>{item.text}</p><footer><span>{item.author}</span><time dateTime={item.date}>{formatDate(item.date, true)}</time></footer></article>) : <p className="sc-no-notes">Hozircha izoh yozilmagan.</p>}
        </div>
        <form className="sc-note-form" onSubmit={addNote} noValidate>
          <label className="sc-field" htmlFor={noteFieldId}>
            <span>Yangi izoh</span>
            <textarea
              id={noteFieldId}
              rows="3"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setNoteError('');
              }}
              placeholder="Suhbat natijasini yozing"
              aria-invalid={noteError ? true : undefined}
              aria-describedby={noteError ? noteErrorId : undefined}
            />
          </label>
          {noteError && <p className="sc-form-error sc-note-error" id={noteErrorId} role="alert"><AlertCircle size={15} />{noteError}</p>}
          <button type="submit" className="sc-button sc-button-secondary"><Plus size={16} />Izoh qo‘shish</button>
        </form>
      </section>
    </SalesModal>
  );
}

function LeadCard({ lead, onOpen, onDragStart, onDragEnd }) {
  const contactOverdue = dayDifference(lead.nextContact) < 0;

  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    onOpen(lead.id);
  };

  return (
    <article
      className={`sc-lead-card ${contactOverdue ? 'sc-lead-card-overdue' : ''}`}
      draggable
      role="button"
      tabIndex={0}
      aria-label={`${lead.name} lid tafsilotlarini ochish`}
      onClick={(event) => { if (!event.target.closest('a')) onOpen(lead.id); }}
      onKeyDown={handleKeyDown}
      onDragStart={(event) => onDragStart(event, lead.id)}
      onDragEnd={onDragEnd}
    >
      <div className="sc-lead-card-heading">
        <strong className="sc-lead-name" title={lead.name}>{lead.name}</strong>
        <StageDays date={lead.lastActivity} overdue={contactOverdue} />
      </div>
      <a
        className={`sc-lead-phone ${contactOverdue ? 'sc-lead-phone-overdue' : ''}`}
        href={`tel:${lead.phone.replace(/\s/g, '')}`}
        aria-label={`${lead.name}: ${lead.phone}${contactOverdue ? ', aloqa muddati o‘tgan' : ''}`}
        title={contactOverdue ? 'Aloqa muddati o‘tgan' : 'Qo‘ng‘iroq qilish'}
        onClick={(event) => event.stopPropagation()}
      ><Phone size={11} />{lead.phone}</a>
      <div className="sc-lead-card-meta">
        <span className="sc-lead-source" title={lead.source}>{lead.source}</span>
        <span className={`sc-lead-owner ${lead.owner ? '' : 'sc-lead-owner-empty'}`} title={lead.owner || 'Mas’ul biriktirilmagan'}><Avatar name={lead.owner} small /><span className="sc-sr-only">{lead.owner || 'Mas’ul biriktirilmagan'}</span></span>
      </div>
    </article>
  );
}

export function SalesDashboard({ onNavigate, showToast }) {
  const [period, setPeriod] = useStoredState(STORAGE_KEYS.period, 'month');
  const [storedLeads, setStoredLeads] = useStoredState(STORAGE_KEYS.leads, initialLeads);
  const [storedTasks, setStoredTasks] = useStoredState(STORAGE_KEYS.tasks, initialTasks);
  const [payments, setPayments] = useStoredState(STORAGE_KEYS.payments, initialPayments);
  const [chartRange, setChartRange] = useState('6');
  const [showCompleted, setShowCompleted] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [notify, fallbackToast] = useNotifications(showToast);
  const current = salesMetrics.periods[period] || salesMetrics.periods.month;
  const chartData = salesMetrics.dynamics.slice(chartRange === '6' ? -6 : -12);
  const selectedLead = storedLeads.find((lead) => lead.id === selectedLeadId);
  const upcomingLeads = [...storedLeads].sort((a, b) => String(a.nextContact).localeCompare(String(b.nextContact)) || Number(b.budget) - Number(a.budget)).slice(0, 5);
  const pendingPayments = payments.filter((payment) => payment.status !== 'To‘langan').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const visibleTasks = storedTasks.filter((task) => showCompleted ? task.completed : !task.completed).sort((a, b) => `${a.dueDate}${a.dueTime}`.localeCompare(`${b.dueDate}${b.dueTime}`));

  const updateLead = (id, patch, message) => {
    setStoredLeads((items) => items.map((lead) => lead.id === id ? { ...lead, ...patch, lastActivity: todayISO() } : lead));
    notify(message);
  };

  const toggleTask = (id) => {
    const task = storedTasks.find((item) => item.id === id);
    setStoredTasks((items) => items.map((item) => item.id === id ? { ...item, completed: !item.completed } : item));
    notify(task?.completed ? 'Vazifa qayta ochildi' : 'Vazifa bajarilgan deb belgilandi');
  };

  const addTask = (task) => {
    setStoredTasks((items) => [task, ...items]);
    setTaskModalOpen(false);
    setShowCompleted(false);
    notify('Yangi vazifa ish rejasiga qo‘shildi');
  };

  const markPaid = (id) => {
    const payment = payments.find((item) => item.id === id);
    setPayments((items) => items.map((item) => item.id === id ? { ...item, status: 'To‘langan', paidAt: todayISO() } : item));
    notify(`${payment?.customer || 'Mijoz'} to‘lovi qayd etildi`);
  };

  const exportReport = () => {
    downloadCsv(`tovoqsoy-sotuv-${period}.csv`, [
      ['TOVOQSOY Residence', current.label, 'Namuna hisoboti'],
      ['Ko‘rsatkich', 'Qiymat'],
      ['Sotilgan xonadonlar', current.monthlySales],
      ['Shartnomalar', current.contracts],
      ['Tushum', current.revenue],
      ['Muddati o‘tgan qarz', current.overdueDebt],
      ['Konversiya', `${current.conversion}%`],
      [],
      ['Oy', 'Sotuvlar', 'Tushum'],
      ...chartData.map((item) => [item.month, item.sales, item.revenue]),
    ]);
    notify('Sotuv hisoboti CSV formatda yuklab olindi');
  };

  const closeTaskModal = useCallback(() => setTaskModalOpen(false), []);
  const closeLeadModal = useCallback(() => setSelectedLeadId(null), []);

  return (
    <div className="sales-core sc-dashboard">
      <header className="sc-page-header">
        <div><span className="sc-eyebrow">TOVOQSOY Residence · Sotuv markazi</span><h1>Reja-Maqsad</h1><p>Jamoa rejasi, shaxsiy natija va oylik savdoni bir markazda kuzating.</p></div>
        <div className="sc-page-actions">
          <label className="sc-period-select"><CalendarDays size={16} /><span className="sc-sr-only">Hisobot davrini tanlang</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="month">Dekabr 2026</option><option value="previousMonth">Noyabr 2026</option><option value="quarter">IV chorak 2026</option></select><ChevronDown size={14} /></label>
          <button type="button" className="sc-button sc-button-secondary" onClick={exportReport}><Download size={16} />Hisobot</button>
        </div>
      </header>

      <SampleNotice dashboard />

      <GoalOverview current={current} period={period} leads={storedLeads} />

      <div className="sc-dashboard-main-grid">
        <section className="sc-panel sc-chart-panel">
          <PanelHeader
            title="Sotuv dinamikasi"
            subtitle="Tushum va sotilgan xonadonlar · namuna"
            action={<div className="sc-segmented" aria-label="Grafik davri"><button type="button" className={chartRange === '6' ? 'sc-active' : ''} onClick={() => setChartRange('6')} aria-pressed={chartRange === '6'}>6 oy</button><button type="button" className={chartRange === '12' ? 'sc-active' : ''} onClick={() => setChartRange('12')} aria-pressed={chartRange === '12'}>12 oy</button></div>}
          />
          <SalesChart key={chartRange} data={chartData} />
        </section>

        <MonthlySalesReport current={current} onExport={exportReport} />
      </div>

      <div className="sc-dashboard-bottom-grid">
        <section className="sc-panel sc-upcoming-leads">
          <PanelHeader title="Yaqin lidlar" subtitle="Keyingi aloqa sanasi bo‘yicha ustuvor mijozlar" action={typeof onNavigate === 'function' && <button type="button" className="sc-text-button" onClick={() => onNavigate('leads')}>Barcha lidlar<ArrowRight size={15} /></button>} />
          <div className="sc-table-scroll">
            <table className="sc-table">
              <thead><tr><th>Mijoz</th><th>Qiziqishi</th><th>Bosqich</th><th>Mas’ul</th><th>Keyingi aloqa</th></tr></thead>
              <tbody>{upcomingLeads.map((lead) => <tr key={lead.id}>
                <td><button type="button" className="sc-table-person" onClick={() => setSelectedLeadId(lead.id)}><Avatar name={lead.name} small /><span><strong>{lead.name}</strong><small>{lead.id}{lead.isSample ? ' · namuna' : ''}</small></span></button></td>
                <td><span className="sc-table-interest">{lead.interest}</span><small className="sc-table-subtext">{formatCompactMoney(lead.budget)}</small></td>
                <td><span className={`sc-stage-badge sc-stage-${leadStages.indexOf(lead.stage)}`}>{lead.stage}</span></td>
                <td>{lead.owner}</td>
                <td><ContactDate date={lead.nextContact} /></td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="sc-panel sc-payments-panel">
          <PanelHeader title="Kutilayotgan to‘lovlar" subtitle={`${pendingPayments.length} ta rejalashtirilgan to‘lov`} action={<WalletCards size={19} />} />
          <div className="sc-payment-list">
            {pendingPayments.length ? pendingPayments.slice(0, 4).map((payment) => <article key={payment.id} className="sc-payment-item">
              <div className="sc-payment-date"><strong>{payment.dueDate.slice(8, 10)}</strong><span>{monthNames[Number(payment.dueDate.slice(5, 7)) - 1].slice(0, 3)}</span></div>
              <div className="sc-payment-copy"><strong>{payment.customer}</strong><span>{payment.apartmentId || 'Shartnoma namunasi'}{payment.isSample ? ' · namuna' : ''}</span><small>{payment.owner}</small></div>
              <div className="sc-payment-amount"><strong>{formatCompactMoney(payment.amount)}</strong><button type="button" onClick={() => markPaid(payment.id)} aria-label={`${payment.customer} to‘lovini qayd etish`}><Check size={13} />Qayd etish</button></div>
            </article>) : <EmptyState icon={CheckCircle2} title="To‘lovlar qayd etildi" text="Kutilayotgan to‘lov qolmadi." />}
          </div>
          {typeof onNavigate === 'function' && <button type="button" className="sc-panel-footer-button" onClick={() => onNavigate('payments')}>To‘lovlar jadvalini ochish<ArrowRight size={15} /></button>}
        </section>
      </div>

      <section className="sc-panel sc-tasks-panel sc-dashboard-tasks">
        <PanelHeader title="Sodir bo‘ladigan vazifalar" subtitle={`${storedTasks.filter((task) => !task.completed).length} ta faol vazifa`} action={<button type="button" className="sc-icon-button sc-icon-button-filled" onClick={() => setTaskModalOpen(true)} aria-label="Yangi vazifa qo‘shish"><Plus size={18} /></button>} />
        <div className="sc-task-tabs"><button type="button" className={!showCompleted ? 'sc-active' : ''} onClick={() => setShowCompleted(false)}>Faol</button><button type="button" className={showCompleted ? 'sc-active' : ''} onClick={() => setShowCompleted(true)}>Bajarilgan <span>{storedTasks.filter((task) => task.completed).length}</span></button></div>
        <div className="sc-task-list">
          {visibleTasks.length ? visibleTasks.slice(0, 6).map((task) => {
            const overdue = !task.completed && dayDifference(task.dueDate) < 0;
            return (
              <article className={`sc-task-item ${task.completed ? 'sc-task-completed' : ''}`} key={task.id}>
                <button type="button" className="sc-task-check" onClick={() => toggleTask(task.id)} aria-label={task.completed ? `${task.title} vazifasini qayta ochish` : `${task.title} vazifasini bajarish`} aria-pressed={task.completed}>{task.completed && <Check size={14} />}</button>
                <div><strong>{task.title}</strong><span className={overdue ? 'sc-date-overdue' : ''}><Clock3 size={13} />{overdue ? 'Muddati o‘tgan · ' : ''}{formatDate(task.dueDate)}, {task.dueTime}</span><small>{task.owner}</small></div>
                <i className={`sc-task-priority sc-priority-${task.priority}`} title={`${task.priority} muhimlik`} />
              </article>
            );
          }) : <EmptyState icon={ListChecks} title={showCompleted ? 'Bajarilgan vazifa yo‘q' : 'Faol vazifa qolmadi'} text={showCompleted ? 'Bajarilgan vazifalar shu yerda ko‘rinadi.' : 'Yangi ish rejasini qo‘shishingiz mumkin.'} />}
        </div>
        <button type="button" className="sc-panel-footer-button" onClick={() => setTaskModalOpen(true)}><Plus size={15} />Yangi vazifa rejalash</button>
      </section>

      <footer className="sc-data-note"><Info size={14} />Mahalliy o‘zgarishlar shu qurilmada saqlanadi. Namuna qiymatlar real inventar ro‘yxati emas.</footer>
      {taskModalOpen && <TaskModal leads={storedLeads} onClose={closeTaskModal} onSave={addTask} />}
      {selectedLead && <LeadDetailsModal key={selectedLead.id} lead={selectedLead} onClose={closeLeadModal} onUpdate={updateLead} />}
      {fallbackToast}
    </div>
  );
}

export function LeadsPage({ showToast }) {
  const [storedLeads, setStoredLeads] = useStoredState(STORAGE_KEYS.leads, initialLeads);
  const [query, setQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [missedOnly, setMissedOnly] = useState(false);
  const [recentFirst, setRecentFirst] = useState(true);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dropStage, setDropStage] = useState(null);
  const [notify, fallbackToast] = useNotifications(showToast);

  const filteredLeads = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('uz-UZ');
    const phoneQuery = normalizedQuery.replace(/\D/g, '');
    return storedLeads.filter((lead) => {
      const matchesOwner = ownerFilter === 'all'
        || (ownerFilter === 'unassigned' ? !lead.owner.trim() : lead.owner === ownerFilter);
      const haystack = `${lead.name} ${lead.phone}`.toLocaleLowerCase('uz-UZ');
      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery)
        || (phoneQuery.length >= 3 && lead.phone.replace(/\D/g, '').includes(phoneQuery));
      return matchesOwner && matchesQuery && (!missedOnly || isOverduePhoneFollowUp(lead));
    }).sort((a, b) => {
      if (!recentFirst) return 0;
      return b.createdAt.localeCompare(a.createdAt)
        || b.lastActivity.localeCompare(a.lastActivity)
        || b.id.localeCompare(a.id, 'uz-UZ', { numeric: true });
    });
  }, [storedLeads, query, ownerFilter, missedOnly, recentFirst]);

  const selectedLead = storedLeads.find((lead) => lead.id === selectedLeadId);
  const unassignedCount = storedLeads.filter((lead) => !lead.owner.trim()).length;
  const missedCount = storedLeads.filter(isOverduePhoneFollowUp).length;

  const updateLead = (id, patch, message) => {
    setStoredLeads((items) => items.map((lead) => lead.id === id ? { ...lead, ...patch, lastActivity: todayISO() } : lead));
    if (message) notify(message);
  };

  const moveLead = (id, stage) => {
    if (!leadStages.includes(stage)) return;
    const lead = storedLeads.find((item) => item.id === id);
    if (!lead || lead.stage === stage) return;
    updateLead(id, { stage }, `${lead.name} “${stage}” bosqichiga o‘tkazildi`);
  };

  const addLead = (lead) => {
    setStoredLeads((items) => [lead, ...items]);
    setNewLeadOpen(false);
    setQuery('');
    setOwnerFilter('all');
    setMissedOnly(false);
    setRecentFirst(true);
    notify(`${lead.name} sotuv voronkasiga qo‘shildi`);
  };

  const startDrag = (event, id) => {
    setDraggedId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const endDrag = () => {
    setDraggedId(null);
    setDropStage(null);
  };

  const dropLead = (event, stage) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || draggedId;
    if (id) moveLead(id, stage);
    endDrag();
  };

  const exportLeads = () => {
    downloadCsv('tovoqsoy-lidlar.csv', [
      ['ID', 'Mijoz', 'Telefon', 'Bosqich', 'Qiziqishi', 'Byudjet', 'Mas’ul', 'Keyingi aloqa', 'Ma’lumot turi'],
      ...filteredLeads.map((lead) => [lead.id, lead.name, lead.phone, lead.stage, lead.interest, lead.budget, lead.owner, lead.nextContact, lead.isSample ? 'Namuna' : 'Foydalanuvchi kiritgan']),
    ]);
    notify(`${filteredLeads.length} ta lid CSV formatda yuklab olindi`);
  };

  const resetFilters = () => {
    setQuery('');
    setOwnerFilter('all');
    setMissedOnly(false);
  };

  const closeNewLead = useCallback(() => setNewLeadOpen(false), []);
  const closeDetails = useCallback(() => setSelectedLeadId(null), []);

  return (
    <div className="sales-core sc-leads-page">
      <header className="sc-page-header sc-leads-header">
        <div><h1>Lidlar</h1><p className="sc-leads-subtitle"><Info size={12} /><span>Kartani sudrab bosqichni o‘zgartiring · rang = bosqichda turgan kunlar</span></p></div>
        <div className="sc-page-actions">
          <a className="sc-icon-button sc-leads-header-icon" href={`tel:${referenceApartment.managerPhone.replace(/\s/g, '')}`} aria-label={`${referenceApartment.manager}ga qo‘ng‘iroq qilish`} title={`${referenceApartment.manager} · ${referenceApartment.managerPhone}`}><Phone size={15} /></a>
          <button type="button" className="sc-icon-button sc-leads-header-icon" onClick={exportLeads} disabled={!filteredLeads.length} aria-label="Lidlarni CSV formatda eksport qilish" title="CSV eksport"><Download size={15} /></button>
          <button type="button" className="sc-button sc-button-primary" onClick={() => setNewLeadOpen(true)}><Plus size={15} />Yangi lid</button>
        </div>
      </header>

      <section className="sc-kanban-shell">
        <div className="sc-kanban-toolbar">
          <label className="sc-search-field"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ism yoki telefon bo‘yicha qidirish" aria-label="Ism yoki telefon bo‘yicha qidirish" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Qidiruvni tozalash"><X size={13} /></button>}</label>
          <label className="sc-owner-filter"><UserRound size={13} /><span className="sc-sr-only">Mas’ul bo‘yicha filtrlash</span><select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}><option value="all">Barcha mas’ullar</option><option value="unassigned">Taqsimalmagan</option>{salesManagers.map((manager) => <option key={manager.name} value={manager.name}>{manager.name}</option>)}</select><ChevronDown size={12} /></label>
          <button type="button" className={`sc-missed-filter ${missedOnly ? 'sc-active' : ''}`} onClick={() => setMissedOnly((current) => !current)} aria-pressed={missedOnly} title="Muddati o‘tgan telefon follow-up’lari"><Phone size={12} />Ko‘tarmagan <strong>{missedCount}</strong></button>
          <button type="button" className={`sc-sort-toggle ${recentFirst ? 'sc-active' : ''}`} onClick={() => setRecentFirst((current) => !current)} aria-pressed={recentFirst} title="Eng yangi lidlarni tepada ko‘rsatish"><ArrowUpDown size={12} />Yangi tepada</button>
          <div className="sc-kanban-totals">
            <span>Jami <strong>{filteredLeads.length}</strong></span>
            <button type="button" className={ownerFilter === 'unassigned' ? 'sc-active' : ''} onClick={() => setOwnerFilter((current) => current === 'unassigned' ? 'all' : 'unassigned')} aria-pressed={ownerFilter === 'unassigned'}>Taqsimalmagan <strong>{unassignedCount}</strong></button>
          </div>
          {(query || ownerFilter !== 'all' || missedOnly) && <button type="button" className="sc-text-button sc-reset-filters" onClick={resetFilters} aria-label="Filtrlarni tozalash"><X size={12} />Tozalash</button>}
        </div>

        <div className="sc-kanban" aria-label="Lidlar kanban doskasi">
          {leadStages.map((stage, stageIndex) => {
            const stageLeads = filteredLeads.filter((lead) => lead.stage === stage);
            return (
              <section
                className={`sc-kanban-column ${dropStage === stage ? 'sc-drop-active' : ''}`}
                key={stage}
                aria-label={`${stage} bosqichi`}
                onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }}
                onDragEnter={(event) => { event.preventDefault(); setDropStage(stage); }}
                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropStage(null); }}
                onDrop={(event) => dropLead(event, stage)}
              >
                <header className="sc-kanban-column-header"><div><i className={`sc-stage-dot sc-stage-${stageIndex}`} /><h2>{stage}</h2><span>{stageLeads.length}</span></div></header>
                <div className="sc-kanban-column-body">
                  {stageLeads.map((lead) => <LeadCard key={lead.id} lead={lead} onOpen={setSelectedLeadId} onDragStart={startDrag} onDragEnd={endDrag} />)}
                  {!stageLeads.length && <div className="sc-kanban-empty"><Building2 size={19} /><strong>Lid yo‘q</strong><span>Kartani shu bosqichga sudrang.</span></div>}
                </div>
              </section>
            );
          })}
        </div>
        <footer className="sc-kanban-footer"><span><GripVertical size={13} />Kartani sudrab bosqichni o‘zgartiring · ochish uchun kartani bosing</span><span>Avtomatik saqlanadi <CheckCircle2 size={13} /></span></footer>
      </section>

      {newLeadOpen && <NewLeadModal leads={storedLeads} onClose={closeNewLead} onSave={addLead} />}
      {selectedLead && <LeadDetailsModal key={selectedLead.id} lead={selectedLead} onClose={closeDetails} onUpdate={updateLead} />}
      {fallbackToast}
    </div>
  );
}
