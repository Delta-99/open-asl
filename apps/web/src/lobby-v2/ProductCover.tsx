import { useState } from 'react';
import { Link } from 'react-router';
import { productById, productCoverPath, verifiable } from '@asl/content';
import { assetUrl } from '../game/assets';
import { t } from '../i18n';
import { verifyPath } from './ownership';
import './collection.css';

/** A product's box art, or its name on a plain cover when the deployment has no picture of it. */
export function ProductCover({ product, className = '' }: { product: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const def = productById(product);
  return (
    <span className={`product-cover ${className}`}>
      {failed ? <span className="product-cover__plain">{def?.name ?? product}</span> : <img src={assetUrl(productCoverPath(product))} alt={def?.name ?? product} loading="lazy" onError={() => setFailed(true)} />}
    </span>
  );
}

/** Verify (where it can be done yet) and buy: every screen that shows a product the account does not own offers both. */
export function OwnershipActions({ product, compact = false }: { product: string; compact?: boolean }) {
  const def = productById(product);
  return (
    <div className={`ownership-actions ${compact ? 'compact' : ''}`}>
      {verifiable(def) ? (
        <Link className="btn primary" to={verifyPath(product)}>{t('lobby.ownership.verify')}</Link>
      ) : (
        <button type="button" className="btn" disabled title={t('lobby.collection.verifyAtLaunch')}>{t('lobby.collection.verifyLater')}</button>
      )}
      {def?.buyUrl && <a className="btn" href={def.buyUrl} target="_blank" rel="noopener noreferrer">{t('lobby.collection.buy')} ↗</a>}
    </div>
  );
}

/** A padlock, for what the account does not own yet. */
export function LockIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden><path d="M6 10V7a6 6 0 0 1 12 0v3h1v12H5V10zm3 0h6V7a3 3 0 0 0-6 0z" /></svg>;
}
