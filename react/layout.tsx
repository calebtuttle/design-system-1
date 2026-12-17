import type React from 'react';
import { cx } from './utils.js';

export type DensityMode = 'medium' | 'compact';

export interface ContainerProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'main' | 'div' | 'section';
  density?: DensityMode;
}

export function Container({
  as: Tag = 'main',
  density,
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <Tag
      className={cx('ds-container', className)}
      data-density={density === 'compact' ? 'compact' : undefined}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface TopbarProps extends React.HTMLAttributes<HTMLElement> {
  brand?: React.ReactNode;
  brandHref?: string;
  nav?: React.ReactNode;
  actions?: React.ReactNode;
}

export function Topbar({
  brand,
  brandHref = '#',
  nav,
  actions,
  className,
  children,
  ...props
}: TopbarProps) {
  return (
    <header className={cx('ds-topbar', className)} {...props}>
      <div className="ds-topbar-inner">
        {brand !== undefined && (
          <a href={brandHref} className="ds-brand">
            <span className="ds-brand-mark" aria-hidden="true" />
            {brand}
          </a>
        )}
        {nav}
        {actions && <div className="ds-row">{actions}</div>}
        {children}
      </div>
    </header>
  );
}

export interface NavProps extends React.HTMLAttributes<HTMLElement> {}

export function Nav({ className, ...props }: NavProps) {
  return <nav className={cx('ds-nav', className)} {...props} />;
}

export interface NavLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean;
}

export function NavLink({ active, className, ...props }: NavLinkProps) {
  return (
    <a
      className={cx('ds-nav-link', active && 'is-active', className)}
      aria-current={active ? 'page' : undefined}
      {...props}
    />
  );
}

export interface PageHeadProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
}

export function PageHead({ title, subtitle, meta, className, ...props }: PageHeadProps) {
  return (
    <div className={cx('ds-page-head', className)} {...props}>
      <div>
        <h1 className="ds-page-title">{title}</h1>
        {subtitle && <p className="ds-page-sub">{subtitle}</p>}
      </div>
      {meta}
    </div>
  );
}

export interface HeadMetaProps extends React.HTMLAttributes<HTMLSpanElement> {}

export function HeadMeta({ className, ...props }: HeadMetaProps) {
  return <span className={cx('ds-head-meta', className)} {...props} />;
}

export interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: '2' | '3' | '4' | 'main' | 'sidebar';
}

export function Grid({ variant, className, ...props }: GridProps) {
  return <div className={cx('ds-grid', variant && `ds-grid-${variant}`, className)} {...props} />;
}

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  as?: 'div' | 'section' | 'article' | 'aside';
  subtle?: boolean;
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

export function Card({
  as: Tag = 'div',
  subtle,
  title,
  description,
  actions,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <Tag className={cx(subtle ? 'ds-card-subtle' : 'ds-card', className)} {...props}>
      {(title || description || actions) && (
        <div className="ds-card-head">
          <div>
            {title && <h2 className="ds-card-title">{title}</h2>}
            {description && <p className="ds-card-desc">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </Tag>
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ds-card-body', className)} {...props} />;
}
