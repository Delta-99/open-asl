import { useMemo, useState } from 'react';
import { ALL_SCENARIOS, COLLECTIBLE_PRODUCTS, SERIES_NAME, productById, type ProductDef } from '@asl/content';
import type { PublicProfileDoc } from '@asl/platform';
import { LockIcon, OwnershipActions, ProductCover } from '../lobby-v2/ProductCover';
import { t } from '../i18n';
import { isListed } from '../scenarioCatalog';
import '../lobby-v2/collection.css';

/** How many covers a series shows before "Show all", in the shelf and the list. */
const SHELF_ROW = 6;
const LIST_ROWS = 12;
const PUBLIC_ROW = 8;

type Show = 'all' | 'owned' | 'not';
type View = 'shelf' | 'list';

/** What a product holds: its encoded scenarios and Campaign Games, or what the box lists for one not encoded yet. */
function contentsLine(p: ProductDef): string {
  const own = ALL_SCENARIOS.filter((s) => s.product === p.id && isListed(s));
  const scenarios = own.length ? own.filter((s) => !s.campaign).length : (p.contents?.scenarios ?? 0);
  const campaigns = own.length ? own.filter((s) => s.campaign).length : (p.contents?.campaignGames ?? 0);
  if (!scenarios && !campaigns) return '';
  return campaigns === 0 ? t('lobby.collection.contents', { count: scenarios }) : campaigns === 1 ? t('lobby.collection.contentsCg', { count: scenarios }) : t('lobby.collection.contentsCgs', { count: scenarios, cg: campaigns });
}

/** Products grouped by series, in catalogue order. */
function bySeries(products: ProductDef[]): [string, ProductDef[]][] {
  const groups = new Map<string, ProductDef[]>();
  for (const p of products) groups.set(p.series, [...(groups.get(p.series) ?? []), p]);
  return [...groups];
}

/**
 * The products a player has shown they own, on their profile. Everyone sees the covers of what is owned; the player
 * themself also sees the rest of what can be owned, with the ways to verify or buy each, filtered and grouped so that
 * hundreds of products stay easy to find.
 */
export function Collection({ profile, own }: { profile: PublicProfileDoc; own: boolean }) {
  const owned = useMemo(() => new Set(profile.collection ?? []), [profile.collection]);
  return own ? <OwnCollection owned={owned} /> : <PublicCollection owned={owned} />;
}

function PublicCollection({ owned }: { owned: ReadonlySet<string> }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const products = [...owned].map((id) => productById(id)).filter((p): p is ProductDef => !!p);
  return (
    <section className="profile-section">
      <header><div><p className="eyebrow">{t('lobby.collection.eyebrow')}</p><h2>{t('lobby.collection.publicTitle')}</h2></div><div className="collection-stat"><div><b>{products.length}</b> <span>{t('lobby.collection.ownedCount')}</span></div></div></header>
      {products.length === 0 ? <p className="collection-empty">{t('lobby.collection.publicEmpty')}</p> : bySeries(products).map(([series, ps]) => {
        const all = open.has(series) || ps.length <= PUBLIC_ROW;
        return (
          <div key={series} className="collection-series">
            <header><h3>{SERIES_NAME[series as ProductDef['series']]}</h3><span>{ps.length}</span>{ps.length > PUBLIC_ROW && <button type="button" onClick={() => setOpen(toggle(open, series))}>{all ? t('lobby.collection.showFewer') : t('lobby.collection.showAll', { count: ps.length })}</button>}</header>
            <div className="collection-shelf public">{(all ? ps : ps.slice(0, PUBLIC_ROW)).map((p) => <div key={p.id} className="collection-box"><ProductCover product={p.id} /><h4>{p.name}</h4></div>)}</div>
          </div>
        );
      })}
    </section>
  );
}

const toggle = (set: ReadonlySet<string>, key: string): ReadonlySet<string> => {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);
  return next;
};

