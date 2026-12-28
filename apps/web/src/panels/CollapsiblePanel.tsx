import { useEffect, useState, type ReactNode } from 'react';

type Props = {
  storageKey: string;
  title: ReactNode;
  children: ReactNode;
  className?: string;
  peek?: ReactNode;
  defaultOpen?: boolean;
  remember?: boolean;
  openOnChange?: unknown;
};

/** A right sidebar section whose open state is remembered in this browser. */
export function CollapsiblePanel({ storageKey, title, children, className = '', peek, defaultOpen = true, remember = true, openOnChange }: Props) {
  const [open, setOpen] = useState(() => {
    if (!remember) return defaultOpen;
    try {
      const saved = localStorage.getItem(storageKey);
      return saved === null ? defaultOpen : saved === '1';
    } catch {
      return defaultOpen;
    }
  });
  useEffect(() => {
    if (openOnChange !== undefined) setOpen(true);
  }, [openOnChange]);
  const toggle = () => setOpen((wasOpen) => {
    const next = !wasOpen;
    if (remember) {
      try { localStorage.setItem(storageKey, next ? '1' : '0'); } catch { /* storage may be unavailable */ }
    }
    return next;
  });
  return (
    <section className={`panel collapsible-panel ${className} ${open ? 'open' : ''}`}>
      <button className="victory-head" onClick={toggle} aria-expanded={open}>
        {title}
        {!open && peek && <span className="victory-peek">{peek}</span>}
        <span className="victory-chev" aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="collapsible-body">{children}</div>}
    </section>
  );
}
