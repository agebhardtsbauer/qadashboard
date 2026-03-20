import React from 'react';

interface Props {
  label: string;
  value: number | string;
  unit?: string;
  color?: 'default' | 'green' | 'red' | 'blue' | 'yellow';
}

export default function MetricCard({ label, value, unit, color = 'default' }: Props) {
  return (
    <div className={`metric-card metric-card--${color}`}>
      <div className="metric-card-label">{label}</div>
      <div className="metric-card-value">
        {value}
        {unit && <span className="metric-card-unit">{unit}</span>}
      </div>
    </div>
  );
}
