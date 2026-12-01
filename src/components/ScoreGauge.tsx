import React from 'react';
import { LetterGrade } from '../engine/types';

interface ScoreGaugeProps {
  score: number;
  grade: LetterGrade;
  size?: number;
  label?: string;
}

export function getScorePalette(score: number): {
  stroke: string;
  text: string;
  badgeBg: string;
  badgeText: string;
  bar: string;
} {
  if (score >= 88) {
    return {
      stroke: '#059669',
      text: 'text-emerald-600',
      badgeBg: 'bg-emerald-100',
      badgeText: 'text-emerald-800',
      bar: 'bg-emerald-500',
    };
  }
  if (score >= 70) {
    return {
      stroke: '#4f46e5',
      text: 'text-indigo-600',
      badgeBg: 'bg-indigo-100',
      badgeText: 'text-indigo-800',
      bar: 'bg-indigo-500',
    };
  }
  if (score >= 50) {
    return {
      stroke: '#d97706',
      text: 'text-amber-600',
      badgeBg: 'bg-amber-100',
      badgeText: 'text-amber-800',
      bar: 'bg-amber-500',
    };
  }
  return {
    stroke: '#dc2626',
    text: 'text-rose-600',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    bar: 'bg-rose-500',
  };
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  grade,
  size = 128,
  label,
}) => {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const palette = getScorePalette(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-extrabold tracking-tight leading-none ${palette.text}`}>
            {clamped}
          </span>
          <span
            className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${palette.badgeBg} ${palette.badgeText}`}
          >
            {grade}
          </span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs font-semibold text-slate-600">{label}</span>}
    </div>
  );
};
