import React from "react";

interface AdminPageHeaderProps {
  category?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

/**
 * Unified, compact header primitive for every Admin Panel tab.
 */
export function AdminPageHeader({
  category,
  title,
  description,
  actions,
  badge,
  className = "",
}: AdminPageHeaderProps) {
  return (
    <header className={`admin-page-head ${className}`}>
      <div className="admin-page-head-copy">
        {category && <span className="admin-page-head-kicker">{category}</span>}
        <div className="admin-page-head-title-row">
          <h1 className="admin-page-head-title">{title}</h1>
          {badge}
        </div>
        {description && <p className="admin-page-head-desc">{description}</p>}
      </div>
      {actions && <div className="admin-page-head-actions">{actions}</div>}
    </header>
  );
}
