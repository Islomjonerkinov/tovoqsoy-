import { Component, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  Building2,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  FileText,
  HandCoins,
  Home,
  LayoutDashboard,
  LifeBuoy,
  Laptop,
  Menu,
  Moon,
  Phone,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Sun,
  Target,
  UsersRound,
  WalletCards,
  X,
} from 'lucide-react';
import { SalesDashboard, LeadsPage } from './components/sales/SalesCore';
import {
  ContractsPage,
  DebtsPage,
  SalesBookingsPage,
  SalesCustomersPage,
  SalesPaymentsPage,
} from './components/sales/SalesOperations';
import { SalesReportsPage } from './components/sales/SalesReports';
import Showroom from './components/Showroom';
import DemoPage from './components/DemoPage';
import { assetUrl } from './utils/assets';
import apartments from './data/chessApartments';
import { APARTMENT_STATUSES, SALES_MANAGER } from './data/apartments';
import { clients as initialClients, leads as initialLeads } from './data/salesData';
import { initialSalesCustomers } from './data/salesOperationsData';

const navigation = [
  {
    label: 'REJA',
    items: [
      { id: 'dashboard', label: 'Reja-Maqsad', icon: LayoutDashboard },
      { id: 'leads', label: 'Lidlar', icon: Target },
      { id: 'customers', label: 'Mijozlar', icon: UsersRound },
    ],
  },
  {
    label: 'SOTUV',
    items: [
      { id: 'demo', label: 'Showroom', icon: Presentation, badge: '3D' },
      { id: 'showroom', label: 'Xonadonlar', icon: Building2 },
      { id: 'bookings', label: 'Bronlar', icon: CalendarCheck },
      { id: 'contracts', label: 'Shartnomalar', icon: FileText },
    ],
  },
  {
    label: 'MOLIYA',
    items: [
      { id: 'payments', label: 'To‘lovlar', icon: WalletCards },
      { id: 'debts', label: 'Qarzdorlar', icon: HandCoins },
    ],
  },
  {
    label: 'BOSHQARUV',
    items: [
      { id: 'reports', label: 'Hisobotlar', icon: BarChart3 },
    ],
  },
];

const pageTitles = {
  showroom: 'Xonadonlar',
  dashboard: 'Reja-Maqsad',
  leads: 'Lidlar',
  customers: 'Mijozlar',
  bookings: 'Bronlar',
  contracts: 'Shartnomalar',
  payments: 'To‘lovlar',
  debts: 'Qarzdorlar',
  reports: 'Hisobotlar',
  demo: 'Showroom',
};

const pageIds = new Set(Object.keys(pageTitles));
const presentationPages = new Set(['showroom', 'demo']);
const clientDirectory = [
  ...initialSalesCustomers.map((customer) => ({
    ...customer,
    status: customer.stage,
    apartmentId: customer.apartment,
  })),
  ...initialClients.filter((client) => !initialSalesCustomers.some((customer) => customer.name === client.name)),
];

const notifications = [
  {
    id: 'booking-deadline',
    title: 'Bron muddati yaqinlashdi',
    text: 'Sardor Nazarovning TS-2B7-08 broni bugun tugaydi.',
    time: 'Bugun · 09:30',
    page: 'bookings',
    icon: CalendarCheck,
    tone: 'gold',
  },
  {
    id: 'payment-received',
    title: 'To‘lov qabul qilindi',
    text: 'Madina Karimova uchun 7 937 000 so‘m qayd etildi.',
    time: 'Bugun · 10:15',
    page: 'payments',
    icon: WalletCards,
    tone: 'green',
  },
  {
    id: 'debt-reminder',
    title: 'Qarzdorlik bo‘yicha aloqa',
    text: 'Kechikkan to‘lovlar uchun qayta aloqa ro‘yxati tayyor.',
    time: 'Bugun · 11:00',
    page: 'debts',
    icon: HandCoins,
    tone: 'red',
  },
];

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('TOVOQSOY interfeys xatosi:', error, errorInfo);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="shell-error-boundary" role="alert">
          <section className="shell-error-card" aria-labelledby="shell-error-title">
            <span className="shell-error-icon"><AlertTriangle size={25} /></span>
            <span className="shell-error-eyebrow">TOVOQSOY RESIDENCE</span>
            <h1 id="shell-error-title">Sahifani ko‘rsatib bo‘lmadi</h1>
            <p>Kutilmagan xato yuz berdi. Sahifani qayta yuklab, qaytadan urinib ko‘ring.</p>
            {this.state.error.message && <code>{this.state.error.message}</code>}
            <button type="button" className="shell-primary-button" onClick={() => window.location.reload()}><RotateCcw size={17} />Qayta yuklash</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

