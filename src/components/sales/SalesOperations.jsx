import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  Banknote,
  BellRing,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  Copy,
  CreditCard,
  Eye,
  FileCheck2,
  FileText,
  Home,
  MessageSquareText,
  Phone,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  UserPlus,
  UsersRound,
  WalletCards,
  X,
} from 'lucide-react';
import {
  apartmentOptions,
  initialSalesBookings,
  initialSalesContracts,
  initialSalesCustomers,
  initialSalesDebts,
  initialSalesPayments,
  salesManager,
  salesSampleNotice,
} from '../../data/salesOperationsData';
import {
  CRM_STORAGE_KEYS,
  loadCollection,
  saveCollection,
  subscribeToCollection,
} from '../../data/crmStore';
import './salesOperations.css';

const monthNames = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const customerStages = ['Yangi murojaat', 'Tanlamoqda', 'Bron qilingan', 'Shartnoma jarayonida', 'To‘lov davom etmoqda'];
const customerSources = ['Instagram', 'Telegram', 'Veb-sayt', 'Tavsiya', 'Sotuv ofisi'];
const contractStatuses = ['Rasmiylashtirilmoqda', 'Kutilmoqda', 'Imzolangan', 'Yakunlangan', 'Bekor qilingan'];

function useOperationsCollection(key, fallback) {
  const [collection, setCollection] = useState(() => loadCollection(key, fallback));

  useEffect(() => subscribeToCollection(key, () => {
    const stored = loadCollection(key, fallback);
    setCollection((current) => JSON.stringify(current) === JSON.stringify(stored) ? current : stored);
  }), [key, fallback]);

  useEffect(() => {
    saveCollection(key, collection);
  }, [key, collection]);

  return [collection, setCollection];
}

function todayLocal() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(value, amount) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + amount);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonths(value, amount) {
  const date = new Date(`${value}T12:00:00`);
  const originalDay = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + amount);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(originalDay, lastDay));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayDifference(from, to) {
  return Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);
}

function formatMoney(value) {
  return `${Math.round(Number(value) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so‘m`;
}

function formatCompactMoney(value) {
  const number = Number(value) || 0;
  if (Math.abs(number) >= 1000000) {
    const formatted = (number / 1000000).toFixed(number % 1000000 === 0 ? 0 : 1).replace('.', ',');
    return `${formatted} mln so‘m`;
  }
  return formatMoney(number);
}

function formatNumber(value) {
  return String(value).replace('.', ',');
}

function formatDate(value, withYear = true) {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.getDate()} ${monthNames[date.getMonth()]}${withYear ? ` ${date.getFullYear()}` : ''}`;
}

function isValidPhone(value) {
  return /^998\d{9}$/.test(value.replace(/\D/g, ''));
}

function isReferenceUnit(id) {
  return apartmentOptions.find((apartment) => apartment.id === id)?.isReference || false;
}

function notify(showToast, message) {
  if (typeof showToast === 'function') showToast(message);
}

function downloadCsv(filename, columns, rows) {
  const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const content = [
    columns.map((column) => escapeCell(column.label)).join(','),
    ...rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(',')),
  ].join('\r\n');
  const blob = new Blob([`\ufeff${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character]);
}

function downloadReceipt(payment) {
  const rows = [
    ['Kvitansiya raqami', payment.id],
    ['Sana', formatDate(payment.date)],
    ['Mijoz', payment.customer],
    ['Telefon', payment.phone],
    ['Shartnoma', payment.contract],
    ['Xonadon', payment.apartment],
    ['To‘lov turi', payment.type],
    ['To‘lov usuli', payment.method],
    ['Hujjat raqami', payment.document || '—'],
    ['Summa', formatMoney(payment.amount)],
    ['Menejer', payment.manager],
    ['Sotuv ofisi', salesManager.phone],
  ];
  const html = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(payment.id)} — TOVOQSOY Residence</title><style>body{margin:0;padding:40px;background:#f3f5f2;color:#183b32;font:15px Arial,sans-serif}main{max-width:680px;margin:auto;padding:38px;background:#fff;border:1px solid #dfe6e1;border-radius:18px}h1{margin:8px 0;font-size:28px}header{border-bottom:2px solid #285e4d;padding-bottom:24px;margin-bottom:24px}small{color:#738079;letter-spacing:1px}table{width:100%;border-collapse:collapse}td{padding:13px 0;border-bottom:1px solid #edf0ed}td:first-child{color:#738079}td:last-child{text-align:right;font-weight:700}.amount{color:#285e4d;font-size:20px}footer{margin-top:28px;color:#738079;font-size:12px;line-height:1.6}@media print{body{padding:0;background:#fff}main{border:0}}</style></head><body><main><header><small>TOVOQSOY RESIDENCE · SOTUV OFISI</small><h1>To‘lov kvitansiyasi</h1><span>Ushbu hujjat ${escapeHtml(payment.id)} raqamli to‘lov uchun shakllantirildi.</span></header><table>${rows.map(([label, value], index) => `<tr><td>${escapeHtml(label)}</td><td${index === 9 ? ' class="amount"' : ''}>${escapeHtml(value)}</td></tr>`).join('')}</table><footer>Firuza Risqoliyeva · +998 78 555 50 20<br>TOVOQSOY Residence uy-joy sotuv bo‘limi</footer></main><script>window.addEventListener('load',()=>window.print())<\/script></body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${payment.id}-kvitansiya.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function copyText(value) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

function statusTone(status) {
  const tones = {
    'Imzolangan': 'success',
    'Yakunlangan': 'success',
    'Qabul qilindi': 'success',
    'To‘lov davom etmoqda': 'success',
    'Faol': 'success',
    'Bron qilingan': 'info',
    'Shartnomaga o‘tdi': 'info',
    'Shartnoma jarayonida': 'info',
    'Tanlamoqda': 'purple',
    'Yangi murojaat': 'warning',
    'Rasmiylashtirilmoqda': 'warning',
    'Kutilmoqda': 'warning',
    'Muddati o‘tgan': 'danger',
    'Bekor qilingan': 'danger',
    'Qaytarildi': 'danger',
  };
  return tones[status] || 'neutral';
}

function StatusBadge({ status, tone }) {
  return <span className={`sales-ops-status sales-ops-status-${tone || statusTone(status)}`}><span />{status}</span>;
}

function ApartmentLabel({ id }) {
  const reference = isReferenceUnit(id);
  return <div className="sales-ops-apartment"><strong>{id}</strong><span className={reference ? 'sales-ops-reference' : ''}>{reference ? 'Haqiqiy namuna' : 'Namuna'}</span></div>;
}

function Avatar({ name, index = 0 }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <span className={`sales-ops-avatar sales-ops-avatar-${index % 5}`} aria-hidden="true">{initials}</span>;
}

function CustomerCell({ name, subtitle, index = 0 }) {
  return <div className="sales-ops-customer-cell"><Avatar name={name} index={index} /><div><strong>{name}</strong>{subtitle && <span>{subtitle}</span>}</div></div>;
}

function PageHeader({ eyebrow, title, description, children }) {
  return <header className="sales-ops-heading"><div><span className="sales-ops-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><div className="sales-ops-heading-actions">{children}</div></header>;
}

function SampleNotice() {
  return <div className="sales-ops-sample-note"><CircleAlert size={17} /><p>{salesSampleNotice}</p></div>;
}

function StatsGrid({ items }) {
  return <section className="sales-ops-stats" aria-label="Asosiy ko‘rsatkichlar">{items.map(({ icon: Icon, label, value, detail, tone = 'green' }) => <article className="sales-ops-stat" key={label}><span className={`sales-ops-stat-icon sales-ops-tone-${tone}`}><Icon size={20} strokeWidth={1.8} /></span><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>)}</section>;
}

function SearchControl({ value, onChange, placeholder, label = 'Qidiruv' }) {
  return <label className="sales-ops-search"><Search size={17} /><span className="so-sr-only">{label}</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} type="search" />{value && <button type="button" onClick={() => onChange('')} aria-label="Qidiruvni tozalash"><X size={14} /></button>}</label>;
}

function SelectControl({ value, onChange, label, children, icon: Icon = SlidersHorizontal }) {
  return <label className="sales-ops-select"><Icon size={16} /><span className="so-sr-only">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>{children}</select><ChevronDown size={14} /></label>;
}

function FilterReset({ onClick }) {
  return <button type="button" className="sales-ops-reset" onClick={onClick}><RotateCcw size={15} />Tozalash</button>;
}

function EmptyState({ onReset }) {
  return <div className="sales-ops-empty"><span><Search size={23} /></span><h3>Mos yozuv topilmadi</h3><p>Qidiruv so‘zini yoki filtrlarni o‘zgartirib ko‘ring.</p>{onReset && <button className="sales-ops-button sales-ops-button-secondary" onClick={onReset}>Filtrlarni tozalash</button>}</div>;
}

function TableFooter({ count, label }) {
  return <footer className="sales-ops-table-footer"><span><strong>{count}</strong> ta {label} ko‘rsatilmoqda</span><span>TOVOQSOY Residence · Sotuv operatsiyalari</span></footer>;
}

function Field({ label, error, hint, full = false, children }) {
  return <label className={`so-field${full ? ' so-field-full' : ''}${error ? ' so-field-invalid' : ''}`}><span>{label}</span>{children}{error ? <small role="alert">{error}</small> : hint ? <small>{hint}</small> : null}</label>;
}

