import { useId, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  FileText,
  HandCoins,
  Info,
  LandPlot,
  Medal,
  Phone,
  Target,
  TrendingUp,
  UserPlus,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import './salesReports.css';

const TABS = [
  { id: 'overview', label: 'Umumiy', icon: BarChart3 },
  { id: 'leads', label: 'Lidlar', icon: Target },
  { id: 'finance', label: 'Moliya', icon: WalletCards },
  { id: 'customers', label: 'Mijozlar', icon: UsersRound },
];

const PERIODS = [
  {
    id: '7d', label: 'Oxirgi 7 kun', range: '19–25 dekabr 2026', sales: 4, contract: 1474000000, area: 184.8, income: 422000000,
    leads: 48, qualified: 21, visits: 11, activeClients: 39, newClients: 31,
    trends: { sales: 12.5, contract: 9.8, area: 8.2, income: 11.4, overdue: -5.6, leads: 9.1, clients: 7.4 },
    chart: {
      labels: ['19 dek', '20 dek', '21 dek', '22 dek', '23 dek', '24 dek', '25 dek'],
      contracts: [0, 368, 0, 342, 396, 368, 0], income: [24, 68, 42, 56, 92, 76, 64], sales: [0, 1, 0, 1, 1, 1, 0],
    },
  },
  {
    id: '30d', label: 'Oxirgi 30 kun', range: '26 noyabr – 25 dekabr 2026', sales: 18, contract: 6840000000, area: 861.4, income: 2070000000,
    leads: 214, qualified: 96, visits: 48, activeClients: 168, newClients: 124,
    trends: { sales: 12.5, contract: 12.8, area: 9.6, income: 14.2, overdue: -8.4, leads: 14.8, clients: 11.2 },
    chart: {
      labels: ['26–30 noy', '1–5 dek', '6–10 dek', '11–15 dek', '16–20 dek', '21–25 dek'],
      contracts: [820, 1060, 980, 1240, 1320, 1420], income: [240, 310, 296, 358, 402, 464], sales: [2, 3, 2, 3, 4, 4],
    },
  },
  {
    id: '90d', label: 'Oxirgi 90 kun', range: '27 sentabr – 25 dekabr 2026', sales: 52, contract: 19864000000, area: 2478.6, income: 6144000000,
    leads: 624, qualified: 278, visits: 142, activeClients: 472, newClients: 348,
    trends: { sales: 8.3, contract: 10.4, area: 7.9, income: 12.1, overdue: -6.8, leads: 10.6, clients: 9.8 },
    chart: {
      labels: ['Okt · I', 'Okt · II', 'Noy · I', 'Noy · II', 'Dek · I', 'Dek · II'],
      contracts: [2840, 3010, 3280, 3470, 3520, 3744], income: [870, 930, 990, 1040, 1090, 1224], sales: [8, 8, 9, 9, 9, 9],
    },
  },
  {
    id: '12m', label: '2026-yil', range: '1 yanvar – 25 dekabr 2026', sales: 186, contract: 74416000000, area: 8942.3, income: 21756000000,
    leads: 2250, qualified: 1002, visits: 514, activeClients: 1384, newClients: 1042,
    trends: { sales: 18.6, contract: 21.2, area: 16.4, income: 19.8, overdue: -12.4, leads: 16.7, clients: 15.3 },
    chart: {
      labels: ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'],
      contracts: [4920, 5240, 5480, 5760, 6010, 6240, 6380, 6520, 6680, 6750, 6810, 7626],
      income: [1420, 1490, 1560, 1640, 1710, 1780, 1850, 1920, 1980, 2050, 2110, 2246],
      sales: [13, 13, 14, 15, 15, 16, 16, 16, 17, 17, 17, 17],
    },
  },
];

const MANAGERS = [
  { name: 'Firuza Risqoliyeva', short: 'FR', tone: 'sage' },
  { name: 'Dilnoza Qodirova', short: 'DQ', tone: 'blue' },
  { name: 'Jasur Mahmudov', short: 'JM', tone: 'sand' },
  { name: 'Madina Ergasheva', short: 'ME', tone: 'lilac' },
  { name: 'Bekzod Toshev', short: 'BT', tone: 'peach' },
];

const SOURCES = [
  { name: 'Instagram', color: '#c084fc' },
  { name: 'Telegram', color: '#60a5fa' },
  { name: 'Tavsiya', color: '#34d399' },
  { name: 'Korporativ hamkorlar', color: '#fbbf24' },
  { name: 'Veb-sayt', color: '#8b938e' },
];

const UPCOMING_PAYMENTS = [
  { id: 'TS-1A4-16', detail: 'Firuza Risqoliyeva · 1 xonali · 46,6 m²', date: '28 dekabr', amount: 7937000, actual: true },
  { id: 'TS-2B7-08', detail: 'Madina Karimova · namuna', date: '29 dekabr', amount: 8450000 },
  { id: 'TS-1A3-12', detail: 'Sardor Rahimov · namuna', date: '31 dekabr', amount: 12600000 },
  { id: 'TS-3C2-05', detail: 'Nilufar Azimova · namuna', date: '4 yanvar', amount: 5980000 },
];

const DEBT_BUCKETS = [
  { label: '1–7 kun', amount: 48600000, tone: 'low' },
  { label: '8–30 kun', amount: 72800000, tone: 'medium' },
  { label: '31–60 kun', amount: 41200000, tone: 'high' },
  { label: '60+ kun', amount: 23800000, tone: 'critical' },
];

const OVERDUE_DEBT = 186400000;
const COLLECTED_THIS_MONTH = 1342032000;
const MONTHLY_COLLECTION_PLAN = 1532000000;
const COLLECTION_RATE = 87.6;

function formatInteger(value) {
  return Math.round(Number(value) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatDecimal(value, digits = 1) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits }).replace(/,/g, ' ').replace('.', ',');
}

