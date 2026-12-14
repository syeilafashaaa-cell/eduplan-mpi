import React from 'react';

export type ChartColorKey = 'blue' | 'pink' | 'purple' | 'teal' | 'orange' | 'green';

const BAR_COLOR_HEX: Record<ChartColorKey, string> = {
  blue: '#3B82F6',
  pink: '#EC4899',
  purple: '#8B5CF6',
  teal: '#14B8A6',
  orange: '#F59E0B',
  green: '#22C55E',
};

export interface BarMetricItem {
  label: string;
  value: number;
  color?: ChartColorKey;
  suffix?: string;
}

export function HorizontalBarChart({
  title,
  subtitle,
  items,
  maxOverride,
}: {
  title: string;
  subtitle?: string;
  items: BarMetricItem[];
  maxOverride?: number;
}) {
  const maxVal = maxOverride ?? Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>}
      </div>
      <div className="space-y-3">
        {items.map((item, idx) => {
          const pct = Math.min(100, Math.round((item.value / maxVal) * 100));
          const hex = BAR_COLOR_HEX[item.color ?? 'blue'];
          return (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-white/85 truncate">{item.label}</span>
                <span className="font-mono font-semibold text-white tabular-nums shrink-0">
                  {item.value}
                  {item.suffix ?? ''}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#0B0B0F] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: hex }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DualRatioCard({
  title,
  subtitle,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  leftColor = 'blue',
  rightColor = 'pink',
}: {
  title: string;
  subtitle?: string;
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
  leftColor?: ChartColorKey;
  rightColor?: ChartColorKey;
}) {
  const total = Math.max(1, leftValue + rightValue);
  const leftPct = Math.round((leftValue / total) * 100);
  const rightPct = 100 - leftPct;
  const leftHex = BAR_COLOR_HEX[leftColor];
  const rightHex = BAR_COLOR_HEX[rightColor];

  return (
    <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>}
      </div>

      <div className="h-3.5 rounded-full bg-[#0B0B0F] overflow-hidden flex">
        <div className="h-full transition-all duration-300" style={{ width: `${leftPct}%`, backgroundColor: leftHex }} />
        <div className="h-full transition-all duration-300" style={{ width: `${rightPct}%`, backgroundColor: rightHex }} />
      </div>

      <div className="grid grid-cols-2 gap-4 pt-1">
        <div className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
          <div className="text-xs font-medium" style={{ color: leftHex }}>
            {leftLabel}
          </div>
          <div className="text-xl font-display font-bold text-white tabular-nums mt-0.5">
            {leftValue} <span className="text-xs text-[#A1A1AA]">({leftPct}%)</span>
          </div>
        </div>
        <div className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
          <div className="text-xs font-medium" style={{ color: rightHex }}>
            {rightLabel}
          </div>
          <div className="text-xl font-display font-bold text-white tabular-nums mt-0.5">
            {rightValue} <span className="text-xs text-[#A1A1AA]">({rightPct}%)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: ChartColorKey;
}

export function DonutBreakdownCard({
  title,
  subtitle,
  centerLabel,
  centerValue,
  segments,
}: {
  title: string;
  subtitle?: string;
  centerLabel: string;
  centerValue: string | number;
  segments: DonutSegment[];
}) {
  const total = Math.max(1, segments.reduce((acc, s) => acc + Math.max(0, s.value), 0));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-28 h-28 shrink-0">
          <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
            <circle cx="56" cy="56" r={radius} fill="none" stroke="#0B0B0F" strokeWidth="14" />
            {segments.map((seg, i) => {
              const val = Math.max(0, seg.value);
              const segLen = (val / total) * circumference;
              const dashOffset = -cumulative;
              cumulative += segLen;
              return (
                <circle
                  key={i}
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke={BAR_COLOR_HEX[seg.color]}
                  strokeWidth="14"
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-lg font-bold text-white tabular-nums">{centerValue}</span>
            <span className="text-[10px] text-[#A1A1AA]">{centerLabel}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {segments.map((seg, idx) => {
            const pct = Math.round((Math.max(0, seg.value) / total) * 100);
            return (
              <div key={idx} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: BAR_COLOR_HEX[seg.color] }}
                  />
                  <span className="text-white/85 truncate">{seg.label}</span>
                </div>
                <span className="font-mono text-white tabular-nums shrink-0">
                  {seg.value} <span className="text-[#A1A1AA]">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