function Modal({ title, subtitle, onClose, children, wide = false, className = '' }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusableSelector = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key === 'Tab') {
        const focusable = Array.from(dialogRef.current?.querySelectorAll(focusableSelector) || []).filter((element) => element.offsetParent !== null);
        if (!focusable.length) {
          event.preventDefault();
          dialogRef.current?.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  return <div className="so-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section ref={dialogRef} className={`so-modal${wide ? ' so-modal-wide' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}><header className="so-modal-header"><div><span>TOVOQSOY RESIDENCE</span><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="so-icon-button" onClick={onClose} aria-label="Modalni yopish"><X size={20} /></button></header>{children}</section></div>;
}

function ModalFooter({ children }) {
  return <footer className="so-modal-footer">{children}</footer>;
}

export function SalesCustomersPage({ showToast }) {
  const [customers, setCustomers] = useOperationsCollection(CRM_STORAGE_KEYS.customers, initialSalesCustomers);
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('Barcha bosqichlar');
  const [source, setSource] = useState('Barcha manbalar');
  const [interest, setInterest] = useState('Barcha xonadonlar');
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return customers.filter((customer) => {
      const searchable = `${customer.id} ${customer.name} ${customer.phone} ${customer.apartment} ${customer.manager}`.toLowerCase();
      return (!normalized || searchable.includes(normalized))
        && (stage === 'Barcha bosqichlar' || customer.stage === stage)
        && (source === 'Barcha manbalar' || customer.source === source)
        && (interest === 'Barcha xonadonlar' || customer.interest === interest);
    });
  }, [customers, query, stage, source, interest]);

  const selected = modal?.type === 'details' ? customers.find((customer) => customer.id === modal.id) : null;
  const reset = () => { setQuery(''); setStage('Barcha bosqichlar'); setSource('Barcha manbalar'); setInterest('Barcha xonadonlar'); };
  const activeFilters = query || stage !== 'Barcha bosqichlar' || source !== 'Barcha manbalar' || interest !== 'Barcha xonadonlar';
  const potential = customers.filter((customer) => ['Yangi murojaat', 'Tanlamoqda'].includes(customer.stage)).length;
  const pipeline = customers.filter((customer) => ['Bron qilingan', 'Shartnoma jarayonida'].includes(customer.stage)).length;
  const paying = customers.filter((customer) => customer.stage === 'To‘lov davom etmoqda').length;

  const saveCustomer = (form) => {
    const nextNumber = Math.max(...customers.map((customer) => Number(customer.id.replace(/\D/g, '')) || 0), 1042) + 1;
    const apartment = apartmentOptions.find((item) => item.rooms === form.interest && !customers.some((customer) => customer.apartment === item.id)) || apartmentOptions.find((item) => item.rooms === form.interest);
    const customer = {
      ...form,
      id: `MJ-${nextNumber}`,
      budget: Number(form.budget),
      apartment: apartment?.id || 'Belgilanmagan',
      manager: salesManager.name,
      lastContact: todayLocal(),
      note: 'Yangi mijoz uchun birinchi aloqa rejalashtirilgan.',
    };
    setCustomers((current) => [customer, ...current]);
    setModal(null);
    notify(showToast, `${customer.name} mijozlar bazasiga qo‘shildi`);
  };

  const updateCustomer = (id, changes) => {
    setCustomers((current) => current.map((customer) => customer.id === id ? { ...customer, ...changes, lastContact: todayLocal() } : customer));
    setModal(null);
    notify(showToast, 'Mijoz ma’lumotlari yangilandi');
  };

  const exportCustomers = () => {
    downloadCsv('tovoqsoy-mijozlar', [
      { label: 'ID', value: (row) => row.id },
      { label: 'Mijoz', value: (row) => row.name },
      { label: 'Telefon', value: (row) => row.phone },
      { label: 'Qiziqishi', value: (row) => row.interest },
      { label: 'Byudjet, so‘m', value: (row) => row.budget },
      { label: 'Manba', value: (row) => row.source },
      { label: 'Bosqich', value: (row) => row.stage },
      { label: 'Xonadon', value: (row) => row.apartment },
      { label: 'Keyingi aloqa', value: (row) => row.nextAction },
      { label: 'Menejer', value: (row) => row.manager },
    ], filtered);
    notify(showToast, `${filtered.length} ta mijoz CSV faylga eksport qilindi`);
  };

  return <div className="sales-ops-page">
    <PageHeader eyebrow="SOTUV VORONKASI" title="Mijozlar bazasi" description="Murojaatdan shartnomagacha bo‘lgan har bir mijoz aloqasini boshqaring.">
      <button className="sales-ops-button sales-ops-button-secondary" onClick={exportCustomers}><ArrowDownToLine size={17} />CSV eksport</button>
      <button className="sales-ops-button sales-ops-button-primary" onClick={() => setModal({ type: 'new' })}><UserPlus size={17} />Yangi mijoz</button>
    </PageHeader>
    <SampleNotice />
    <StatsGrid items={[
      { icon: UsersRound, label: 'Bazadagi mijozlar', value: customers.length, detail: `${filtered.length} tasi joriy filtrda`, tone: 'green' },
      { icon: UserPlus, label: 'Sifatli lidlar', value: potential, detail: 'Yangi va tanlayotgan mijozlar', tone: 'blue' },
      { icon: FileCheck2, label: 'Faol sotuv', value: pipeline, detail: 'Bron va shartnoma bosqichida', tone: 'gold' },
      { icon: WalletCards, label: 'To‘lovda', value: paying, detail: 'Shartnoma bo‘yicha to‘lovda', tone: 'purple' },
    ]} />
    <section className="sales-ops-panel">
      <div className="sales-ops-panel-title"><div><h2>Mijozlar ro‘yxati</h2><p>Aloqa tarixi, xonadon qiziqishi va keyingi vazifalar</p></div><span className="sales-ops-count">{filtered.length} / {customers.length}</span></div>
      <div className="sales-ops-filters sales-ops-filters-customers">
        <SearchControl value={query} onChange={setQuery} placeholder="Ism, telefon, ID yoki xonadon..." />
        <SelectControl value={stage} onChange={setStage} label="Sotuv bosqichi"><option>Barcha bosqichlar</option>{customerStages.map((item) => <option key={item}>{item}</option>)}</SelectControl>
        <SelectControl value={source} onChange={setSource} label="Mijoz manbasi" icon={MessageSquareText}><option>Barcha manbalar</option>{customerSources.map((item) => <option key={item}>{item}</option>)}</SelectControl>
        <SelectControl value={interest} onChange={setInterest} label="Xonadon turi" icon={Home}><option>Barcha xonadonlar</option>{['1 xonali', '2 xonali', '3 xonali', '4 xonali'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        {activeFilters && <FilterReset onClick={reset} />}
      </div>
      <div className="sales-ops-table-scroll"><table className="sales-ops-table sales-ops-table-customers"><thead><tr><th>Mijoz</th><th>Qiziqishi / byudjet</th><th>Manba</th><th>Bosqich</th><th>Keyingi aloqa</th><th>Menejer</th><th><span className="so-sr-only">Amallar</span></th></tr></thead><tbody>{filtered.map((customer, index) => <tr key={customer.id}>
        <td><CustomerCell name={customer.name} subtitle={`${customer.id} · ${customer.phone}`} index={index} /></td>
        <td><div className="sales-ops-two-line"><strong>{customer.interest} · {customer.apartment}</strong><span>{formatCompactMoney(customer.budget)}</span></div></td>
        <td>{customer.source}</td><td><StatusBadge status={customer.stage} /></td>
        <td><div className="sales-ops-two-line"><strong>{formatDate(customer.nextAction, false)}</strong><span>So‘nggi aloqa: {formatDate(customer.lastContact, false)}</span></div></td>
        <td>{customer.manager}</td>
        <td><button className="so-row-button" onClick={() => setModal({ type: 'details', id: customer.id })} aria-label={`${customer.name} tafsilotlari`}><ChevronRight size={17} /></button></td>
      </tr>)}</tbody></table>{!filtered.length && <EmptyState onReset={reset} />}</div>
      <TableFooter count={filtered.length} label="mijoz" />
    </section>
    {modal?.type === 'new' && <CustomerFormModal onClose={() => setModal(null)} onSave={saveCustomer} />}
    {selected && <CustomerDetailsModal key={selected.id} customer={selected} onClose={() => setModal(null)} onSave={updateCustomer} />}
  </div>;
}

function CustomerFormModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', phone: '+998 ', interest: '1 xonali', budget: '360000000', source: 'Instagram', stage: 'Yangi murojaat', nextAction: addDays(todayLocal(), 1) });
  const [errors, setErrors] = useState({});
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 3) nextErrors.name = 'Ism va familiyani to‘liq kiriting.';
    if (!isValidPhone(form.phone)) nextErrors.phone = '+998 bilan boshlanuvchi 9 xonali raqam kiriting.';
    if (!Number(form.budget) || Number(form.budget) < 1000000) nextErrors.budget = 'Byudjetni to‘g‘ri summada kiriting.';
    if (!form.nextAction) nextErrors.nextAction = 'Keyingi aloqa sanasini tanlang.';
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onSave({ ...form, name: form.name.trim(), phone: form.phone.trim() });
  };
  return <Modal title="Yangi mijoz qo‘shish" subtitle="Murojaat manbasi va xonadon talabini saqlang." onClose={onClose} wide><form onSubmit={submit} noValidate><div className="so-modal-body so-form-grid">
    <Field label="To‘liq ism *" error={errors.name} full><input autoFocus value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Masalan, Aziza Karimova" aria-invalid={Boolean(errors.name)} /></Field>
    <Field label="Telefon raqami *" error={errors.phone}><input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+998 90 123 45 67" aria-invalid={Boolean(errors.phone)} /></Field>
    <Field label="Mijoz manbasi"><select value={form.source} onChange={(event) => update('source', event.target.value)}>{customerSources.map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Qiziqayotgan xonadon"><select value={form.interest} onChange={(event) => update('interest', event.target.value)}>{['1 xonali', '2 xonali', '3 xonali', '4 xonali'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Byudjet, so‘m *" error={errors.budget}><input type="number" min="1000000" step="1000000" value={form.budget} onChange={(event) => update('budget', event.target.value)} aria-invalid={Boolean(errors.budget)} /></Field>
    <Field label="Sotuv bosqichi"><select value={form.stage} onChange={(event) => update('stage', event.target.value)}>{customerStages.map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Keyingi aloqa sanasi *" error={errors.nextAction}><input type="date" min={todayLocal()} value={form.nextAction} onChange={(event) => update('nextAction', event.target.value)} aria-invalid={Boolean(errors.nextAction)} /></Field>
  </div><ModalFooter><button type="button" className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Bekor qilish</button><button className="sales-ops-button sales-ops-button-primary" type="submit">Mijozni saqlash <ArrowRight size={17} /></button></ModalFooter></form></Modal>;
}

function CustomerDetailsModal({ customer, onClose, onSave }) {
  const [stage, setStage] = useState(customer.stage);
  const [nextAction, setNextAction] = useState(customer.nextAction);
  const [note, setNote] = useState(customer.note);
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!nextAction) return setError('Keyingi aloqa sanasini belgilang.');
    onSave(customer.id, { stage, nextAction, note: note.trim() });
  };
  return <Modal title={customer.name} subtitle={`${customer.id} · ${customer.source} orqali murojaat`} onClose={onClose} wide><form onSubmit={submit}><div className="so-modal-body">
    <div className="so-customer-summary"><div><Avatar name={customer.name} index={2} /><span><strong>{customer.phone}</strong><small>{customer.manager}</small></span></div><a className="sales-ops-button sales-ops-button-secondary" href={`tel:${customer.phone.replace(/\s/g, '')}`}><Phone size={16} />Qo‘ng‘iroq qilish</a></div>
    <div className="so-detail-grid"><div><span>Qiziqishi</span><strong>{customer.interest}</strong></div><div><span>Byudjet</span><strong>{formatMoney(customer.budget)}</strong></div><div><span>Ko‘rayotgan xonadon</span><ApartmentLabel id={customer.apartment} /></div><div><span>So‘nggi aloqa</span><strong>{formatDate(customer.lastContact)}</strong></div></div>
    <div className="so-form-grid so-detail-form"><Field label="Sotuv bosqichi"><select value={stage} onChange={(event) => setStage(event.target.value)}>{customerStages.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Keyingi aloqa" error={error}><input type="date" value={nextAction} onChange={(event) => { setNextAction(event.target.value); setError(''); }} /></Field><Field label="Mijoz bo‘yicha qayd" full><textarea rows="3" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Suhbat natijasi yoki keyingi vazifa..." /></Field></div>
  </div><ModalFooter><button type="button" className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Yopish</button><button className="sales-ops-button sales-ops-button-primary" type="submit"><Check size={17} />O‘zgarishlarni saqlash</button></ModalFooter></form></Modal>;
}