function formatMoney(value) {
  return `${formatInteger(value)} so‘m`;
}

function formatCompactMoney(value) {
  const number = Number(value) || 0;
  if (Math.abs(number) >= 1000000000) return `${formatDecimal(number / 1000000000, 2)} mlrd so‘m`;
  return `${formatDecimal(number / 1000000, 1)} mln so‘m`;
}

function formatPercent(value) {
  return `${formatDecimal(value, 1)}%`;
}

function allocate(total, weights, precision = 0) {
  const factor = 10 ** precision;
  const units = Math.round(total * factor);
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const shares = weights.map((weight, index) => {
    const exact = units * weight / weightSum;
    return { index, value: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  let remainder = units - shares.reduce((sum, share) => sum + share.value, 0);
  [...shares].sort((a, b) => b.remainder - a.remainder).forEach((share) => {
    if (remainder > 0) {
      shares[share.index].value += 1;
      remainder -= 1;
    }
  });
  return shares.map((share) => share.value / factor);
}

function getManagerRows(period) {
  const sales = allocate(period.sales, [30, 25, 20, 15, 10]);
  const contracts = allocate(period.contract, [29, 26, 21, 15, 9]);
  const areas = allocate(period.area, [28, 26, 22, 15, 9], 1);
  const leads = allocate(period.leads, [26, 24, 22, 17, 11]);
  return MANAGERS.map((manager, index) => ({
    ...manager,
    sales: sales[index],
    contract: contracts[index],
    area: areas[index],
    leads: leads[index],
    conversion: leads[index] ? sales[index] / leads[index] * 100 : 0,
  })).sort((a, b) => b.contract - a.contract);
}

function getSourceRows(period) {
  const leads = allocate(period.leads, [30, 24, 20, 16, 10]);
  const sales = allocate(period.sales, [27, 22, 26, 15, 10]);
  return SOURCES.map((source, index) => ({
    ...source,
    leads: leads[index],
    sales: sales[index],
    conversion: leads[index] ? sales[index] / leads[index] * 100 : 0,
  }));
}

function KpiGrid({ items, compact = false }) {
  return (
    <section className={`srp-kpi-grid ${compact ? 'srp-kpi-grid--four' : ''}`} aria-label="Asosiy ko‘rsatkichlar">
      {items.map(({ label, value, icon: Icon, trend, inverse = false, tone = 'green', note }) => {
        const isGood = inverse ? trend < 0 : trend >= 0;
        const TrendIcon = trend >= 0 ? ArrowUpRight : ArrowDownRight;
        return (
          <article className={`srp-kpi srp-kpi--${tone}`} key={label}>
            <div className="srp-kpi-top">
              <span className="srp-kpi-icon"><Icon size={20} strokeWidth={1.7} /></span>
              {typeof trend === 'number' && (
                <span className={`srp-trend ${isGood ? 'srp-trend--good' : 'srp-trend--bad'}`}>
                  <TrendIcon size={13} />{formatPercent(Math.abs(trend))}
                </span>
              )}
            </div>
            <span className="srp-kpi-label">{label}</span>
            <strong className="srp-kpi-value">{value}</strong>
            <span className="srp-kpi-note">{note || 'o‘tgan davrga nisbatan'}</span>
          </article>
        );
      })}
    </section>
  );
}

function PanelHeader({ eyebrow, title, description, action }) {
  return (
    <header className="srp-panel-header">
      <div>
        {eyebrow && <span className="srp-panel-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

function smoothPath(points) {
  if (!points.length) return '';
  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

function SalesChart({ period, finance = false }) {
  const gradientId = useId().replace(/:/g, '');
  const [activeIndex, setActiveIndex] = useState(period.chart.labels.length - 1);
  const { labels, contracts, income, sales } = period.chart;
  const width = 780;
  const baseline = 222;
  const chartHeight = 172;
  const left = 60;
  const right = 752;
  const step = labels.length > 1 ? (right - left) / (labels.length - 1) : 0;
  const maxValue = Math.max(...contracts, ...income) * 1.12;
  const points = income.map((value, index) => ({
    x: left + step * index,
    y: baseline - value / maxValue * chartHeight,
  }));
  const linePath = smoothPath(points);
  const areaPath = `${linePath} L ${points.at(-1).x} ${baseline} L ${points[0].x} ${baseline} Z`;
  const active = Math.min(activeIndex, labels.length - 1);
  const tooltipX = Math.min(Math.max(points[active].x - 82, 8), width - 176);
  const tooltipY = Math.max(points[active].y - 76, 5);
  const barWidth = Math.min(38, 260 / labels.length);

  return (
    <article className="srp-panel srp-chart-panel">
      <PanelHeader
        eyebrow={finance ? 'MOLIYAVIY DINAMIKA' : 'SOTUV DINAMIKASI'}
        title={finance ? 'Shartnoma va tushum oqimi' : 'Sotuvlar va tushum grafigi'}
        description={`${period.range} · mln so‘mda`}
        action={<span className="srp-soft-badge"><TrendingUp size={14} />{formatPercent(period.trends.income)}</span>}
      />
      <div className="srp-chart-summary">
        <div><span>Shartnoma summasi</span><strong>{formatCompactMoney(period.contract)}</strong></div>
        <div><span>Davrdagi tushum</span><strong>{formatCompactMoney(period.income)}</strong></div>
      </div>
      <div className="srp-chart-legend" aria-hidden="true">
        <span><i className="srp-legend-bar" />Shartnoma summasi</span>
        <span><i className="srp-legend-line" />Tushum</span>
      </div>
      <div className="srp-chart-wrap">
        <svg viewBox={`0 0 ${width} 270`} role="img" aria-label={`${period.label}: shartnoma summasi va tushum grafigi`}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = baseline - chartHeight * ratio;
            return (
              <g key={ratio}>
                <line className="srp-chart-grid" x1={left - 10} x2={right + 10} y1={y} y2={y} />
                <text className="srp-chart-axis" x={left - 18} y={y + 4} textAnchor="end">{formatDecimal(maxValue * ratio, 0)}</text>
              </g>
            );
          })}
          {contracts.map((value, index) => {
            const height = value / maxValue * chartHeight;
            return (
              <rect
                className={`srp-chart-bar ${active === index ? 'is-active' : ''}`}
                key={labels[index]}
                x={points[index].x - barWidth / 2}
                y={baseline - height}
                width={barWidth}
                height={height}
                rx={Math.min(7, barWidth / 3)}
              />
            );
          })}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path className="srp-chart-line" d={linePath} />
          {points.map((point, index) => (
            <g key={labels[index]}>
              <rect
                className="srp-chart-hitbox"
                x={point.x - Math.max(step / 2, 20)}
                y={34}
                width={Math.max(step, 40)}
                height={baseline - 28}
                tabIndex={0}
                role="button"
                aria-label={`${labels[index]}: ${sales[index]} ta sotuv, shartnoma ${formatInteger(contracts[index])} mln so‘m, tushum ${formatInteger(income[index])} mln so‘m`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
              />
              {active === index && <line className="srp-chart-cursor" x1={point.x} x2={point.x} y1={point.y + 7} y2={baseline} />}
              <circle className={`srp-chart-point ${active === index ? 'is-active' : ''}`} cx={point.x} cy={point.y} r={active === index ? 5 : 3.5} />
              <text className="srp-chart-axis srp-chart-axis--x" x={point.x} y="251" textAnchor="middle">{labels[index]}</text>
            </g>
          ))}
          <g className="srp-chart-tooltip" pointerEvents="none">
            <rect x={tooltipX} y={tooltipY} width="168" height="65" rx="9" />
            <text className="srp-chart-tooltip-title" x={tooltipX + 12} y={tooltipY + 18}>{labels[active]} · {sales[active]} ta sotuv</text>
            <text x={tooltipX + 12} y={tooltipY + 37}>Shartnoma: {formatInteger(contracts[active])} mln</text>
            <text x={tooltipX + 12} y={tooltipY + 53}>Tushum: {formatInteger(income[active])} mln</text>
          </g>
        </svg>
      </div>
      <footer className="srp-chart-footer"><Info size={13} />Nuqtani tanlang yoki sichqonchani grafik ustiga olib boring.</footer>
    </article>
  );
}

function ManagersPanel({ period, managers }) {
  const topContract = managers[0]?.contract || 1;
  return (
    <article className="srp-panel srp-managers-panel">
      <PanelHeader
        eyebrow="JAMOA SAMARADORLIGI"
        title="Menejerlar reytingi"
        description="Shartnoma summasi bo‘yicha"
        action={<span className="srp-sample-tag">Namuna</span>}
      />
      <ol className="srp-manager-list">
        {managers.map((manager, index) => (
          <li key={manager.name}>
            <span className={`srp-manager-rank ${index === 0 ? 'is-first' : ''}`}>{index === 0 ? <Medal size={17} /> : index + 1}</span>
            <div className="srp-manager-main">
              <div className="srp-manager-person">
                <span className={`srp-avatar srp-avatar--${manager.tone}`}>{manager.short}</span>
                <div><strong>{manager.name}</strong><span>{manager.leads} ta lid · {formatPercent(manager.conversion)} konversiya</span></div>
              </div>
              <div className="srp-manager-meta"><span>{manager.sales} ta sotuv</span><span>{formatDecimal(manager.area)} m²</span></div>
              <div className="srp-progress" role="progressbar" aria-label={`${manager.name} reyting natijasi`} aria-valuenow={Math.round(manager.contract / topContract * 100)} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${manager.contract / topContract * 100}%` }} />
              </div>
            </div>
            <div className="srp-manager-value"><strong>{formatCompactMoney(manager.contract)}</strong><span>shartnoma</span></div>
          </li>
        ))}
      </ol>
      <footer className="srp-panel-footer"><span>Jami {period.sales} ta shartnoma</span><strong>{formatCompactMoney(period.contract)}</strong></footer>
    </article>
  );
}

function SourcesPanel({ period, sources, customerMode = false }) {
  const best = [...sources].sort((a, b) => b.conversion - a.conversion)[0];
  return (
    <article className="srp-panel srp-sources-panel">
      <PanelHeader
        eyebrow="MANBALAR TAHLILI"
        title={customerMode ? 'Mijoz manbalari' : 'Lid manbalari konversiyasi'}
        description={`${period.leads} ta lid · ${period.sales} ta shartnoma`}
        action={<span className="srp-sample-tag">Namuna</span>}
      />
      <div className="srp-source-head"><span>Manba</span><span>Lid</span><span>Sotuv</span><span>Konv.</span></div>
      <div className="srp-source-list">
        {sources.map((source) => (
          <div className="srp-source-row" key={source.name}>
            <div className="srp-source-name"><i style={{ backgroundColor: source.color }} /><span>{source.name}</span></div>
            <span>{source.leads}</span>
            <strong>{source.sales}</strong>
            <div className="srp-source-conversion">
              <strong>{formatPercent(source.conversion)}</strong>
              <div className="srp-progress"><span style={{ width: `${Math.min(source.conversion / Math.max(best.conversion, 1) * 100, 100)}%`, backgroundColor: source.color }} /></div>
            </div>
          </div>
        ))}
      </div>
      <footer className="srp-source-footer">
        <span className="srp-source-best-icon"><Target size={17} /></span>
        <div><span>Eng yuqori konversiya</span><strong>{best.name} · {formatPercent(best.conversion)}</strong></div>
        <span className="srp-overall-conversion">Umumiy <strong>{formatPercent(period.sales / period.leads * 100)}</strong></span>
      </footer>
    </article>
  );
}

function LeadFunnel({ period, customerMode = false }) {
  const stages = [
    { label: customerMode ? 'Yangi murojaatlar' : 'Yangi lidlar', value: period.leads, note: '100%', color: '#285344' },
    { label: 'Malakali lidlar', value: period.qualified, note: formatPercent(period.qualified / period.leads * 100), color: '#23775d' },
    { label: 'Shouda tashrif', value: period.visits, note: formatPercent(period.visits / period.leads * 100), color: '#0b9375' },
    { label: 'Shartnoma imzolandi', value: period.sales, note: formatPercent(period.sales / period.leads * 100), color: '#34d399' },
  ];
  return (
    <article className="srp-panel srp-funnel-panel">
      <PanelHeader eyebrow="MIJOZ YO‘LI" title={customerMode ? 'Murojaatdan shartnomagacha' : 'Sotuv voronkasi'} description="Bosqichlar bo‘yicha o‘tish ko‘rsatkichlari" />
      <div className="srp-funnel-list">
        {stages.map((stage, index) => (
          <div className="srp-funnel-stage" key={stage.label}>
            <div><span>{stage.label}</span><strong>{formatInteger(stage.value)}</strong></div>
            <div className="srp-funnel-track"><span style={{ width: `${Math.max(stage.value / period.leads * 100, 4)}%`, backgroundColor: stage.color }} /></div>
            <div className="srp-funnel-note"><span>{stage.note} umumiy oqimdan</span>{index > 0 && <strong>{formatPercent(stage.value / stages[index - 1].value * 100)} o‘tish</strong>}</div>
          </div>
        ))}
      </div>
      <footer className="srp-funnel-footer"><CheckCircle2 size={16} /><span>Har {formatDecimal(period.leads / period.sales, 1)} ta liddan 1 tasi shartnomaga o‘tdi.</span></footer>
    </article>
  );
}

function PaymentsPanel() {
  const total = UPCOMING_PAYMENTS.reduce((sum, payment) => sum + payment.amount, 0);
  return (
    <article className="srp-panel srp-payments-panel">
      <PanelHeader
        eyebrow="TO‘LOV REJASI"
        title="Yaqin to‘lovlar"
        description="Keyingi 14 kun · 25.12.2026 holatiga"
        action={<span className="srp-payment-total">{formatCompactMoney(total)}</span>}
      />
      <div className="srp-payment-list">
        {UPCOMING_PAYMENTS.map((payment) => (
          <div className={`srp-payment-row ${payment.actual ? 'is-actual' : ''}`} key={payment.id}>
            <span className="srp-payment-icon">{payment.actual ? <FileText size={18} /> : <CalendarDays size={18} />}</span>
            <div className="srp-payment-person">
              <div><strong>{payment.id}</strong>{payment.actual ? <span className="srp-actual-badge">Haqiqiy namuna</span> : <span className="srp-sample-tag">Namuna</span>}</div>
              <span>{payment.detail}</span>
            </div>
            <div className="srp-payment-date"><Clock3 size={13} /><span>{payment.date}</span></div>
            <div className="srp-payment-amount"><strong>{formatMoney(payment.amount)}</strong><span>Rejalashtirilgan</span></div>
            {payment.actual && <a className="srp-payment-call" href="tel:+998785555020" aria-label="Firuza Risqoliyevaga qo‘ng‘iroq qilish"><Phone size={16} /></a>}
          </div>
        ))}
      </div>
    </article>
  );
}

function DebtPanel() {
  return (
    <article className="srp-panel srp-debt-panel">
      <PanelHeader eyebrow="QARZNI BOSHQARISH" title="Qarz yig‘ish ko‘rsatkichlari" description="25.12.2026 holatiga · namuna" />
      <div className="srp-collection-summary">
        <div className="srp-collection-ring" style={{ '--srp-rate': `${COLLECTION_RATE * 3.6}deg` }} role="img" aria-label={`Oylik yig‘im ${formatPercent(COLLECTION_RATE)}`}>
          <div><strong>{formatPercent(COLLECTION_RATE)}</strong><span>yig‘im</span></div>
        </div>
        <div className="srp-collection-copy">
          <span>Shu oy yig‘ildi</span>
          <strong>{formatCompactMoney(COLLECTED_THIS_MONTH)}</strong>
          <p>Reja: {formatCompactMoney(MONTHLY_COLLECTION_PLAN)}</p>
          <div className="srp-collection-mini"><span>Va’dalar bajarildi <strong>82%</strong></span><span>Qamrov <strong>94%</strong></span></div>
        </div>
      </div>
      <div className="srp-debt-heading"><span>Muddati o‘tgan qarz</span><strong>{formatMoney(OVERDUE_DEBT)}</strong></div>
      <div className="srp-debt-buckets">
        {DEBT_BUCKETS.map((bucket) => (
          <div className="srp-debt-row" key={bucket.label}>
            <span>{bucket.label}</span>
            <div className="srp-progress"><span className={`is-${bucket.tone}`} style={{ width: `${bucket.amount / OVERDUE_DEBT * 100}%` }} /></div>
            <strong>{formatCompactMoney(bucket.amount)}</strong>
          </div>
        ))}
      </div>
      <footer className="srp-debt-alert"><CircleAlert size={16} /><span>60 kundan ortiq qarz ulushi <strong>{formatPercent(23800000 / OVERDUE_DEBT * 100)}</strong> — ustuvor qayta aloqa talab qilinadi.</span></footer>
    </article>
  );
}

function PaymentMix({ period }) {
  const counts = allocate(period.sales, [46, 32, 22]);
  const items = [
    { label: 'Ipoteka', count: counts[0], color: '#0b9375' },
    { label: 'Muddatli to‘lov', count: counts[1], color: '#5eead4' },
    { label: 'To‘liq naqd to‘lov', count: counts[2], color: '#fbbf24' },
  ];
  let cumulativeShare = 0;
  const gradient = items.map((item) => {
    const start = cumulativeShare;
    cumulativeShare += item.count / period.sales * 100;
    return `${item.color} ${start}% ${cumulativeShare}%`;
  }).join(', ');
  return (
    <article className="srp-panel srp-payment-mix">
      <PanelHeader eyebrow="XARIDORLAR PORTFELI" title="To‘lov turi kesimida" description={`${period.sales} ta shartnoma · namuna`} />
      <div className="srp-mix-content">
        <div className="srp-mix-donut" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={items.map((item) => `${item.label}: ${item.count} ta`).join(', ')}>
          <div><strong>{period.sales}</strong><span>shartnoma</span></div>
        </div>
        <div className="srp-mix-legend">
          {items.map((item) => (
            <div key={item.label}><i style={{ backgroundColor: item.color }} /><span>{item.label}</span><strong>{item.count} ta</strong><small>{formatPercent(item.count / period.sales * 100)}</small></div>
          ))}
        </div>
      </div>
      <footer className="srp-mix-footer"><LandPlot size={16} /><span>Bir shartnomaga o‘rtacha <strong>{formatDecimal(period.area / period.sales)} m²</strong> maydon to‘g‘ri keladi.</span></footer>
    </article>
  );
}

function ContractSample() {
  return (
    <section className="srp-contract" aria-labelledby="srp-contract-title">
      <div className="srp-contract-main">
        <span className="srp-contract-proof"><BadgeCheck size={15} />Foydalanuvchi bergan haqiqiy namuna</span>
        <div className="srp-contract-title"><span>SHARTNOMA NAMUNASI</span><h2 id="srp-contract-title">TS-1A4-16</h2></div>
        <p className="srp-contract-spec"><span>1 xonali</span><i /><span>46,6 m²</span><i /><span>4-qavat</span></p>
        <div className="srp-contract-manager">
          <span className="srp-avatar srp-avatar--light">FR</span>
          <div><span>Mas’ul menejer</span><strong>Firuza Risqoliyeva</strong></div>
          <a href="tel:+998785555020"><Phone size={15} />+998 78 555 50 20</a>
        </div>
      </div>
      <div className="srp-contract-details">
        <div className="srp-contract-numbers">
          <div><span>Shartnoma summasi</span><strong>340 180 000 <small>so‘m</small></strong></div>
          <div><span>Boshlang‘ich to‘lov</span><strong>102 070 000 <small>so‘m</small></strong></div>
          <div><span>Muddatli to‘lov rejasi</span><strong>30 oy <small>×</small> 7 937 000 <small>so‘m</small></strong></div>
        </div>
        <div className="srp-contract-check"><CheckCircle2 size={17} /><span>Boshlang‘ich to‘lov va 30 oylik reja shartnoma summasiga teng.</span></div>
        <p>Bu karta shartnoma ma’lumotlari namunasi; xonadonning inventar yoki mavjudlik holatini bildirmaydi.</p>
      </div>
    </section>
  );
}

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function buildExportRows(activeTab, period, managers, sources) {
  const tabLabel = TABS.find((tab) => tab.id === activeTab)?.label || 'Umumiy';
  const rows = [
    ['TOVOQSOY Residence — Sotuv hisobotlari'],
    ['Hisobot bo‘limi', tabLabel],
    ['Davr', period.label, period.range],
    ['Ma’lumotlar', 'TS-1A4-16 foydalanuvchi bergan haqiqiy namuna; qolgan ko‘rsatkichlar demonstratsiya namunasi'],
    [],
    ['ASOSIY KO‘RSATKICHLAR'],
    ['Sotuvlar, ta', period.sales],
    ['Shartnoma summasi, so‘m', period.contract],
    ['Sotilgan maydon, m²', period.area],
    ['Tushum, so‘m', period.income],
    ['Muddati o‘tgan qarz, so‘m', OVERDUE_DEBT],
    ['Lidlar, ta', period.leads],
    ['Liddan shartnomaga konversiya, %', formatDecimal(period.sales / period.leads * 100, 2)],
    [],
  ];

  if (activeTab === 'overview' || activeTab === 'finance') {
    rows.push(['SOTUV DINAMIKASI'], ['Davr', 'Sotuv, ta', 'Shartnoma, mln so‘m', 'Tushum, mln so‘m']);
    period.chart.labels.forEach((label, index) => rows.push([label, period.chart.sales[index], period.chart.contracts[index], period.chart.income[index]]));
    rows.push([]);
  }
  if (activeTab === 'overview' || activeTab === 'leads' || activeTab === 'customers') {
    rows.push(['MENEJERLAR REYTINGI — NAMUNA'], ['Menejer', 'Lidlar', 'Sotuvlar', 'Shartnoma, so‘m', 'Maydon, m²', 'Konversiya, %']);
    managers.forEach((manager) => rows.push([manager.name, manager.leads, manager.sales, manager.contract, manager.area, formatDecimal(manager.conversion, 2)]));
    rows.push([]);
  }
  if (activeTab === 'leads' || activeTab === 'customers' || activeTab === 'overview') {
    rows.push(['LID MANBALARI — NAMUNA'], ['Manba', 'Lidlar', 'Sotuvlar', 'Konversiya, %']);
    sources.forEach((source) => rows.push([source.name, source.leads, source.sales, formatDecimal(source.conversion, 2)]));
    rows.push([]);
  }
  if (activeTab === 'finance' || activeTab === 'overview') {
    rows.push(['YAQIN TO‘LOVLAR'], ['Xonadon', 'Tavsif', 'Sana', 'Summa, so‘m', 'Ma’lumot turi']);
    UPCOMING_PAYMENTS.forEach((payment) => rows.push([payment.id, payment.detail, payment.date, payment.amount, payment.actual ? 'Foydalanuvchi bergan haqiqiy namuna' : 'Namuna']));
    rows.push([], ['QARZ YIG‘ISH — NAMUNA'], ['Oylik yig‘im, %', COLLECTION_RATE], ['Yig‘ildi, so‘m', COLLECTED_THIS_MONTH], ['Yig‘im rejasi, so‘m', MONTHLY_COLLECTION_PLAN], [], ['Muddat', 'Qarz, so‘m']);
    DEBT_BUCKETS.forEach((bucket) => rows.push([bucket.label, bucket.amount]));
    rows.push([], ['TS-1A4-16 SHARTNOMA NAMUNASI'], ['Xonadon', 'TS-1A4-16'], ['Xonalar', '1 xonali'], ['Maydon', '46,6 m²'], ['Qavat', '4-qavat'], ['Shartnoma summasi, so‘m', 340180000], ['Boshlang‘ich to‘lov, so‘m', 102070000], ['Muddatli to‘lov', '30 oy × 7 937 000 so‘m'], ['Menejer', 'Firuza Risqoliyeva'], ['Telefon', '+998 78 555 50 20']);
  }
  if (activeTab === 'leads' || activeTab === 'customers') {
    rows.push(['SOTUV VORONKASI — NAMUNA'], ['Bosqich', 'Soni'], ['Yangi lidlar', period.leads], ['Malakali lidlar', period.qualified], ['Shouda tashrif', period.visits], ['Shartnoma', period.sales]);
  }
  return rows;
}

function exportReport(activeTab, period, managers, sources, showToast) {
  try {
    const rows = buildExportRows(activeTab, period, managers, sources);
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tovoqsoy-sotuv-${activeTab}-${period.id}-2026-12-25.csv`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof showToast === 'function') showToast('Hisobot CSV formatda yuklab olindi');
  } catch {
    if (typeof showToast === 'function') showToast('CSV faylni yaratib bo‘lmadi. Qayta urinib ko‘ring.');
  }
}

export function SalesReportsPage({ showToast }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [periodId, setPeriodId] = useState('30d');
  const period = useMemo(() => PERIODS.find((item) => item.id === periodId) || PERIODS[1], [periodId]);
  const managers = useMemo(() => getManagerRows(period), [period]);
  const sources = useMemo(() => getSourceRows(period), [period]);
  const overallConversion = period.sales / period.leads * 100;

  const overviewKpis = [
    { label: 'Sotuvlar', value: `${period.sales} ta`, icon: Building2, trend: period.trends.sales },
    { label: 'Shartnoma summasi', value: formatCompactMoney(period.contract), icon: FileText, trend: period.trends.contract, tone: 'blue' },
    { label: 'Sotilgan maydon', value: `${formatDecimal(period.area)} m²`, icon: LandPlot, trend: period.trends.area, tone: 'sand' },
    { label: 'Tushum', value: formatCompactMoney(period.income), icon: CircleDollarSign, trend: period.trends.income },
    { label: 'Muddati o‘tgan qarz', value: formatCompactMoney(OVERDUE_DEBT), icon: HandCoins, trend: period.trends.overdue, inverse: true, tone: 'red', note: '25.12.2026 holatiga' },
  ];

  const leadKpis = [
    { label: 'Yangi lidlar', value: `${period.leads} ta`, icon: UserPlus, trend: period.trends.leads },
    { label: 'Malakali lidlar', value: `${period.qualified} ta`, icon: BadgeCheck, trend: period.trends.leads, tone: 'blue', note: `${formatPercent(period.qualified / period.leads * 100)} barcha lidlardan` },
    { label: 'Shouda tashriflar', value: `${period.visits} ta`, icon: Building2, trend: period.trends.clients, tone: 'sand', note: `${formatPercent(period.visits / period.qualified * 100)} malakali lidlardan` },
    { label: 'Umumiy konversiya', value: formatPercent(overallConversion), icon: Target, trend: period.trends.sales, note: `${period.sales} ta shartnoma imzolandi` },
  ];

  const financeKpis = [
    { label: 'Davrdagi tushum', value: formatCompactMoney(period.income), icon: CircleDollarSign, trend: period.trends.income },
    { label: 'Shartnoma summasi', value: formatCompactMoney(period.contract), icon: FileText, trend: period.trends.contract, tone: 'blue' },
    { label: 'Oylik yig‘im darajasi', value: formatPercent(COLLECTION_RATE), icon: HandCoins, trend: 4.2, tone: 'sand', note: `${formatCompactMoney(COLLECTED_THIS_MONTH)} yig‘ildi` },
    { label: 'Muddati o‘tgan qarz', value: formatCompactMoney(OVERDUE_DEBT), icon: CircleAlert, trend: period.trends.overdue, inverse: true, tone: 'red', note: '25.12.2026 holatiga' },
  ];

  const customerKpis = [
    { label: 'Faol mijozlar', value: `${formatInteger(period.activeClients)} ta`, icon: UsersRound, trend: period.trends.clients },
    { label: 'Yangi mijozlar', value: `${formatInteger(period.newClients)} ta`, icon: UserPlus, trend: period.trends.leads, tone: 'blue' },
    { label: 'O‘rtacha shartnoma', value: formatCompactMoney(period.contract / period.sales), icon: FileText, trend: period.trends.contract, tone: 'sand', note: `${formatDecimal(period.area / period.sales)} m² o‘rtacha maydon` },
    { label: 'Mijozga aylanish', value: formatPercent(overallConversion), icon: Target, trend: period.trends.sales, note: `${period.sales} ta shartnoma` },
  ];

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIndex]?.focus();
  };

  return (
    <div className="srp-page">
      <header className="srp-header">
        <div>
          <span className="srp-eyebrow">TOVOQSOY RESIDENCE · SOTUV ANALITIKASI</span>
          <h1>Sotuv hisobotlari</h1>
          <p>Shartnomalar, tushum va mijoz yo‘lini yagona ko‘rinishda tahlil qiling.</p>
        </div>
        <div className="srp-header-actions">
          <label className="srp-period-select">
            <CalendarDays size={17} />
            <select value={periodId} onChange={(event) => setPeriodId(event.target.value)} aria-label="Hisobot davri">
              {PERIODS.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select>
            <ChevronDown size={15} />
          </label>
          <button className="srp-export-button" type="button" onClick={() => exportReport(activeTab, period, managers, sources, showToast)}>
            <ArrowDownToLine size={17} />CSV eksport
          </button>
        </div>
      </header>

      <div className="srp-data-notice" role="note">
        <Info size={17} />
        <p><strong>Namuna analitikasi.</strong> Umumiy ko‘rsatkichlar demonstratsiya uchun. TS-1A4-16 shartnoma tafsilotlari foydalanuvchi bergan haqiqiy namuna va inventar mavjudligini bildirmaydi.</p>
        <span>{period.range}</span>
      </div>

      <nav className="srp-tabs" role="tablist" aria-label="Hisobot bo‘limlari">
        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              type="button"
              role="tab"
              id={`srp-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`srp-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={selected ? 'is-active' : ''}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <Icon size={17} />{tab.label}
            </button>
          );
        })}
      </nav>

      <div className="srp-tab-content" role="tabpanel" id={`srp-panel-${activeTab}`} aria-labelledby={`srp-tab-${activeTab}`}>
        {activeTab === 'overview' && (
          <>
            <KpiGrid items={overviewKpis} />
            <div className="srp-overview-grid"><SalesChart key={period.id} period={period} /><ManagersPanel period={period} managers={managers} /></div>
            <div className="srp-secondary-grid"><SourcesPanel period={period} sources={sources} /><PaymentsPanel /></div>
            <div className="srp-secondary-grid srp-secondary-grid--bottom"><DebtPanel /><ContractSample /></div>
          </>
        )}

        {activeTab === 'leads' && (
          <>
            <KpiGrid items={leadKpis} compact />
            <div className="srp-leads-grid"><SourcesPanel period={period} sources={sources} /><LeadFunnel period={period} /></div>
            <ManagersPanel period={period} managers={managers} />
          </>
        )}

        {activeTab === 'finance' && (
          <>
            <KpiGrid items={financeKpis} compact />
            <SalesChart key={period.id} period={period} finance />
            <div className="srp-finance-grid"><PaymentsPanel /><DebtPanel /></div>
            <ContractSample />
          </>
        )}

        {activeTab === 'customers' && (
          <>
            <KpiGrid items={customerKpis} compact />
            <div className="srp-customer-grid"><LeadFunnel period={period} customerMode /><PaymentMix period={period} /></div>
            <SourcesPanel period={period} sources={sources} customerMode />
            <section className="srp-customer-insight">
              <span className="srp-customer-insight-icon"><ArrowRight size={20} /></span>
              <div><span>Keyingi ustuvor harakat</span><h2>Malakali lidlarni shouda tashrifga o‘tkazish</h2><p>{period.qualified - period.visits} ta malakali lid hali shouda tashrif bosqichiga o‘tmagan. Menejerlar uchun qayta aloqa ro‘yxatini shu segmentdan boshlash tavsiya etiladi.</p></div>
              <strong>{formatPercent(period.visits / period.qualified * 100)}<span>tashrif konversiyasi</span></strong>
            </section>
          </>
        )}
      </div>

      <footer className="srp-footer"><span>TOVOQSOY Residence · Sotuv bo‘limi</span><span>Hisobot sanasi: 25.12.2026 · Barcha summalar so‘mda</span></footer>
    </div>
  );
}
