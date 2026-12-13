// Soople System components used on this page, ported from the design's ds/soople/components/bundle.js.
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

// The orbit mark: a big sky circle, a small slate one, both haloed in glow.
export function Mark({ size = 44, decorative, label, className }: { size?: number; decorative?: boolean; label?: string; className?: string }) {
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label || 'Soople' };
  return (
    <svg className={cx('so-mark', className)} width={size} height={size} viewBox="0 0 44 44" {...a11y}>
      <circle className="so-mark-glow" cx="20" cy="20" r="16" />
      <circle className="so-mark-glow" cx="32" cy="32" r="9" />
      <circle className="so-mark-sky" cx="18" cy="18" r="15" />
      <circle className="so-mark-slate" cx="30" cy="30" r="8.5" />
    </svg>
  );
}

type Pill = { className?: string; children?: ReactNode; href?: string };
type ButtonProps = Pill & { variant?: 'primary' | 'quiet' } & ButtonHTMLAttributes<HTMLButtonElement> & Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'target'>;

export function Button({ variant, className, children, href, target, ...rest }: ButtonProps) {
  const cls = cx('so-btn', variant === 'primary' && 'so-btn-primary', className);
  if (href) return <a className={cls} href={href} target={target}>{children}</a>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

// Category or topic pill. With count: a count disc. With href: a link (active = current page); else a toggle button.
export function Chip({ active, count, className, children, href, ...rest }: Pill & { active?: boolean; count?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = cx('so-chip', active && 'so-chip-active', count != null && 'so-chip-counted', className);
  const kids = [<span key="l">{children}</span>];
  if (count != null) kids.push(<b key="c" className="so-chip-count">{count}</b>);
  if (href) return <a className={cls} href={href} aria-current={active ? 'page' : undefined}>{kids}</a>;
  return <button type="button" className={cls} aria-pressed={!!active} {...rest}>{kids}</button>;
}

export function Tag({ className, children, href }: Pill) {
  const cls = cx('so-tag', className);
  return href ? <a className={cls} href={href}>{children}</a> : <span className={cls}>{children}</span>;
}