function getBookingStatus(booking) {
  if (booking.status === 'Faol' && dayDifference(booking.expiresAt, todayLocal()) > 0) return 'Muddati o‘tgan';
  return booking.status;
}

function bookingTimeLabel(booking) {
  const status = getBookingStatus(booking);
  if (status === 'Bekor qilingan') return 'Bron bekor qilingan';
  if (status === 'Shartnomaga o‘tdi') return 'Jarayon yakunlangan';
  const difference = dayDifference(todayLocal(), booking.expiresAt);
  if (difference > 1) return `${difference} kun qoldi`;
  if (difference === 1) return 'Ertaga tugaydi';
  if (difference === 0) return 'Bugun tugaydi';
  return `${Math.abs(difference)} kun o‘tdi`;
}

export function SalesBookingsPage({ showToast }) {
  const [bookings, setBookings] = useOperationsCollection(CRM_STORAGE_KEYS.bookings, initialSalesBookings);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Barcha holatlar');
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      const currentStatus = getBookingStatus(booking);
      const remaining = Math.max(0, booking.depositRequired - booking.depositPaid);
      const matchesQuery = !normalized || `${booking.id} ${booking.customer} ${booking.phone} ${booking.apartment}`.toLowerCase().includes(normalized);
      const matchesStatus = status === 'Barcha holatlar'
        || (status === 'Depozit to‘liq emas' && currentStatus === 'Faol' && remaining > 0)
        || (status === 'Bugun tugaydi' && currentStatus === 'Faol' && booking.expiresAt === todayLocal())
        || (!['Depozit to‘liq emas', 'Bugun tugaydi'].includes(status) && currentStatus === status);
      return matchesQuery && matchesStatus;
    });
  }, [bookings, query, status]);

  const selected = modal?.type === 'details' ? bookings.find((booking) => booking.id === modal.id) : null;
  const active = bookings.filter((booking) => getBookingStatus(booking) === 'Faol');
  const partialDeposit = active.reduce((sum, booking) => sum + Math.max(0, booking.depositRequired - booking.depositPaid), 0);
  const expired = bookings.filter((booking) => getBookingStatus(booking) === 'Muddati o‘tgan').length;
  const availableApartments = apartmentOptions.filter((apartment) => apartment.status === 'available' && !active.some((booking) => booking.apartment === apartment.id));

  const createBooking = (form) => {
    if (active.some((booking) => booking.apartment === form.apartment)) {
      notify(showToast, 'Bu xonadon uchun faol bron mavjud');
      return;
    }
    const nextNumber = Math.max(...bookings.map((booking) => Number(booking.id.replace(/\D/g, '')) || 0), 2608) + 1;
    const booking = {
      ...form,
      id: `BR-${nextNumber}`,
      depositRequired: Number(form.depositRequired),
      depositPaid: Number(form.depositPaid || 0),
      createdAt: todayLocal(),
      status: 'Faol',
      manager: salesManager.name,
    };
    setBookings((current) => [booking, ...current]);
    setModal(null);
    notify(showToast, `${booking.id} broni ${booking.apartment} uchun yaratildi`);
  };

  const updateBooking = (id, changes, message) => {
    setBookings((current) => current.map((booking) => booking.id === id ? { ...booking, ...changes } : booking));
    setModal(null);
    notify(showToast, message);
  };

  const exportBookings = () => {
    downloadCsv('tovoqsoy-xonadon-bronlari', [
      { label: 'Bron', value: (row) => row.id },
      { label: 'Mijoz', value: (row) => row.customer },
      { label: 'Telefon', value: (row) => row.phone },
      { label: 'Xonadon', value: (row) => row.apartment },
      { label: 'Yaratilgan sana', value: (row) => row.createdAt },
      { label: 'Tugash sanasi', value: (row) => row.expiresAt },
      { label: 'Depozit, so‘m', value: (row) => row.depositRequired },
      { label: 'To‘langan, so‘m', value: (row) => row.depositPaid },
      { label: 'Qoldiq, so‘m', value: (row) => Math.max(0, row.depositRequired - row.depositPaid) },
      { label: 'Holat', value: getBookingStatus },
      { label: 'Menejer', value: (row) => row.manager },
    ], filtered);
    notify(showToast, `${filtered.length} ta bron CSV faylga eksport qilindi`);
  };

  return <div className="sales-ops-page">
    <PageHeader eyebrow="XONADONNI BAND QILISH" title="Xonadon bronlari" description="Bron muddati, depozit qoldig‘i va shartnomaga o‘tish jarayonini nazorat qiling.">
      <button className="sales-ops-button sales-ops-button-secondary" onClick={exportBookings}><ArrowDownToLine size={17} />CSV eksport</button>
      <button className="sales-ops-button sales-ops-button-primary" onClick={() => setModal({ type: 'new' })} disabled={!availableApartments.length}><Plus size={17} />Yangi bron</button>
    </PageHeader>
    <SampleNotice />
    <StatsGrid items={[
      { icon: CalendarClock, label: 'Faol bronlar', value: active.length, detail: `${active.filter((booking) => booking.expiresAt === todayLocal()).length} tasi bugun tugaydi`, tone: 'green' },
      { icon: Banknote, label: 'Depozit qoldig‘i', value: formatCompactMoney(partialDeposit), detail: 'Faol bronlar bo‘yicha kutilmoqda', tone: 'gold' },
      { icon: Clock3, label: 'Muddati o‘tgan', value: expired, detail: 'Menejer qarorini kutmoqda', tone: 'red' },
      { icon: FileCheck2, label: 'Shartnomaga o‘tdi', value: bookings.filter((booking) => booking.status === 'Shartnomaga o‘tdi').length, detail: 'Muvaffaqiyatli o‘tkazilgan bron', tone: 'blue' },
    ]} />
    <section className="sales-ops-panel">
      <div className="sales-ops-panel-title"><div><h2>Bronlar reestri</h2><p>Muddati o‘tgan faol bronlar avtomatik aniqlanadi</p></div><span className="sales-ops-live"><span />Jonli nazorat</span></div>
      <div className="sales-ops-filters">
        <SearchControl value={query} onChange={setQuery} placeholder="Mijoz, bron yoki xonadon..." />
        <SelectControl value={status} onChange={setStatus} label="Bron holati"><option>Barcha holatlar</option>{['Faol', 'Depozit to‘liq emas', 'Bugun tugaydi', 'Muddati o‘tgan', 'Shartnomaga o‘tdi', 'Bekor qilingan'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        {(query || status !== 'Barcha holatlar') && <FilterReset onClick={() => { setQuery(''); setStatus('Barcha holatlar'); }} />}
      </div>
      <div className="sales-ops-table-scroll"><table className="sales-ops-table sales-ops-table-bookings"><thead><tr><th>Bron / mijoz</th><th>Xonadon</th><th>Bron muddati</th><th className="sales-ops-align-right">Depozit</th><th className="sales-ops-align-right">Qoldiq</th><th>Holat</th><th><span className="so-sr-only">Amallar</span></th></tr></thead><tbody>{filtered.map((booking, index) => {
        const currentStatus = getBookingStatus(booking);
        const remaining = Math.max(0, booking.depositRequired - booking.depositPaid);
        const paidPercent = booking.depositRequired ? Math.min(100, Math.round(booking.depositPaid / booking.depositRequired * 100)) : 100;
        return <tr key={booking.id}>
          <td><CustomerCell name={booking.customer} subtitle={`${booking.id} · ${booking.phone}`} index={index} /></td>
          <td><ApartmentLabel id={booking.apartment} /></td>
          <td><div className="sales-ops-two-line"><strong>{formatDate(booking.expiresAt, false)}</strong><span className={currentStatus === 'Muddati o‘tgan' || booking.expiresAt === todayLocal() ? 'sales-ops-text-danger' : ''}>{bookingTimeLabel(booking)}</span></div></td>
          <td className="sales-ops-align-right"><div className="sales-ops-deposit"><div><strong>{formatCompactMoney(booking.depositPaid)}</strong><span>{paidPercent}%</span></div><div className="sales-ops-progress"><span style={{ width: `${paidPercent}%` }} /></div><small>Reja: {formatCompactMoney(booking.depositRequired)}</small></div></td>
          <td className="sales-ops-align-right"><strong className={remaining ? 'sales-ops-amount-due' : 'sales-ops-amount-paid'}>{remaining ? formatMoney(remaining) : 'To‘liq to‘langan'}</strong></td>
          <td><StatusBadge status={currentStatus} /></td>
          <td><button className="so-row-button" onClick={() => setModal({ type: 'details', id: booking.id })} aria-label={`${booking.id} bron tafsilotlari`}><ChevronRight size={17} /></button></td>
        </tr>;
      })}</tbody></table>{!filtered.length && <EmptyState onReset={() => { setQuery(''); setStatus('Barcha holatlar'); }} />}</div>
      <TableFooter count={filtered.length} label="bron" />
    </section>
    {modal?.type === 'new' && <BookingFormModal apartments={availableApartments} onClose={() => setModal(null)} onSave={createBooking} />}
    {selected && <BookingDetailsModal key={selected.id} booking={selected} onClose={() => setModal(null)} onUpdate={updateBooking} />}
  </div>;
}

function BookingFormModal({ apartments, onClose, onSave }) {
  const [form, setForm] = useState({ customer: '', phone: '+998 ', apartment: apartments[0]?.id || '', expiresAt: addDays(todayLocal(), 3), depositRequired: '25000000', depositPaid: '0', note: '' });
  const [errors, setErrors] = useState({});
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };
  const remaining = Math.max(0, Number(form.depositRequired || 0) - Number(form.depositPaid || 0));
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.customer.trim().length < 3) nextErrors.customer = 'Mijozning to‘liq ismini kiriting.';
    if (!isValidPhone(form.phone)) nextErrors.phone = 'Telefon raqamini +998 formatida kiriting.';
    if (!form.apartment) nextErrors.apartment = 'Bo‘sh xonadonni tanlang.';
    if (!form.expiresAt || dayDifference(todayLocal(), form.expiresAt) < 0) nextErrors.expiresAt = 'Tugash sanasi bugundan oldin bo‘lmasin.';
    if (!Number(form.depositRequired) || Number(form.depositRequired) < 1000000) nextErrors.depositRequired = 'Depozit rejasi kamida 1 000 000 so‘m bo‘lsin.';
    if (Number(form.depositPaid) < 0 || Number(form.depositPaid) > Number(form.depositRequired)) nextErrors.depositPaid = 'To‘lov 0 va depozit rejasi orasida bo‘lsin.';
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onSave({ ...form, customer: form.customer.trim(), phone: form.phone.trim(), note: form.note.trim() });
  };
  return <Modal title="Yangi xonadon broni" subtitle="Mijoz, band qilish muddati va depozit rejasini kiriting." onClose={onClose} wide><form onSubmit={submit} noValidate><div className="so-modal-body so-form-grid">
    <Field label="Mijozning to‘liq ismi *" error={errors.customer}><input autoFocus value={form.customer} onChange={(event) => update('customer', event.target.value)} placeholder="Ism va familiya" aria-invalid={Boolean(errors.customer)} /></Field>
    <Field label="Telefon raqami *" error={errors.phone}><input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+998 90 123 45 67" aria-invalid={Boolean(errors.phone)} /></Field>
    <Field label="Xonadon *" error={errors.apartment}><select value={form.apartment} onChange={(event) => update('apartment', event.target.value)}>{apartments.map((apartment) => <option key={apartment.id} value={apartment.id}>{apartment.id} · {apartment.rooms} · {formatNumber(apartment.area)} m² · {apartment.floor}-qavat</option>)}</select></Field>
    <Field label="Bron tugash sanasi *" error={errors.expiresAt}><input type="date" min={todayLocal()} value={form.expiresAt} onChange={(event) => update('expiresAt', event.target.value)} aria-invalid={Boolean(errors.expiresAt)} /></Field>
    <Field label="Depozit rejasi, so‘m *" error={errors.depositRequired}><input type="number" min="1000000" step="1000000" value={form.depositRequired} onChange={(event) => update('depositRequired', event.target.value)} aria-invalid={Boolean(errors.depositRequired)} /></Field>
    <Field label="Hozir qabul qilingan, so‘m" error={errors.depositPaid}><input type="number" min="0" step="1000000" value={form.depositPaid} onChange={(event) => update('depositPaid', event.target.value)} aria-invalid={Boolean(errors.depositPaid)} /></Field>
    <div className="so-payment-preview so-field-full"><span><Banknote size={19} />Depozit qoldig‘i</span><strong>{formatMoney(remaining)}</strong><small>Bron tugashigacha qabul qilinishi kerak</small></div>
    <Field label="Bron bo‘yicha izoh" full><textarea rows="3" value={form.note} onChange={(event) => update('note', event.target.value)} placeholder="Mijoz bilan kelishilgan shartlar..." /></Field>
  </div><ModalFooter><button type="button" className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Bekor qilish</button><button className="sales-ops-button sales-ops-button-primary" type="submit" disabled={!apartments.length}>Bronni yaratish <ArrowRight size={17} /></button></ModalFooter></form></Modal>;
}

