import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n';

interface Props {
  title: string;
  onClose?(): void;
  children: ReactNode;
  /** A short label above the title. */
  kicker?: string;
  /** A wider dialog, for side-by-side content. */
  wide?: boolean;
}

/**
 * However a dialog goes (its owner stops rendering it, or it is closed), it leaves with a short fade instead of vanishing:
 * as it unmounts a lifeless copy of it is left in its place to play the exit, then removed. The copy takes no input.
 */
export function useExitGhost<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      // No exit to play where nothing animates (no Web Animations: jsdom, very old browsers) or motion is reduced.
      if (!el || !el.isConnected || typeof window === 'undefined' || typeof el.getAnimations !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.classList.add('leaving');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.removeAttribute('role');
      ghost.querySelectorAll('[role]').forEach((n) => n.removeAttribute('role'));
      el.parentNode?.insertBefore(ghost, el.nextSibling);
      const done = () => ghost.remove();
      ghost.addEventListener('animationend', (e) => e.target === ghost && done());
      setTimeout(done, 400);
    };
  }, []);
  return ref;
}

/** A centred dialog over whatever is on screen; Escape and the backdrop close it when allowed. */
export function Modal({ title, kicker, onClose, children, wide }: Props) {
  const ghost = useExitGhost<HTMLDivElement>();
  useEffect(() => {
    if (!onClose) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(
    <div className="set-backdrop" ref={ghost} onClick={onClose}>
      <div className={`set-panel modal ${wide ? 'wide' : ''}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="set-head">
          <div>
            {kicker && <span className="kicker">{kicker}</span>}
            <h2 className="modal-title">{title}</h2>
          </div>
          {onClose && (
            <button className="ghost" onClick={onClose} aria-label={t('ui.modal.close')}>
              ✕
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
