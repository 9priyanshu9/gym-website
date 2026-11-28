'use client';

import React from 'react';
import { ExerciseTrendPoint } from '@/lib/progress';

interface ProgressChartProps {
  exerciseName: string;
  points: ExerciseTrendPoint[];
}

export function ProgressChart({ exerciseName, points }: ProgressChartProps) {
  if (points.length === 0) {
    return (
      <div className="h-[220px] border border-dashed border-[#D4D4CE] bg-[#F7F7F5] flex items-center justify-center p-6 text-center">
        <p className="text-sm text-[#52565E]">
          Log at least one weighted session for {exerciseName || 'a lift'} to chart your estimated 1RM progression.
        </p>
      </div>
    );
  }

  const width = 620;
  const height = 230;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 32;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const values = points.map((p) => p.estimatedOneRepMax);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minVal = Math.max(0, Math.floor((rawMin - 15) / 10) * 10);
  const maxVal = Math.ceil((rawMax + 15) / 10) * 10;
  const range = Math.max(10, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (points.length - 1)) * innerW;
    const y = padTop + innerH - ((pt.estimatedOneRepMax - minVal) / range) * innerH;
    return { x, y, pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

  const yTicks = [minVal, Math.round(minVal + range / 2), maxVal];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${exerciseName} estimated 1RM progression chart`}
        className="w-full h-auto min-w-[360px]"
      >
        {/* Horizontal hairline grid lines */}
        {yTicks.map((tick) => {
          const y = padTop + innerH - ((tick - minVal) / range) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E2E2DE"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#52565E"
                className="tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Progression line */}
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#195338"
            strokeWidth="2.25"
            points={polylinePoints}
          />
        )}

        {/* Data points & date labels */}
        {coords.map(({ x, y, pt }) => (
          <g key={`${pt.loggedDate}-${pt.estimatedOneRepMax}`}>
            <circle cx={x} cy={y} r="4.5" fill="#FFFFFF" stroke="#195338" strokeWidth="2.25" />
            <text
              x={x}
              y={y - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#141517"
              className="tabular-nums"
            >
              {pt.estimatedOneRepMax} lb
            </text>
            <text
              x={x}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="#52565E"
              className="tabular-nums"
            >
              {pt.loggedDate.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
