import { fromISODate } from '../../../lib/date';
import { useT, useCommon } from '../../../i18n/I18nContext';

export interface MeasurementPoint {
  id: string;
  date: string;
  value: number;
}

interface Props {
  points: MeasurementPoint[]; // ya ordenados de más antiguo a más reciente
}

// Misma técnica de SVG puro que WeightChart, generalizada para graficar
// cualquier medida corporal (cintura, pecho, brazo, etc.) en cm.
const W = 600;
const H = 220;
const PAD = { top: 16, right: 20, bottom: 40, left: 44 };
const CHART_W = W - PAD.left - PAD.right;
const CHART_H = H - PAD.top - PAD.bottom;

export default function MeasurementChart({ points }: Props) {
  const t = useT();
  const common = useCommon();

  if (points.length < 2) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-500 text-sm">
        {t('body.measurementChartEmptyState')}
      </div>
    );
  }

  const visible = points.slice(-20);
  const n = visible.length;

  const values = visible.map(p => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const margin = Math.max((rawMax - rawMin) * 0.3, 1);
  const yMin = rawMin - margin;
  const yMax = rawMax + margin;

  function toX(i: number): number {
    return PAD.left + (i / (n - 1)) * CHART_W;
  }
  function toY(value: number): number {
    return PAD.top + (1 - (value - yMin) / (yMax - yMin)) * CHART_H;
  }

  const linePath = visible.map((p, i) =>
    `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)},${toY(p.value).toFixed(1)}`
  ).join(' ');

  const firstX = toX(0).toFixed(1);
  const lastX  = toX(n - 1).toFixed(1);
  const baseY  = (PAD.top + CHART_H).toFixed(1);
  const fillPath = `${linePath} L ${lastX},${baseY} L ${firstX},${baseY} Z`;

  const yTicks = Array.from({ length: 4 }, (_, i) => {
    const value = yMin + (i / 3) * (yMax - yMin);
    return { y: toY(value), label: value.toFixed(1) };
  });

  const xStep = Math.max(1, Math.floor(n / 5));
  const xTicks = visible
    .map((p, i) => ({ i, date: p.date }))
    .filter((_, i) => i % xStep === 0 || i === n - 1);

  function formatDate(iso: string): string {
    const d = fromISODate(iso);
    return `${d.getDate()} ${common.months[d.getMonth()]}`;
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-label={t('body.measurementChartAriaLabel')}>
      {yTicks.map(({ y }) => (
        <line
          key={y}
          x1={PAD.left} y1={y.toFixed(1)}
          x2={W - PAD.right} y2={y.toFixed(1)}
          stroke="#334155" strokeWidth="1"
        />
      ))}

      <path d={fillPath} fill="url(#measurementGradient)" opacity="0.35" />

      <defs>
        <linearGradient id="measurementGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d={linePath} fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

      {visible.map((p, i) => (
        <circle
          key={p.id}
          cx={toX(i).toFixed(1)}
          cy={toY(p.value).toFixed(1)}
          r="3.5"
          fill="#22d3ee"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
      ))}

      {yTicks.map(({ y, label }) => (
        <text key={label} x={PAD.left - 6} y={y.toFixed(1)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill="#64748b">
          {label}
        </text>
      ))}

      {xTicks.map(({ i, date }) => (
        <text key={date} x={toX(i).toFixed(1)} y={H - PAD.bottom + 16} textAnchor="middle" fontSize="11" fill="#64748b">
          {formatDate(date)}
        </text>
      ))}
    </svg>
  );
}