function getPageFromLocation() {
  if (typeof window === 'undefined') return 'dashboard';
  const page = window.location.hash.replace(/^#\/?/, '');
  return pageIds.has(page) ? page : 'dashboard';
}

function normalizeSearch(value) {
  return String(value ?? '').toLocaleLowerCase('uz-UZ');
}

function matchesQuery(query, values) {
  return normalizeSearch(values.filter(Boolean).join(' ')).includes(query);
}

function isSearchableStoredLead(lead) {
  return lead !== null && typeof lead === 'object' && !Array.isArray(lead)
    && ['id', 'name', 'phone', 'interest', 'owner', 'stage'].every((field) => typeof lead[field] === 'string');
}

function readStoredLeads() {
  try {
    const stored = JSON.parse(window.localStorage.getItem('tovoqsoy.sales.leads.v1'));
    return Array.isArray(stored) && stored.every(isSearchableStoredLead) ? stored : initialLeads;
  } catch {
    return initialLeads;
  }
}

function formatArea(value) {
  return Number.isFinite(value) ? Number(value).toFixed(1).replace('.', ',') : '—';
}

function ShellDialog({ eyebrow, title, onClose, children, compact = false }) {
  const titleId = useId();
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    const focusableSelector = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';
    const firstTarget = dialog?.querySelector('[data-autofocus]') || dialog?.querySelector(focusableSelector);
    firstTarget?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = [...dialog.querySelectorAll(focusableSelector)];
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

  return (
    <div className="shell-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`shell-dialog ${compact ? 'shell-dialog--compact' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef}>
        <header className="shell-dialog-header">
          <div><span>{eyebrow}</span><h2 id={titleId}>{title}</h2></div>
          <button type="button" className="shell-icon-button" onClick={onClose} aria-label="Oynani yopish"><X size={19} /></button>
        </header>
        <div className="shell-dialog-body">{children}</div>
      </section>
    </div>
  );
}

function AppContent() {
  const [activePage, setActivePage] = useState(getPageFromLocation);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const [focusMode, setFocusMode] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const mobileSearchButtonRef = useRef(null);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000);
  }, []);

  const closeModal = useCallback(() => setModal(null), []);
  const toggleFocus = useCallback(() => setFocusMode((current) => !current), []);

  const navigate = useCallback((page) => {
    if (!pageIds.has(page)) return;
    const nextHash = `#/${page}`;
    if (window.location.hash !== nextHash) window.history.pushState(null, '', nextHash);
    setActivePage(page);
    setFocusMode(false);
    setMobileOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
    setNotificationsOpen(false);
    setProfileOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openPresentation = useCallback((apartment) => {
    navigate('demo');
    if (apartment?.id) showToast(`${apartment.id} uchun 3D uchastka ochildi`);
  }, [navigate, showToast]);

  const openShowroom = useCallback((blockId) => {
    navigate('showroom');
    const blockNumber = String(blockId ?? '').match(/\d+/)?.[0] || String(blockId ?? '');
    showToast(blockNumber
      ? `${blockNumber}-blok tanlandi. Umumiy xonadonlar ro‘yxati ochildi; blok filtri qo‘llanmadi.`
      : 'Umumiy xonadonlar ro‘yxati ochildi.');
  }, [navigate, showToast]);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3f5f2' : '#0d0f0e');
    try {
      window.localStorage.setItem('tovoqsoy.ui.theme', theme);
    } catch {
      // Theme still works when persistent storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    document.title = `${pageTitles[activePage]} — TOVOQSOY Residence`;
  }, [activePage]);

  useEffect(() => {
    const handleLocationChange = () => {
      setActivePage(getPageFromLocation());
      setFocusMode(false);
      setMobileOpen(false);
      setSearchOpen(false);
      setSearchQuery('');
      setNotificationsOpen(false);
      setProfileOpen(false);
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  useEffect(() => {
    const handleShortcut = (event) => {
      const activeElement = document.activeElement;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement?.tagName) || activeElement?.isContentEditable;
      if ((event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) && !isTyping && !focusMode) {
        event.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, [focusMode]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!searchWrapRef.current?.contains(event.target) && !mobileSearchButtonRef.current?.contains(event.target)) setSearchOpen(false);
      if (!notificationRef.current?.contains(event.target)) setNotificationsOpen(false);
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (searchOpen && window.matchMedia('(max-width: 760px)').matches) searchInputRef.current?.focus();
  }, [searchOpen]);

  const searchGroups = useMemo(() => {
    const query = normalizeSearch(searchQuery.trim());
    if (query.length < 2) return [];

    const matchingLeads = readStoredLeads().filter((lead) => matchesQuery(query, [lead.name, lead.phone, lead.id, lead.interest, lead.owner, lead.stage]));
    const matchingClients = clientDirectory.filter((client) => matchesQuery(query, [client.name, client.phone, client.id, client.apartmentId, client.contractId, client.owner, client.status]));
    const matchingApartments = apartments.filter((apartment) => matchesQuery(query, [
      apartment.id,
      apartment.section,
      `${apartment.section} bino`,
      apartment.floor,
      `${apartment.floor}-qavat`,
      apartment.rooms,
      `${apartment.rooms} xonali`,
      APARTMENT_STATUSES[apartment.status]?.label,
    ]));

    return [
      {
        id: 'leads',
        label: 'Lidlar',
        icon: Target,
        total: matchingLeads.length,
        items: matchingLeads.slice(0, 4).map((lead) => ({
          id: `lead-${lead.id}`,
          title: lead.name,
          subtitle: `${lead.id} · ${lead.phone} · ${lead.interest}`,
          meta: lead.stage,
          page: 'leads',
        })),
      },
      {
        id: 'customers',
        label: 'Mijozlar',
        icon: UsersRound,
        total: matchingClients.length,
        items: matchingClients.slice(0, 4).map((client) => ({
          id: `client-${client.id}`,
          title: client.name,
          subtitle: `${client.id} · ${client.phone}${client.apartmentId ? ` · ${client.apartmentId}` : ''}`,
          meta: client.status || client.stage || 'Mijoz',
          page: 'customers',
        })),
      },
      {
        id: 'apartments',
        label: 'Xonadonlar',
        icon: Building2,
        total: matchingApartments.length,
        items: matchingApartments.slice(0, 5).map((apartment) => ({
          id: `apartment-${apartment.id}`,
          title: apartment.id,
          subtitle: `${apartment.section} bino · ${apartment.floor}-qavat · ${apartment.rooms} xonali · ${formatArea(apartment.area)} m²`,
          meta: APARTMENT_STATUSES[apartment.status]?.label,
          page: 'showroom',
        })),
      },
    ].filter((group) => group.items.length);
  }, [searchQuery, activePage]);

  const searchResultCount = searchGroups.reduce((sum, group) => sum + group.total, 0);
  const hasSearchQuery = searchQuery.trim().length >= 2;
  const isPresentationPage = presentationPages.has(activePage);
  const isDemoPage = activePage === 'demo';
  const ctaTarget = isDemoPage ? 'leads' : 'demo';
  const ctaLabel = isDemoPage ? 'Xonadon sotish' : 'Showroom';

  const chooseSearchResult = (result) => {
    navigate(result.page);
    if (result.page === 'showroom') showToast(`${result.title} · Xonadonlar bo‘limi ochildi`);
  };

  const chooseNotification = (notification) => {
    setNotificationsRead(true);
    navigate(notification.page);
  };

  const resetSamples = () => {
    try {
      const projectKeys = [];
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key?.startsWith('tovoqsoy.') || key?.startsWith('tovoqsoy-')) projectKeys.push(key);
      }
      projectKeys.forEach((key) => window.localStorage.removeItem(key));
      window.location.reload();
    } catch {
      setModal(null);
      showToast('Namuna ma’lumotlarini tiklab bo‘lmadi. Brauzer ruxsatlarini tekshiring.');
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'showroom':
        return <Showroom showToast={showToast} focus={focusMode} onToggleFocus={toggleFocus} onOpenPresentation={openPresentation} />;
      case 'leads':
        return <LeadsPage showToast={showToast} />;
      case 'customers':
        return <SalesCustomersPage showToast={showToast} />;
      case 'bookings':
        return <SalesBookingsPage showToast={showToast} />;
      case 'contracts':
        return <ContractsPage showToast={showToast} />;
      case 'payments':
        return <SalesPaymentsPage showToast={showToast} />;
      case 'debts':
        return <DebtsPage showToast={showToast} />;
      case 'reports':
        return <SalesReportsPage showToast={showToast} />;
      case 'demo':
        return <DemoPage showToast={showToast} focus={focusMode} onToggleFocus={toggleFocus} onOpenShowroom={openShowroom} />;
      default:
        return <SalesDashboard onNavigate={navigate} showToast={showToast} />;
    }
  };

  return (
    <div className={`app-shell ${mobileOpen ? 'shell-mobile-nav-open' : ''} ${searchOpen ? 'shell-search-open' : ''} ${focusMode ? 'shell-focus-mode' : ''}`}>
      {mobileOpen && !focusMode && <button type="button" className="shell-mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="Menyuni yopish" />}

      <aside className="shell-sidebar">
        <button type="button" className="shell-brand" onClick={() => navigate('dashboard')} aria-label="TOVOQSOY Residence Reja-Maqsad sahifasi">
          <img src={assetUrl('/images/residence-logo.png')} alt="TOVOQSOY" />
          <span><strong>RESIDENCE</strong><small>SOTUV CRM</small></span>
        </button>

        <nav className="shell-sidebar-nav" aria-label="Asosiy menyu">
          {navigation.map((group) => (
            <div className="shell-nav-group" key={group.label}>
              <span className="shell-nav-group-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`shell-nav-item ${activePage === item.id ? 'is-active' : ''}`}
                    onClick={() => navigate(item.id)}
                    aria-current={activePage === item.id ? 'page' : undefined}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.badge && <small>{item.badge}</small>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shell-sidebar-bottom">
          <button type="button" className="shell-help-button" onClick={() => setModal('help')}>
            <span className="shell-help-icon"><LifeBuoy size={17} /></span>
            <span><strong>Yordam markazi</strong><small>CRM bo‘yicha qo‘llanma</small></span>
            <ArrowRight size={14} />
          </button>
          <div className="shell-profile-wrap" ref={profileRef}>
            <button type="button" className="shell-profile" onClick={() => setProfileOpen((current) => !current)} aria-expanded={profileOpen} aria-haspopup="menu">
              <span className="shell-profile-avatar">FR</span>
              <span><strong>{SALES_MANAGER.name}</strong><small>Sotuv menejeri</small></span>
              <ChevronDown size={15} />
            </button>
            {profileOpen && (
              <div className="shell-profile-menu" role="menu">
                <button type="button" role="menuitem" onClick={() => { setModal('help'); setProfileOpen(false); }}><CircleHelp size={16} />Yordam va qo‘llanma</button>
                <button type="button" role="menuitem" className="is-danger" onClick={() => { setModal('reset'); setProfileOpen(false); }}><RotateCcw size={16} />Namuna ma’lumotlarini tiklash</button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="shell-main">
        <header className="shell-topbar">
          <div className="shell-topbar-left">
            <button type="button" className="shell-mobile-menu shell-icon-button" onClick={() => setMobileOpen(true)} aria-label="Menyuni ochish"><Menu size={21} /></button>
            <button
              type="button"
              className="shell-icon-button shell-back-button"
              onClick={() => window.history.length > 1 ? window.history.back() : navigate('dashboard')}
              aria-label="Orqaga qaytish"
              title="Orqaga"
            ><ArrowLeft size={19} /></button>
            <div className="shell-breadcrumb"><span>Sotuv CRM</span><b>/</b><strong>{pageTitles[activePage]}</strong></div>
            <button
              type="button"
              className="shell-icon-button shell-theme-toggle shell-theme-toggle--left"
              onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Light rejimni yoqish' : 'Dark rejimni yoqish'}
              aria-pressed={theme === 'light'}
              title={theme === 'dark' ? 'Light rejim' : 'Dark rejim'}
            >{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          </div>

          <div className="shell-topbar-actions">
            <button
              type="button"
              ref={mobileSearchButtonRef}
              className="shell-icon-button shell-mobile-search"
              onClick={() => setSearchOpen((current) => !current)}
              aria-label="Umumiy qidiruvni ochish"
              aria-expanded={searchOpen}
            ><Search size={19} /></button>

            <div className="shell-search-wrap" ref={searchWrapRef} role="search">
              <div className="shell-global-search">
                <Search size={17} />
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }}
                  placeholder="Lid, mijoz yoki xonadon qidirish..."
                  aria-label="Lid, mijoz yoki xonadon bo‘yicha umumiy qidiruv"
                  aria-expanded={searchOpen && hasSearchQuery}
                  aria-controls="shell-search-results"
                  autoComplete="off"
                />
                {searchQuery ? <button type="button" onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }} aria-label="Qidiruvni tozalash"><X size={15} /></button> : <kbd>/</kbd>}
              </div>

              {searchOpen && hasSearchQuery && (
                <div className="shell-search-results" id="shell-search-results">
                  <header><span>Qidiruv natijalari</span>{searchResultCount > 0 && <small>{searchResultCount} ta natija</small>}</header>
                  {searchGroups.length ? searchGroups.map((group) => (
                    <section key={group.id}>
                      <div className="shell-search-group-title"><span>{group.label}</span><small>{group.total} ta</small></div>
                      {group.items.map((result) => {
                        const Icon = group.icon;
                        return (
                          <button type="button" key={result.id} onClick={() => chooseSearchResult(result)}>
                            <span className="shell-search-result-icon"><Icon size={16} /></span>
                            <span className="shell-search-result-copy"><strong>{result.title}</strong><small>{result.subtitle}</small></span>
                            <em>{result.meta}</em>
                            <ArrowRight size={14} />
                          </button>
                        );
                      })}
                    </section>
                  )) : <div className="shell-search-empty"><Search size={21} /><p>“{searchQuery}” bo‘yicha lid, mijoz yoki xonadon topilmadi.</p></div>}
                  <footer><kbd>ESC</kbd> yopish <span>Natijani tanlang — tegishli bo‘lim ochiladi</span></footer>
                </div>
              )}
            </div>

            <div className="shell-notification-wrap" ref={notificationRef}>
              <button
                type="button"
                className="shell-icon-button shell-notification-button"
                onClick={() => setNotificationsOpen((current) => !current)}
                aria-label={notificationsRead ? 'Bildirishnomalar' : 'Bildirishnomalar, o‘qilmaganlari bor'}
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
              ><Bell size={19} />{!notificationsRead && <span />}</button>
              {notificationsOpen && (
                <div className="shell-notification-dropdown" role="dialog" aria-label="Bildirishnomalar">
                  <header><div><strong>Bildirishnomalar</strong><span>Namuna</span></div><button type="button" onClick={() => setNotificationsRead(true)} disabled={notificationsRead}><CheckCheck size={15} />{notificationsRead ? 'O‘qilgan' : 'Barchasini o‘qish'}</button></header>
                  <div>
                    {notifications.map((notification) => {
                      const Icon = notification.icon;
                      return (
                        <button type="button" className={`shell-notification-item ${!notificationsRead ? 'is-unread' : ''}`} key={notification.id} onClick={() => chooseNotification(notification)}>
                          <span className={`shell-notification-type is-${notification.tone}`}><Icon size={17} /></span>
                          <span><strong>{notification.title}</strong><p>{notification.text}</p><small>{notification.time}</small></span>
                          <ArrowRight size={14} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button type="button" className="shell-primary-button shell-topbar-cta" onClick={() => navigate(ctaTarget)} title={isDemoPage ? 'Sotuv voronkasiga o‘tish' : 'Showroom bo‘limini ochish'}>
              {isDemoPage ? <Plus size={17} /> : <Box size={17} />}<span>{ctaLabel}</span>
            </button>
          </div>
        </header>

        <main className={`shell-content ${isPresentationPage ? 'shell-content--showroom' : ''}`}>{renderPage()}</main>
      </div>

      {modal === 'help' && (
        <ShellDialog eyebrow="TOVOQSOY RESIDENCE · QISQA QO‘LLANMA" title="Sotuv CRM qanday ishlaydi?" onClose={closeModal}>
          <div className="shell-help-list">
            <article><span><Box size={19} /></span><div><h3>Showroomda blokni tanlang</h3><p>Interaktiv maketda blokni tanlab, “Xonadonlarni ko‘rish” orqali umumiy shaxmatkaga o‘ting. Ro‘yxatda qavat, xonalar soni hamda holat bo‘yicha variantlarni solishtiring.</p></div></article>
            <article><span><Target size={19} /></span><div><h3>Murojaatni sotuvgacha olib boring</h3><p>Lid kartasini bosqichlar orasida o‘tkazing, keyingi aloqa sanasini belgilang. Mijozlar bo‘limida aloqa va qiziqish tarixini yangilang.</p></div></article>
            <article><span><FileText size={19} /></span><div><h3>Bron, shartnoma va to‘lovni nazorat qiling</h3><p>Bron depoziti va muddatini kuzating, shartnoma holatini yangilang, qabul qilingan to‘lov uchun kvitansiya yarating.</p></div></article>
            <article><span><Search size={19} /></span><div><h3>Umumiy qidiruvdan foydalaning</h3><p>Yuqoridagi qidiruvga ism, telefon, lid ID yoki xonadon raqamini yozing. Klaviaturada “/” yoki Ctrl + K tugmasi ham qidiruvni ochadi.</p></div></article>
          </div>
          <div className="shell-support-card"><span><Phone size={18} /></span><div><strong>{SALES_MANAGER.name}</strong><small>TOVOQSOY Residence sotuv ofisi</small></div><a href={`tel:${SALES_MANAGER.phoneHref}`}>{SALES_MANAGER.phone}</a></div>
          <div className="shell-support-card shell-developer-card"><span><Laptop size={18} /></span><div><strong>Developer</strong><small>CRM ni programisti</small></div><a href="tel:+998990602575">+998 99 060 25 75</a></div>
          <footer className="shell-dialog-actions"><button type="button" className="shell-primary-button" onClick={closeModal}>Tushunarli <CheckCircle2 size={16} /></button></footer>
        </ShellDialog>
      )}

      {modal === 'reset' && (
        <ShellDialog eyebrow="NAMUNA MUHITINI BOSHQARISH" title="Namuna ma’lumotlari tiklansinmi?" onClose={closeModal} compact>
          <div className="shell-reset-warning"><span><AlertTriangle size={22} /></span><div><strong>Bu amalni ortga qaytarib bo‘lmaydi.</strong><p>Siz kiritgan lokal lidlar, vazifalar, dashboard to‘lovlari va davr sozlamalari o‘chirilib, boshlang‘ich namunalar qayta yuklanadi.</p></div></div>
          <p className="shell-reset-note">Faqat shu loyihaga tegishli <code>tovoqsoy.</code> va <code>tovoqsoy-</code> kalitlari tozalanadi. Boshqa sayt yoki ilova ma’lumotlariga tegilmaydi.</p>
          <footer className="shell-dialog-actions"><button type="button" className="shell-secondary-button" onClick={closeModal} data-autofocus>Bekor qilish</button><button type="button" className="shell-danger-button" onClick={resetSamples}><RotateCcw size={16} />Ha, namunalarni tiklash</button></footer>
        </ShellDialog>
      )}

      {toast && <div className="shell-toast" role="status" aria-live="polite"><span><CheckCircle2 size={18} /></span><p>{toast}</p><button type="button" onClick={() => setToast('')} aria-label="Xabarni yopish"><X size={16} /></button></div>}
    </div>
  );
}

export default function App() {
  return <AppErrorBoundary><AppContent /></AppErrorBoundary>;
}