function BookingDetailsModal({ booking, onClose, onUpdate }) {
  const currentStatus = getBookingStatus(booking);
  const remaining = Math.max(0, booking.depositRequired - booking.depositPaid);
  const [deposit, setDeposit] = useState(String(remaining));
  const [expiresAt, setExpiresAt] = useState(addDays(booking.expiresAt > todayLocal() ? booking.expiresAt : todayLocal(), 3));
  const [errors, setErrors] = useState({});
  const apartment = apartmentOptions.find((item) => item.id === booking.apartment);

  const acceptDeposit = () => {
    const amount = Number(deposit);
    if (!amount || amount <= 0 || amount > remaining) {
      setErrors((current) => ({ ...current, deposit: `0 dan ${formatMoney(remaining)} gacha summa kiriting.` }));
      return;
    }
    onUpdate(booking.id, { depositPaid: booking.depositPaid + amount }, `${formatMoney(amount)} depozit qabul qilindi`);
  };
  const extendBooking = () => {
    const minimum = booking.expiresAt > todayLocal() ? booking.expiresAt : todayLocal();
    if (!expiresAt || dayDifference(minimum, expiresAt) <= 0) {
      setErrors((current) => ({ ...current, expiresAt: 'Yangi muddat joriy tugash sanasidan keyin bo‘lsin.' }));
      return;
    }
    onUpdate(booking.id, { expiresAt, status: 'Faol' }, `${booking.id} bron muddati ${formatDate(expiresAt)} gacha uzaytirildi`);
  };

  return <Modal title={`${booking.id} · ${booking.apartment}`} subtitle={`${booking.customer} uchun xonadon broni`} onClose={onClose} wide><div className="so-modal-body">
    <div className="so-booking-hero"><div><ApartmentLabel id={booking.apartment} /><p>{apartment ? `${apartment.rooms} · ${formatNumber(apartment.area)} m² · ${apartment.floor}-qavat` : ''}</p></div><div><StatusBadge status={currentStatus} /><strong>{bookingTimeLabel(booking)}</strong></div></div>
    <div className="so-detail-grid"><div><span>Mijoz</span><strong>{booking.customer}</strong></div><div><span>Telefon</span><a href={`tel:${booking.phone.replace(/\s/g, '')}`}>{booking.phone}</a></div><div><span>Yaratilgan sana</span><strong>{formatDate(booking.createdAt)}</strong></div><div><span>Menejer</span><strong>{booking.manager}</strong></div></div>
    <div className="so-booking-balance"><div><span>Depozit rejasi</span><strong>{formatMoney(booking.depositRequired)}</strong></div><div><span>Qabul qilingan</span><strong>{formatMoney(booking.depositPaid)}</strong></div><div className={remaining ? 'so-balance-due' : 'so-balance-paid'}><span>Qoldiq</span><strong>{remaining ? formatMoney(remaining) : 'To‘liq to‘langan'}</strong></div></div>
    {booking.note && <div className="so-note"><MessageSquareText size={17} /><p>{booking.note}</p></div>}
    {remaining > 0 && <div className="so-action-section"><div><h3>Depozit qabul qilish</h3><p>Qoldiqdan oshmaydigan summani kiriting.</p></div><div className="so-inline-action"><Field label="Summa, so‘m" error={errors.deposit}><input type="number" min="1" max={remaining} value={deposit} disabled={currentStatus !== 'Faol'} onChange={(event) => { setDeposit(event.target.value); setErrors((current) => ({ ...current, deposit: '' })); }} /></Field><button className="sales-ops-button sales-ops-button-primary" onClick={acceptDeposit} disabled={currentStatus !== 'Faol'}><Banknote size={16} />Qabul qilish</button></div></div>}
    {['Faol', 'Muddati o‘tgan'].includes(currentStatus) && <div className="so-action-section"><div><h3>Bron muddatini uzaytirish</h3><p>Yangi sana joriy muddattan keyin bo‘lishi kerak.</p></div><div className="so-inline-action"><Field label="Yangi tugash sanasi" error={errors.expiresAt}><input type="date" value={expiresAt} min={addDays(todayLocal(), 1)} onChange={(event) => { setExpiresAt(event.target.value); setErrors((current) => ({ ...current, expiresAt: '' })); }} /></Field><button className="sales-ops-button sales-ops-button-secondary" onClick={extendBooking}><CalendarClock size={16} />Muddatni saqlash</button></div></div>}
  </div><ModalFooter>{['Faol', 'Muddati o‘tgan'].includes(currentStatus) && <button className="sales-ops-button sales-ops-button-danger" onClick={() => onUpdate(booking.id, { status: 'Bekor qilingan' }, `${booking.id} bron bekor qilindi`)}>Bronni bekor qilish</button>}<span className="so-modal-footer-spacer" />{currentStatus === 'Faol' && !remaining && <button className="sales-ops-button sales-ops-button-secondary" onClick={() => onUpdate(booking.id, { status: 'Shartnomaga o‘tdi' }, `${booking.id} shartnoma bosqichiga o‘tkazildi`)}><FileCheck2 size={16} />Shartnomaga o‘tkazish</button>}<button className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Yopish</button></ModalFooter></Modal>;
}

