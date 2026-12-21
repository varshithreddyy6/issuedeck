import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

/** Consistent page title + optional action row used across pages. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar__titles">
        <h1 className="topbar__title">{title}</h1>
        {subtitle && <p className="topbar__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="topbar__actions">{actions}</div>}
    </header>
  );
}
