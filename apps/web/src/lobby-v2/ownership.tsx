import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { productById } from '@asl/content';
import { t } from '../i18n';

// No Firebase here: the notice is shown by screens (the briefing's map) that load without it. The proof itself is
// read by `useEntitlement`.


export const verifyPath = (product: string) => `/app/starter-kit/verify/${product}`;

/** The shop page for a product, opened beside the app. */
export function BuyLink({ product }: { product: string }) {
  const url = productById(product)?.buyUrl;
  if (!url) return null;
  return (
    <a className="ownership-buy" href={url} target="_blank" rel="noopener noreferrer">
      {t('lobby.ownership.buy')} ↗
    </a>
  );
}

type Missing = 'you' | 'opponent' | 'both';

/**
 * Why a game cannot start: whose proof of ownership is missing, a way to give one's own, and where to buy the
 * module. Inline content only, so it may sit inside a paragraph.
 */
export function OwnershipNotice({ product, missing }: { product: string; missing: Missing }) {
  const name = productById(product)?.name ?? product;
  return (
    <span className="ownership-notice">
      <span>{t(`lobby.ownership.missing.${missing}`, { name })}</span>{' '}
      {missing !== 'opponent' && (
        <>
          <Link to={verifyPath(product)}>{t('lobby.ownership.verify')}</Link>{' '}
        </>
      )}
      <BuyLink product={product} />
    </span>
  );
}

/** The text of a failed call, or the ownership notice when a seat's proof of ownership was missing. */
export function callError(e: unknown): ReactNode {
  const details = (e as { details?: { code?: string; product?: string; missing?: Missing } }).details;
  if (details?.code === 'ownership' && details.product && details.missing)
    return <OwnershipNotice product={details.product} missing={details.missing} />;
  return (e as { message?: string } | null)?.message ?? String(e);
}