function OwnCollection({ owned }: { owned: ReadonlySet<string> }) {
  const [search, setSearch] = useState('');
  const [series, setSeries] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [view, setView] = useState<View>('shelf');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const all = COLLECTIBLE_PRODUCTS;
  const seriesIds = [...new Set(all.map((p) => p.series))];
  const words = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const shown = all.filter((p) => (!series || p.series === series)
    && (show === 'all' || (show === 'owned') === owned.has(p.id))
    && words.every((w) => `${p.name} ${p.short} ${p.publisher}`.toLocaleLowerCase().includes(w)));
  // Owned first within a series, then the rest in catalogue order.
  const groups = bySeries(shown).map(([s, ps]) => [s, [...ps].sort((a, b) => Number(owned.has(b.id)) - Number(owned.has(a.id)))] as const);
  const limit = view === 'shelf' ? SHELF_ROW : LIST_ROWS;
  const ownedCount = all.filter((p) => owned.has(p.id)).length;
  return (
    <section className="profile-section">
      <header>
        <div><p className="eyebrow">{t('lobby.collection.eyebrow')}</p><h2>{t('lobby.collection.ownTitle')}</h2></div>
        <div className="collection-stat"><div><b>{ownedCount}</b> <span>{t('lobby.collection.ownedCount')}</span></div><div><b>{all.length}</b> <span>{t('lobby.collection.storeCount')}</span></div></div>
      </header>
      <div className="collection-controls">
        <input id="collection-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('lobby.collection.search')} aria-label={t('lobby.collection.search')} />
        <select id="collection-series" value={series} onChange={(e) => setSeries(e.target.value)} aria-label={t('lobby.collection.series')}>
          <option value="">{t('lobby.collection.allSeries')}</option>
          {seriesIds.map((s) => <option key={s} value={s}>{SERIES_NAME[s]}</option>)}
        </select>
        <div className="collection-seg" role="group" aria-label={t('lobby.collection.show')}>
          {(['all', 'owned', 'not'] as const).map((v) => <button key={v} type="button" className={show === v ? 'on' : ''} aria-pressed={show === v} onClick={() => setShow(v)}>{t(`lobby.collection.show.${v}`)}</button>)}
        </div>
        <div className="collection-seg" role="group" aria-label={t('lobby.collection.view')}>
          {(['shelf', 'list'] as const).map((v) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t(`lobby.collection.view.${v}`)}</button>)}
        </div>
      </div>
      {groups.length === 0 && <p className="collection-empty">{t('lobby.collection.noMatch')}</p>}
      {groups.map(([s, ps]) => {
        const expanded = open.has(s) || ps.length <= limit;
        const items = expanded ? ps : ps.slice(0, limit);
        return (
          <div key={s} className="collection-series">
            <header>
              <h3>{SERIES_NAME[s as ProductDef['series']]}</h3>
              <span>{t('lobby.collection.ofOwned', { n: ps.filter((p) => owned.has(p.id)).length, total: ps.length })}</span>
              {ps.length > limit && <button type="button" onClick={() => setOpen(toggle(open, s))}>{expanded ? t('lobby.collection.showFewer') : t('lobby.collection.showAll', { count: ps.length })}</button>}
            </header>
            {view === 'shelf'
              ? <div className="collection-shelf">{items.map((p) => <Box key={p.id} product={p} owned={owned.has(p.id)} />)}</div>
              : <div className="collection-list">{items.map((p) => <Row key={p.id} product={p} owned={owned.has(p.id)} />)}</div>}
          </div>
        );
      })}
    </section>
  );
}

function Box({ product: p, owned }: { product: ProductDef; owned: boolean }) {
  const soon = p.status === 'coming-soon';
  return (
    <div className={`collection-box ${owned ? '' : 'unowned'}`}>
      <div className="cover-wrap">
        <ProductCover product={p.id} />
        {owned ? <span className="collection-stamp owned">{t('lobby.collection.owned')}</span> : soon ? <span className="collection-stamp soon">{t('lobby.collection.comingSoon')}</span> : <span className="collection-lock"><LockIcon /></span>}
      </div>
      <h4>{p.name}</h4>
      <p>{contentsLine(p)}</p>
      {owned ? <p>{t('lobby.collection.verified')}</p> : <OwnershipActions product={p.id} compact />}
    </div>
  );
}

function Row({ product: p, owned }: { product: ProductDef; owned: boolean }) {
  const soon = p.status === 'coming-soon';
  return (
    <div className="collection-row">
      <ProductCover product={p.id} />
      <div><b>{p.name}</b><small>{[SERIES_NAME[p.series], owned ? t('lobby.collection.owned') : soon ? t('lobby.collection.comingSoon') : t('lobby.collection.notOwned'), contentsLine(p)].filter(Boolean).join(' · ')}</small></div>
      {owned ? <span className="muted">{t('lobby.collection.verified')}</span> : <OwnershipActions product={p.id} />}
    </div>
  );
}