export function ContractsPage({ showToast }) {
  const [contracts, setContracts] = useOperationsCollection(CRM_STORAGE_KEYS.contracts, initialSalesContracts);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Barcha holatlar');
  const [paymentType, setPaymentType] = useState('Barcha to‘lov turlari');
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return contracts.filter((contract) => {
      const matchesQuery = !normalized || `${contract.id} ${contract.customer} ${contract.phone} ${contract.apartment}`.toLowerCase().includes(normalized);
      return matchesQuery && (status === 'Barcha holatlar' || contract.status === status) && (paymentType === 'Barcha to‘lov turlari' || contract.paymentType === paymentType);
    });
  }, [contracts, query, status, paymentType]);

  const selected = contracts.find((contract) => contract.id === selectedId);
  const activeContracts = contracts.filter((contract) => !['Bekor qilingan'].includes(contract.status));
  const portfolio = activeContracts.reduce((sum, contract) => {
    const apartment = apartmentOptions.find((item) => item.id === contract.apartment);
    return sum + (apartment?.price || 0);
  }, 0);
  const outstanding = activeContracts.reduce((sum, contract) => {
    const apartment = apartmentOptions.find((item) => item.id === contract.apartment);
    return sum + Math.max(0, (apartment?.price || 0) - contract.totalPaid);
  }, 0);
  const reset = () => { setQuery(''); setStatus('Barcha holatlar'); setPaymentType('Barcha to‘lov turlari'); };

  const updateContract = (id, nextStatus) => {
    setContracts((current) => current.map((contract) => contract.id === id ? { ...contract, status: nextStatus, signedAt: nextStatus === 'Imzolangan' && !contract.signedAt ? todayLocal() : contract.signedAt } : contract));
    setSelectedId(null);
    notify(showToast, `${id} shartnoma holati yangilandi`);
  };

  const exportContracts = () => {
    downloadCsv('tovoqsoy-shartnomalar', [
      { label: 'Shartnoma', value: (row) => row.id },
      { label: 'Mijoz', value: (row) => row.customer },
      { label: 'Telefon', value: (row) => row.phone },
      { label: 'Xonadon', value: (row) => row.apartment },
      { label: 'Narx, so‘m', value: (row) => apartmentOptions.find((item) => item.id === row.apartment)?.price || 0 },
      { label: 'Boshlang‘ich to‘lov, so‘m', value: (row) => apartmentOptions.find((item) => item.id === row.apartment)?.initialPayment || 0 },
      { label: 'Muddat, oy', value: (row) => apartmentOptions.find((item) => item.id === row.apartment)?.installmentMonths || 0 },
      { label: 'Oylik to‘lov, so‘m', value: (row) => apartmentOptions.find((item) => item.id === row.apartment)?.monthlyPayment || 0 },
      { label: 'Jami to‘langan, so‘m', value: (row) => row.totalPaid },
      { label: 'Keyingi to‘lov', value: (row) => row.nextPayment },
      { label: 'Holat', value: (row) => row.status },
      { label: 'Menejer', value: (row) => row.manager },
    ], filtered);
    notify(showToast, `${filtered.length} ta shartnoma CSV faylga eksport qilindi`);
  };

  return <div className="sales-ops-page">
    <PageHeader eyebrow="HUJJATLAR VA TO‘LOV SHARTLARI" title="Shartnomalar" description="Xonadon sotuv shartnomalari, moliyaviy shartlar va imzo holatini kuzating.">
      <button className="sales-ops-button sales-ops-button-secondary" onClick={exportContracts}><ArrowDownToLine size={17} />CSV eksport</button>
    </PageHeader>
    <SampleNotice />
    <StatsGrid items={[
      { icon: FileText, label: 'Faol portfel', value: formatCompactMoney(portfolio), detail: `${activeContracts.length} ta shartnoma qiymati`, tone: 'green' },
      { icon: FileCheck2, label: 'Imzolangan', value: contracts.filter((contract) => contract.status === 'Imzolangan').length, detail: 'Kuchga kirgan shartnomalar', tone: 'blue' },
      { icon: WalletCards, label: 'Qolgan majburiyat', value: formatCompactMoney(outstanding), detail: 'Faol shartnomalar bo‘yicha', tone: 'gold' },
      { icon: CalendarClock, label: 'Rasmiylashtirishda', value: contracts.filter((contract) => ['Rasmiylashtirilmoqda', 'Kutilmoqda'].includes(contract.status)).length, detail: 'Imzo yoki hujjat kutilmoqda', tone: 'purple' },
    ]} />
    <section className="sales-ops-panel">
      <div className="sales-ops-panel-title"><div><h2>Shartnomalar reestri</h2><p>Moliyaviy shartlar va to‘lov progressi bir joyda</p></div><span className="sales-ops-count">{filtered.length} / {contracts.length}</span></div>
      <div className="sales-ops-filters">
        <SearchControl value={query} onChange={setQuery} placeholder="Shartnoma, mijoz yoki xonadon..." />
        <SelectControl value={status} onChange={setStatus} label="Shartnoma holati"><option>Barcha holatlar</option>{contractStatuses.map((item) => <option key={item}>{item}</option>)}</SelectControl>
        <SelectControl value={paymentType} onChange={setPaymentType} label="To‘lov turi" icon={CreditCard}><option>Barcha to‘lov turlari</option><option>Bo‘lib to‘lash</option><option>Bir martalik</option></SelectControl>
        {(query || status !== 'Barcha holatlar' || paymentType !== 'Barcha to‘lov turlari') && <FilterReset onClick={reset} />}
      </div>
      <div className="sales-ops-table-scroll"><table className="sales-ops-table sales-ops-table-contracts"><thead><tr><th>Shartnoma / mijoz</th><th>Xonadon</th><th className="sales-ops-align-right">To‘lov sharti</th><th className="sales-ops-align-right">To‘langan</th><th>Keyingi to‘lov</th><th>Holat</th><th><span className="so-sr-only">Amallar</span></th></tr></thead><tbody>{filtered.map((contract, index) => {
        const apartment = apartmentOptions.find((item) => item.id === contract.apartment);
        const price = apartment?.price || 0;
        const progress = price ? Math.min(100, Math.round(contract.totalPaid / price * 100)) : 0;
        return <tr key={contract.id}>
          <td><CustomerCell name={contract.customer} subtitle={contract.id} index={index} /></td>
          <td><ApartmentLabel id={contract.apartment} /><small className="sales-ops-cell-note">{apartment ? `${apartment.rooms} · ${formatNumber(apartment.area)} m² · ${apartment.floor}-qavat` : '—'}</small></td>
          <td className="sales-ops-align-right"><div className="sales-ops-two-line"><strong>{formatMoney(apartment?.monthlyPayment || 0)}</strong><span>{contract.paymentType === 'Bir martalik' ? 'Bir martalik' : `${apartment?.installmentMonths || 0} oy · bo‘lib to‘lash`}</span></div></td>
          <td className="sales-ops-align-right"><div className="sales-ops-contract-progress"><div><strong>{formatCompactMoney(contract.totalPaid)}</strong><span>{progress}%</span></div><div className="sales-ops-progress"><span style={{ width: `${progress}%` }} /></div><small>Jami: {formatCompactMoney(price)}</small></div></td>
          <td><div className="sales-ops-two-line"><strong>{formatDate(contract.nextPayment, false)}</strong><span>{contract.nextPayment ? 'Rejadagi sana' : 'To‘lov rejasi yo‘q'}</span></div></td>
          <td><StatusBadge status={contract.status} /></td>
          <td><button className="so-row-button" onClick={() => setSelectedId(contract.id)} aria-label={`${contract.id} shartnoma tafsilotlari`}><Eye size={17} /></button></td>
        </tr>;
      })}</tbody></table>{!filtered.length && <EmptyState onReset={reset} />}</div>
      <TableFooter count={filtered.length} label="shartnoma" />
    </section>
    {selected && <ContractDetailsModal key={selected.id} contract={selected} onClose={() => setSelectedId(null)} onSave={updateContract} />}
  </div>;
}

