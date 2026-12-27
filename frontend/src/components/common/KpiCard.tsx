import React from "react";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: {
    text: string;
    type?: "positive" | "neutral" | "negative" | "info";
  };
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  badge,
}) => {
  return (
    <article className="kpi-card">
      <div className="kpi-card-top">
        <span className="kpi-label">{label}</span>
        {icon && <div className="kpi-icon-wrapper">{icon}</div>}
      </div>
      <h2 className="kpi-value">{value}</h2>
      <div className="kpi-card-bottom">
        {subtitle && <small className="kpi-subtitle">{subtitle}</small>}
        {badge && (
          <span className={`kpi-badge badge-${badge.type ?? "info"}`}>
            {badge.text}
          </span>
        )}
      </div>
    </article>
  );
};