function ContractDetailsModal({ contract, onClose, onSave }) {
  const [status, setStatus] = useState(contract.status);
  const apartment = apartmentOptions.find((item) => item.id === contract.apartment);
  const price = apartment?.price || 0;
  const remaining = Math.max(0, price - contract.totalPaid);
  const progress = price ? Math.min(100, Math.round(contract.totalPaid / price * 100)) : 0;
  const initialPercent = price ? Math.round((apartment?.initialPayment || 0) / price * 100) : 0;

  return <Modal title={contract.id} subtitle={`${contract.customer} · ${contract.apartment}`} onClose={onClose} wide><div className="so-modal-body">
    <div className="so-contract-heading"><div><Building2 size={23} /><span><strong>{contract.apartment}</strong><small>TOVOQSOY Residence xonadoni</small></span></div><StatusBadge status={contract.status} /></div>
    <div className="so-detail-grid"><div><span>Mijoz</span><strong>{contract.customer}</strong></div><div><span>Telefon</span><a href={`tel:${contract.phone.replace(/\s/g, '')}`}>{contract.phone}</a></div><div><span>Xonadon turi</span><strong>{apartment?.rooms || '—'}</strong></div><div><span>Maydon / qavat</span><strong>{apartment ? `${formatNumber(apartment.area)} m² · ${apartment.floor}-qavat` : '—'}</strong></div><div><span>Imzolangan sana</span><strong>{formatDate(contract.signedAt)}</strong></div><div><span>To‘lov shakli</span><strong>{contract.paymentType}</strong></div></div>
    <div className="so-finance-card"><div className="so-finance-total"><span>Xonadon narxi</span><strong>{formatMoney(price)}</strong>{contract.isReference && <small>Foydalanuvchi bergan haqiqiy namuna</small>}</div><div className="so-finance-terms"><div><span>Boshlang‘ich to‘lov</span><strong>{formatMoney(apartment?.initialPayment)}</strong><small>Narxning {initialPercent}% qismi</small></div><div><span>Bo‘lib to‘lash</span><strong>{apartment?.installmentMonths ? `${apartment.installmentMonths} oy` : 'Mavjud emas'}</strong><small>{contract.paymentType}</small></div><div><span>Oylik to‘lov</span><strong>{apartment?.monthlyPayment ? formatMoney(apartment.monthlyPayment) : '—'}</strong><small>{apartment?.installmentMonths ? `${apartment.installmentMonths} oy × belgilangan summa` : 'Bir martalik shart'}</small></div></div></div>
    <div className="so-contract-balance"><div><span>To‘lov progressi</span><strong>{progress}%</strong></div><div className="sales-ops-progress"><span style={{ width: `${progress}%` }} /></div><div><span>To‘langan: <strong>{formatMoney(contract.totalPaid)}</strong></span><span>Qoldiq: <strong>{formatMoney(remaining)}</strong></span></div></div>
    <div className="so-next-payment"><CalendarDays size={19} /><div><span>Keyingi rejalashtirilgan to‘lov</span><strong>{formatDate(contract.nextPayment)}</strong></div>{contract.nextPayment && <span>{formatMoney(apartment?.monthlyPayment)}</span>}</div>
    <div className="so-manager-card"><div><Avatar name={contract.manager} index={0} /><span><strong>{contract.manager}</strong><small>Mas’ul sotuv menejeri</small></span></div><a href={`tel:${salesManager.phone.replace(/\s/g, '')}`}><Phone size={16} />{salesManager.phone}</a></div>
    <div className="so-contract-status-editor"><Field label="Shartnoma holatini yangilash"><select value={status} onChange={(event) => setStatus(event.target.value)}>{contractStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field><button className="sales-ops-button sales-ops-button-primary" disabled={status === contract.status} onClick={() => onSave(contract.id, status)}><Check size={16} />Holatni saqlash</button></div>
  </div><ModalFooter><button className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Yopish</button></ModalFooter></Modal>;
}

function paymentMatchesPeriod(payment, period) {
  if (period === 'Barcha sanalar') return true;
  if (period === 'Bugun') return payment.date === todayLocal();
  if (period === 'Joriy oy') return payment.date.slice(0, 7) === todayLocal().slice(0, 7);
  if (period === 'Oxirgi 7 kun') return dayDifference(payment.date, todayLocal()) >= 0 && dayDifference(payment.date, todayLocal()) < 7;
  return true;
}

export function SalesPaymentsPage({ showToast }) {
  const [payments, setPayments] = useOperationsCollection(CRM_STORAGE_KEYS.payments, initialSalesPayments);
  const [contracts, setContracts] = useOperationsCollection(CRM_STORAGE_KEYS.contracts, initialSalesContracts);
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('Barcha usullar');
  const [status, setStatus] = useState('Barcha holatlar');
  const [period, setPeriod] = useState('Barcha sanalar');
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return payments.filter((payment) => {
      const matchesQuery = !normalized || `${payment.id} ${payment.customer} ${payment.contract} ${payment.apartment} ${payment.document}`.toLowerCase().includes(normalized);
      return matchesQuery && (method === 'Barcha usullar' || payment.method === method) && (status === 'Barcha holatlar' || payment.status === status) && paymentMatchesPeriod(payment, period);
    });
  }, [payments, query, method, status, period]);

  const accepted = payments.filter((payment) => payment.status === 'Qabul qilindi');
  const total = accepted.reduce((sum, payment) => sum + payment.amount, 0);
  const monthTotal = accepted.filter((payment) => paymentMatchesPeriod(payment, 'Joriy oy')).reduce((sum, payment) => sum + payment.amount, 0);
  const todayTotal = accepted.filter((payment) => paymentMatchesPeriod(payment, 'Bugun')).reduce((sum, payment) => sum + payment.amount, 0);
  const pending = payments.filter((payment) => payment.status === 'Kutilmoqda').reduce((sum, payment) => sum + payment.amount, 0);
  const reset = () => { setQuery(''); setMethod('Barcha usullar'); setStatus('Barcha holatlar'); setPeriod('Barcha sanalar'); };

  const acceptPayment = (form) => {
    const contract = contracts.find((item) => item.id === form.contract);
    const payment = {
      ...form,
      id: `TL-${String(Date.now()).slice(-8)}`,
      customer: contract.customer,
      phone: contract.phone,
      apartment: contract.apartment,
      amount: Number(form.amount),
      status: 'Qabul qilindi',
      manager: salesManager.name,
      isReference: false,
    };
    setPayments((current) => [payment, ...current]);
    setContracts((current) => current.map((item) => item.id === contract.id ? {
      ...item,
      totalPaid: item.totalPaid + payment.amount,
      nextPayment: payment.type === 'Oylik to‘lov' ? addMonths(item.nextPayment || payment.date, 1) : item.nextPayment,
    } : item));
    setModal({ type: 'receipt', payment });
    notify(showToast, `${formatMoney(payment.amount)} qabul qilindi, ${payment.id} kvitansiya yaratildi`);
  };

  const exportPayments = () => {
    downloadCsv('tovoqsoy-tolovlar', [
      { label: 'To‘lov ID', value: (row) => row.id },
      { label: 'Sana', value: (row) => row.date },
      { label: 'Mijoz', value: (row) => row.customer },
      { label: 'Shartnoma', value: (row) => row.contract },
      { label: 'Xonadon', value: (row) => row.apartment },
      { label: 'To‘lov turi', value: (row) => row.type },
      { label: 'Usul', value: (row) => row.method },
      { label: 'Hujjat', value: (row) => row.document },
      { label: 'Summa, so‘m', value: (row) => row.amount },
      { label: 'Holat', value: (row) => row.status },
      { label: 'Menejer', value: (row) => row.manager },
    ], filtered);
    notify(showToast, `${filtered.length} ta to‘lov CSV faylga eksport qilindi`);
  };

  return <div className="sales-ops-page">
    <PageHeader eyebrow="KASSA VA TRANZAKSIYALAR" title="To‘lovlar" description="Boshlang‘ich va oylik tushumlarni qabul qiling, kvitansiyalarni shakllantiring.">
      <button className="sales-ops-button sales-ops-button-secondary" onClick={exportPayments}><ArrowDownToLine size={17} />CSV eksport</button>
      <button className="sales-ops-button sales-ops-button-primary" onClick={() => setModal({ type: 'new' })}><Plus size={17} />To‘lov qabul qilish</button>
    </PageHeader>
    <SampleNotice />
    <StatsGrid items={[
      { icon: WalletCards, label: 'Jami qabul qilingan', value: formatCompactMoney(total), detail: `${accepted.length} ta tasdiqlangan tranzaksiya`, tone: 'green' },
      { icon: CalendarDays, label: 'Joriy oy tushumi', value: formatCompactMoney(monthTotal), detail: 'Faqat qabul qilingan to‘lovlar', tone: 'blue' },
      { icon: Banknote, label: 'Bugungi tushum', value: formatCompactMoney(todayTotal), detail: `${accepted.filter((payment) => payment.date === todayLocal()).length} ta to‘lov qayd etilgan`, tone: 'gold' },
      { icon: Clock3, label: 'Kutilayotgan', value: formatCompactMoney(pending), detail: 'Bank tasdig‘i kutilayotgan summa', tone: 'purple' },
    ]} />
    <section className="sales-ops-panel">
      <div className="sales-ops-panel-title"><div><h2>To‘lovlar jadvali</h2><p>Tranzaksiya, hujjat raqami va kvitansiyalar tarixi</p></div><span className="sales-ops-count">{filtered.length} / {payments.length}</span></div>
      <div className="sales-ops-filters sales-ops-filters-payments">
        <SearchControl value={query} onChange={setQuery} placeholder="To‘lov, mijoz, shartnoma..." />
        <SelectControl value={period} onChange={setPeriod} label="To‘lov sanasi" icon={CalendarDays}>{['Barcha sanalar', 'Bugun', 'Joriy oy', 'Oxirgi 7 kun'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        <SelectControl value={method} onChange={setMethod} label="To‘lov usuli" icon={CreditCard}><option>Barcha usullar</option>{['Naqd', 'Bank o‘tkazmasi', 'Plastik karta'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        <SelectControl value={status} onChange={setStatus} label="To‘lov holati"><option>Barcha holatlar</option>{['Qabul qilindi', 'Kutilmoqda', 'Qaytarildi'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        {(query || method !== 'Barcha usullar' || status !== 'Barcha holatlar' || period !== 'Barcha sanalar') && <FilterReset onClick={reset} />}
      </div>
      <div className="sales-ops-table-scroll"><table className="sales-ops-table sales-ops-table-payments"><thead><tr><th>To‘lov / sana</th><th>Mijoz / shartnoma</th><th>Xonadon</th><th>To‘lov turi</th><th>Usul / hujjat</th><th className="sales-ops-align-right">Summa</th><th>Holat</th><th><span className="so-sr-only">Kvitansiya</span></th></tr></thead><tbody>{filtered.map((payment, index) => <tr key={payment.id}>
        <td><div className="sales-ops-two-line"><strong>{payment.id}</strong><span>{formatDate(payment.date)}</span></div></td>
        <td><CustomerCell name={payment.customer} subtitle={payment.contract} index={index} /></td>
        <td><ApartmentLabel id={payment.apartment} /></td>
        <td>{payment.type}</td>
        <td><div className="sales-ops-two-line"><strong>{payment.method}</strong><span>{payment.document || 'Hujjat kiritilmagan'}</span></div></td>
        <td className="sales-ops-align-right"><strong className="sales-ops-money">{formatMoney(payment.amount)}</strong></td>
        <td><StatusBadge status={payment.status} /></td>
        <td>{payment.status === 'Qabul qilindi' ? <button className="so-row-button" onClick={() => setModal({ type: 'receipt', payment })} aria-label={`${payment.id} kvitansiyasini ko‘rish`}><ReceiptText size={17} /></button> : <span className="sales-ops-muted">—</span>}</td>
      </tr>)}</tbody></table>{!filtered.length && <EmptyState onReset={reset} />}</div>
      <TableFooter count={filtered.length} label="to‘lov" />
    </section>
    {modal?.type === 'new' && <PaymentFormModal contracts={contracts} payments={payments} onClose={() => setModal(null)} onSave={acceptPayment} />}
    {modal?.type === 'receipt' && <ReceiptModal payment={modal.payment} onClose={() => setModal(null)} showToast={showToast} />}
  </div>;
}

function PaymentFormModal({ contracts, payments, onClose, onSave }) {
  const availableContracts = contracts.filter((contract) => !['Yakunlangan', 'Bekor qilingan'].includes(contract.status));
  const referenceContract = availableContracts.find((contract) => contract.apartment === 'TS-1A4-16') || availableContracts[0];
  const referenceApartment = apartmentOptions.find((item) => item.id === referenceContract?.apartment);
  const [form, setForm] = useState({ contract: referenceContract?.id || '', amount: String(referenceApartment?.monthlyPayment || ''), date: todayLocal(), method: 'Bank o‘tkazmasi', type: 'Oylik to‘lov', document: '' });
  const [errors, setErrors] = useState({});
  const contract = contracts.find((item) => item.id === form.contract);
  const apartment = apartmentOptions.find((item) => item.id === contract?.apartment);
  const remaining = Math.max(0, (apartment?.price || 0) - (contract?.totalPaid || 0));
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };
  const selectContract = (id) => {
    const nextContract = contracts.find((item) => item.id === id);
    const nextApartment = apartmentOptions.find((item) => item.id === nextContract?.apartment);
    setForm((current) => ({ ...current, contract: id, amount: String(nextApartment?.monthlyPayment || '') }));
    setErrors((current) => ({ ...current, contract: '', amount: '' }));
  };
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!contract) nextErrors.contract = 'Faol shartnomani tanlang.';
    if (!Number(form.amount) || Number(form.amount) <= 0) nextErrors.amount = 'To‘lov summasi 0 dan katta bo‘lsin.';
    else if (Number(form.amount) > remaining) nextErrors.amount = `Summa qolgan ${formatMoney(remaining)} dan oshmasin.`;
    if (!form.date || dayDifference(form.date, todayLocal()) < 0) nextErrors.date = 'To‘lov sanasi kelayotgan sana bo‘lishi mumkin emas.';
    if (form.document.trim().length < 3) nextErrors.document = 'Kassa yoki bank hujjati raqamini kiriting.';
    else if (payments.some((payment) => payment.document.toLowerCase() === form.document.trim().toLowerCase())) nextErrors.document = 'Bu hujjat raqami allaqachon qayd etilgan.';
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onSave({ ...form, document: form.document.trim() });
  };
  return <Modal title="To‘lov qabul qilish" subtitle="Shartnoma bo‘yicha tushumni qayd eting va kvitansiya oling." onClose={onClose} wide><form onSubmit={submit} noValidate><div className="so-modal-body so-form-grid">
    <Field label="Shartnoma / mijoz *" error={errors.contract} full><select autoFocus value={form.contract} onChange={(event) => selectContract(event.target.value)}>{availableContracts.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.customer} · {item.apartment}</option>)}</select></Field>
    <div className="so-selected-contract so-field-full"><div><ApartmentLabel id={contract?.apartment || ''} /><span>{contract?.customer}</span></div><div><span>Shartnoma qoldig‘i</span><strong>{formatMoney(remaining)}</strong></div></div>
    <Field label="To‘lov summasi, so‘m *" error={errors.amount}><input type="number" min="1" max={remaining} step="1000" value={form.amount} onChange={(event) => update('amount', event.target.value)} aria-invalid={Boolean(errors.amount)} /></Field>
    <Field label="To‘lov sanasi *" error={errors.date}><input type="date" max={todayLocal()} value={form.date} onChange={(event) => update('date', event.target.value)} aria-invalid={Boolean(errors.date)} /></Field>
    <Field label="To‘lov turi"><select value={form.type} onChange={(event) => update('type', event.target.value)}>{['Oylik to‘lov', 'Boshlang‘ich to‘lov', 'Qisman to‘lov', 'Yakuniy to‘lov'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="To‘lov usuli"><select value={form.method} onChange={(event) => update('method', event.target.value)}>{['Bank o‘tkazmasi', 'Naqd', 'Plastik karta'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Bank / kassa hujjati raqami *" error={errors.document} full><input value={form.document} onChange={(event) => update('document', event.target.value)} placeholder="Masalan, BO-1225-17" aria-invalid={Boolean(errors.document)} /></Field>
    <div className="so-payment-preview so-field-full"><span><ReceiptText size={19} />Kvitansiyaga yoziladigan summa</span><strong>{formatMoney(form.amount)}</strong><small>{form.type} · {form.method}</small></div>
  </div><ModalFooter><button type="button" className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Bekor qilish</button><button className="sales-ops-button sales-ops-button-primary" type="submit" disabled={!availableContracts.length}><Check size={17} />To‘lovni tasdiqlash</button></ModalFooter></form></Modal>;
}

function ReceiptModal({ payment, onClose, showToast }) {
  const handleDownload = () => {
    downloadReceipt(payment);
    notify(showToast, `${payment.id} kvitansiyasi HTML formatda yuklab olindi`);
  };
  return <Modal title="To‘lov kvitansiyasi" subtitle="Qabul qilingan to‘lovning elektron tasdiqnomasi" onClose={onClose} className="so-receipt-modal"><div className="so-modal-body"><div className="so-receipt">
    <div className="so-receipt-brand"><span><Home size={21} /></span><div><strong>TOVOQSOY</strong><small>RESIDENCE · SOTUV OFISI</small></div><CheckCircle2 size={25} /></div>
    <div className="so-receipt-title"><span>TO‘LOV QABUL QILINDI</span><strong>{formatMoney(payment.amount)}</strong><small>{payment.id} · {formatDate(payment.date)}</small></div>
    <div className="so-receipt-rows"><div><span>Mijoz</span><strong>{payment.customer}</strong></div><div><span>Telefon</span><strong>{payment.phone}</strong></div><div><span>Xonadon</span><strong>{payment.apartment}</strong></div><div><span>Shartnoma</span><strong>{payment.contract}</strong></div><div><span>To‘lov turi</span><strong>{payment.type}</strong></div><div><span>To‘lov usuli</span><strong>{payment.method}</strong></div><div><span>Hujjat raqami</span><strong>{payment.document || '—'}</strong></div></div>
    <div className="so-receipt-manager"><span>Mas’ul menejer</span><strong>{payment.manager}</strong><a href={`tel:${salesManager.phone.replace(/\s/g, '')}`}>{salesManager.phone}</a></div>
    <div className="so-receipt-foot"><CheckCircle2 size={15} /><span>To‘lov tizimda qayd etildi. Yuklab olingan HTML kvitansiyani ochganda chop etish oynasi ham chiqadi.</span></div>
  </div></div><ModalFooter><button className="sales-ops-button sales-ops-button-secondary" onClick={onClose}>Yopish</button><button className="sales-ops-button sales-ops-button-primary" onClick={handleDownload}><ArrowDownToLine size={17} />Kvitansiyani yuklab olish</button></ModalFooter></Modal>;
}

function getDebtInfo(debt) {
  const daysLate = dayDifference(debt.nextPaymentDate, todayLocal());
  if (daysLate > 0) return { daysLate, label: `${daysLate} kun kechikkan`, tone: daysLate > 30 ? 'danger' : 'warning', group: daysLate > 30 ? '30 kundan ortiq' : daysLate > 7 ? '8–30 kun' : '1–7 kun' };
  if (daysLate === 0) return { daysLate, label: 'Bugun to‘lov', tone: 'warning', group: 'Bugun' };
  return { daysLate, label: `${Math.abs(daysLate)} kun qoldi`, tone: 'info', group: 'Yaqin to‘lovlar' };
}

export function DebtsPage({ showToast }) {
  const [debts, setDebts] = useOperationsCollection(CRM_STORAGE_KEYS.debts, initialSalesDebts);
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState('Barcha qarzdorliklar');
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return debts.filter((debt) => {
      const info = getDebtInfo(debt);
      const matchesQuery = !normalized || `${debt.customer} ${debt.phone} ${debt.contract} ${debt.apartment}`.toLowerCase().includes(normalized);
      const matchesPeriod = period === 'Barcha qarzdorliklar'
        || (period === 'Kechikkan' && info.daysLate > 0)
        || (!['Kechikkan'].includes(period) && info.group === period);
      return matchesQuery && matchesPeriod;
    }).sort((a, b) => getDebtInfo(b).daysLate - getDebtInfo(a).daysLate);
  }, [debts, query, period]);

  const selected = debts.find((debt) => debt.id === selectedId);
  const overdue = debts.filter((debt) => getDebtInfo(debt).daysLate > 0);
  const overdueTotal = overdue.reduce((sum, debt) => sum + debt.overdueAmount, 0);
  const dueToday = debts.filter((debt) => getDebtInfo(debt).daysLate === 0).reduce((sum, debt) => sum + debt.overdueAmount, 0);
  const upcoming = debts.filter((debt) => getDebtInfo(debt).daysLate < 0 && getDebtInfo(debt).daysLate >= -7).reduce((sum, debt) => sum + debt.overdueAmount, 0);

  const recordReminder = (id, closeAfter = true) => {
    setDebts((current) => current.map((debt) => debt.id === id ? { ...debt, lastReminderAt: todayLocal(), reminderCount: debt.reminderCount + 1 } : debt));
    if (closeAfter) setSelectedId(null);
  };

  const exportDebts = () => {
    downloadCsv('tovoqsoy-qarzdorlik', [
      { label: 'Mijoz', value: (row) => row.customer },
      { label: 'Telefon', value: (row) => row.phone },
      { label: 'Shartnoma', value: (row) => row.contract },
      { label: 'Xonadon', value: (row) => row.apartment },
      { label: 'Keyingi to‘lov sanasi', value: (row) => row.nextPaymentDate },
      { label: 'Kechikkan kunlar', value: (row) => Math.max(0, getDebtInfo(row).daysLate) },
      { label: 'Joriy qarzdorlik, so‘m', value: (row) => row.overdueAmount },
      { label: 'Oylik to‘lov, so‘m', value: (row) => row.monthlyPayment },
      { label: 'Umumiy qoldiq, so‘m', value: (row) => row.remainingDebt },
      { label: 'So‘nggi eslatma', value: (row) => row.lastReminderAt },
      { label: 'Eslatmalar soni', value: (row) => row.reminderCount },
    ], filtered);
    notify(showToast, `${filtered.length} ta yozuv CSV faylga eksport qilindi`);
  };

  return <div className="sales-ops-page">
    <PageHeader eyebrow="QARZDORLIKNI NAZORAT QILISH" title="Qarzdorlar va eslatmalar" description="Kechikkan kunlar, keyingi to‘lov va mijoz bilan aloqa tarixini kuzating.">
      <button className="sales-ops-button sales-ops-button-secondary" onClick={exportDebts}><ArrowDownToLine size={17} />CSV eksport</button>
    </PageHeader>
    <SampleNotice />
    <StatsGrid items={[
      { icon: CircleDollarSign, label: 'Kechikkan qarzdorlik', value: formatCompactMoney(overdueTotal), detail: `${overdue.length} ta shartnoma bo‘yicha`, tone: 'red' },
      { icon: BellRing, label: '30 kundan ortiq', value: overdue.filter((debt) => getDebtInfo(debt).daysLate > 30).length, detail: 'Ustuvor aloqa talab qilinadi', tone: 'gold' },
      { icon: CalendarClock, label: 'Bugungi to‘lov', value: formatCompactMoney(dueToday), detail: 'Muddati bugun tugaydi', tone: 'blue' },
      { icon: CalendarDays, label: 'Yaqin 7 kun', value: formatCompactMoney(upcoming), detail: 'Oldindan eslatma uchun', tone: 'green' },
    ]} />
    <section className="sales-ops-panel">
      <div className="sales-ops-panel-title"><div><h2>Qarzdorlik jadvali</h2><p>Eng ko‘p kechikkan shartnomalar ro‘yxat boshida</p></div><span className="sales-ops-count">{filtered.length} / {debts.length}</span></div>
      <div className="sales-ops-filters">
        <SearchControl value={query} onChange={setQuery} placeholder="Mijoz, telefon, shartnoma..." />
        <SelectControl value={period} onChange={setPeriod} label="Qarzdorlik muddati" icon={CalendarClock}><option>Barcha qarzdorliklar</option>{['Kechikkan', '1–7 kun', '8–30 kun', '30 kundan ortiq', 'Bugun', 'Yaqin to‘lovlar'].map((item) => <option key={item}>{item}</option>)}</SelectControl>
        {(query || period !== 'Barcha qarzdorliklar') && <FilterReset onClick={() => { setQuery(''); setPeriod('Barcha qarzdorliklar'); }} />}
      </div>
      <div className="sales-ops-table-scroll"><table className="sales-ops-table sales-ops-table-debts"><thead><tr><th>Mijoz / shartnoma</th><th>Xonadon</th><th>Keyingi to‘lov</th><th className="sales-ops-align-right">Oylik to‘lov</th><th className="sales-ops-align-right">Joriy qarzdorlik</th><th>Holat</th><th>So‘nggi eslatma</th><th><span className="so-sr-only">Amallar</span></th></tr></thead><tbody>{filtered.map((debt, index) => {
        const info = getDebtInfo(debt);
        return <tr key={debt.id}>
          <td><CustomerCell name={debt.customer} subtitle={`${debt.contract} · ${debt.phone}`} index={index} /></td>
          <td><ApartmentLabel id={debt.apartment} /></td>
          <td><div className="sales-ops-two-line"><strong>{formatDate(debt.nextPaymentDate)}</strong><span>Umumiy qoldiq: {formatCompactMoney(debt.remainingDebt)}</span></div></td>
          <td className="sales-ops-align-right"><strong>{formatMoney(debt.monthlyPayment)}</strong></td>
          <td className="sales-ops-align-right"><strong className={info.daysLate >= 0 ? 'sales-ops-amount-due' : 'sales-ops-money'}>{formatMoney(debt.overdueAmount)}</strong></td>
          <td><StatusBadge status={info.label} tone={info.tone} /></td>
          <td><div className="sales-ops-two-line"><strong>{debt.lastReminderAt ? formatDate(debt.lastReminderAt, false) : 'Yuborilmagan'}</strong><span>{debt.reminderCount ? `${debt.reminderCount} marta tayyorlangan` : 'Aloqa qaydi yo‘q'}</span></div></td>
          <td><button className="sales-ops-button sales-ops-button-small" onClick={() => setSelectedId(debt.id)}><BellRing size={15} />Eslatma</button></td>
        </tr>;
      })}</tbody></table>{!filtered.length && <EmptyState onReset={() => { setQuery(''); setPeriod('Barcha qarzdorliklar'); }} />}</div>
      <TableFooter count={filtered.length} label="yozuv" />
    </section>
    {selected && <ReminderModal key={selected.id} debt={selected} onClose={() => setSelectedId(null)} onRecorded={recordReminder} showToast={showToast} />}
  </div>;
}

function ReminderModal({ debt, onClose, onRecorded, showToast }) {
  const info = getDebtInfo(debt);
  const timingText = info.daysLate > 0 ? `${info.daysLate} kun kechikkan` : info.daysLate === 0 ? 'muddati bugun tugaydigan' : `muddati ${formatDate(debt.nextPaymentDate)} bo‘lgan`;
  const [message, setMessage] = useState(`Assalomu alaykum, ${debt.customer}! TOVOQSOY Residence sotuv bo‘limi ${debt.apartment} xonadoni bo‘yicha ${formatMoney(debt.overdueAmount)} to‘lovni eslatadi: ${timingText}. Savollar bo‘yicha menejer Firuza Risqoliyeva: +998 78 555 50 20.`);
  const [error, setError] = useState('');
  const [copyError, setCopyError] = useState('');
  const phone = debt.phone.replace(/[^+\d]/g, '');
  const smsHref = `sms:${phone}?body=${encodeURIComponent(message.trim())}`;

  const openSms = (event) => {
    if (message.trim().length < 20) {
      event.preventDefault();
      setError('Eslatma matni kamida 20 ta belgidan iborat bo‘lsin.');
      return;
    }
    onRecorded(debt.id, true);
    notify(showToast, 'SMS matni tayyorlandi. Yuborish telefon ilovasida tasdiqlanadi.');
  };

  const copyMessage = async () => {
    if (message.trim().length < 20) {
      setError('Eslatma matni kamida 20 ta belgidan iborat bo‘lsin.');
      return;
    }
    const copied = await copyText(message.trim());
    if (!copied) {
      setCopyError('Nusxalash imkoni bo‘lmadi. Matnni qo‘lda belgilab nusxalang.');
      return;
    }
    setCopyError('');
    onRecorded(debt.id, false);
    notify(showToast, 'Eslatma matni nusxalandi va aloqa tarixi saqlandi');
  };

  return <Modal title="To‘lov eslatmasi" subtitle={`${debt.customer} · ${debt.apartment}`} onClose={onClose}><div className="so-modal-body">
    <div className="so-reminder-summary"><span className={`sales-ops-stat-icon sales-ops-tone-${info.daysLate > 0 ? 'red' : 'gold'}`}><BellRing size={21} /></span><div><StatusBadge status={info.label} tone={info.tone} /><strong>{formatMoney(debt.overdueAmount)}</strong><small>To‘lov sanasi: {formatDate(debt.nextPaymentDate)}</small></div></div>
    <div className="so-detail-grid so-reminder-details"><div><span>Qarzdorlik</span><strong>{formatMoney(debt.overdueAmount)}</strong></div><div><span>Telefon</span><a href={`tel:${phone}`}>{debt.phone}</a></div></div>
    <Field label="SMS matni *" error={error} hint={`${message.length} belgi · Yuborishdan oldin matnni tahrirlashingiz mumkin`} full><textarea className="so-reminder-textarea" rows="7" value={message} onChange={(event) => { setMessage(event.target.value); setError(''); setCopyError(''); }} aria-invalid={Boolean(error)} /></Field>
    <div className="so-sms-notice"><MessageSquareText size={17} /><p>“SMS ilovasida ochish” tugmasi tayyor matn bilan qurilmadagi SMS ilovasiga o‘tadi. CRM yuborilgan deb ko‘rsatmaydi; yakuniy yuborish siz tomoningizdan tasdiqlanadi.</p></div>
    {copyError && <p className="so-form-error" role="alert">{copyError}</p>}
  </div><ModalFooter><button className="sales-ops-button sales-ops-button-secondary" onClick={copyMessage}><Copy size={16} />Matnni nusxalash</button><span className="so-modal-footer-spacer" /><a className="sales-ops-button sales-ops-button-primary" href={smsHref} onClick={openSms}><Send size={16} />SMS ilovasida ochish</a></ModalFooter></Modal>;
}
