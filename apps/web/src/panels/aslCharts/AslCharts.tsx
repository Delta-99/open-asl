import { useState, type ReactNode } from 'react';
import { t } from '../../i18n';
import type { AslBlock, AslCard, AslCell, AslDrm, AslEngineCard, AslTab, AslTable } from './model';

/*
 * Draws one full ASL binder section from its data (model.ts), with the binder's own card, DRM-list and table styles.
 * The cards drawn from the engine's tables (the IFT, the CCT) come from the binder (Charts.tsx), as `engine`.
 */

export function AslTabBody({
  tab,
  engine,
}: {
  tab: AslTab;
  engine: Record<AslEngineCard['engine'], () => ReactNode>;
}) {
  // A wide card spans the page; the cards between two wide ones are packed into columns (masonry), so a short card
  // does not leave the height of its tallest neighbour empty below it, as a grid row would.
  const runs: { wide: boolean; items: { item: AslTab['cards'][number]; key: number }[] }[] = [];
  tab.cards.forEach((item, key) => {
    const wide = 'engine' in item ? WIDE_ENGINE_CARDS.has(item.engine) : !!item.wide;
    const last = runs[runs.length - 1];
    if (!wide && last && !last.wide) last.items.push({ item, key });
    else runs.push({ wide, items: [{ item, key }] });
  });
  const draw = ({ item, key }: { item: AslTab['cards'][number]; key: number }) =>
    'engine' in item ? <EngineSlot key={key} draw={engine[item.engine]} /> : <AslCardView key={key} card={item} />;
  return (
    <div className="ch-asl-page">
      {runs.map((run, i) => (
        <div key={i} className={run.wide ? 'ch-asl-wide' : 'ch-asl-pack'}>
          {run.items.map(draw)}
        </div>
      ))}
    </div>
  );
}

/** The engine's cards drawn across the page (the IFT and the CCT are big tables). */
const WIDE_ENGINE_CARDS: ReadonlySet<AslEngineCard['engine']> = new Set(['ift', 'cct']);

function EngineSlot({ draw }: { draw: () => ReactNode }) {
  return <>{draw()}</>;
}

function AslCardView({ card }: { card: AslCard }) {
  return (
    <section className={`ch-card ${card.wide ? 'wide' : ''}`}>
      <header>
        <h3>{t(card.title)}</h3>
        {card.ref && <span className="ch-ref">{card.ref}</span>}
      </header>
      {card.blocks.map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </section>
  );
}

function Block({ block }: { block: AslBlock }) {
  if ('drm' in block) return <DrmRows rows={block.drm} />;
  if ('table' in block) return <TableView table={block.table} />;
  if ('bullets' in block)
    return (
      <ul className={`ch-bullets asl${block.bullets.length > 12 ? ' long' : ''}`}>
        {block.bullets.map((b, i) => (
          <li key={i}>
            {(b.lead || b.leadText) && <b>{b.lead ?? t(b.leadText!)} </b>}
            {t(b.text)}
            {b.ref && <span className="ch-ref inline">{b.ref}</span>}
          </li>
        ))}
      </ul>
    );
  if ('sub' in block) return <h4 className="ch-sub">{t(block.sub)}</h4>;
  return <p className="ch-foot">{t(block.note)}</p>;
}

/** Good for the roller (negative DRM) reads green, bad reads red; others stay neutral. */
function tone(v = ''): string {
  if (/^[-−]\d/.test(v)) return 'neg';
  if (/^\+\d/.test(v)) return 'pos';
  return '';
}

function DrmRows({ rows }: { rows: AslDrm[] }) {
  return (
    <table className="ch-drm asl">
      <tbody>
        {rows.map((r, i) => {
          if ('group' in r)
            return (
              <tr key={i} className="grp">
                <th colSpan={3}>{t(r.group)}</th>
              </tr>
            );
          const v = r.vText ? t(r.vText) : (r.v ?? '');
          return (
            <tr key={i}>
              <td className={`v ${tone(v)}`}>{v}</td>
              <td className="l">
                {t(r.label)}
                {r.note && <span className="note">{t(r.note)}</span>}
              </td>
              <td className="r">{r.ref}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const cellText = (c: AslCell) => (typeof c === 'string' ? c : c.k ? t(c.k) : (c.v ?? ''));

function TableView({ table }: { table: AslTable }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  // A cell holding a phrase rather than a number or code wraps, so a notes column does not push the table off the card.
  const cls = (c: AslCell, extra = '') => {
    const words = cellText(c).length > 24 && /[a-z]{3,}/.test(cellText(c)) ? 'txt' : '';
    if (typeof c === 'string') return [words, extra].filter(Boolean).join(' ') || undefined;
    return (
      [c.red ? 'red' : '', c.tone ? `res-${c.tone}` : '', words, extra].filter(Boolean).join(' ') ||
      undefined
    );
  };
  const span = (c: AslCell) => (typeof c === 'string' ? {} : { colSpan: c.span, rowSpan: c.rows });
  return (
    <div className="ch-scroll">
      <table className="ch-mini ch-asl" onMouseLeave={() => setHover(null)}>
        {table.head && (
          <thead>
            {table.head.map((row, ri) => (
              <tr key={ri}>
                {row.map((c, ci) => (
                  <th
                    key={ci}
                    className={cls(c, table.crosshair && hover?.[1] === ci ? 'hl' : '')}
                    {...span(c)}
                  >
                    {cellText(c)}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
        )}
        <tbody>
          {table.rows.map((row, ri) => (
            <tr key={ri} className={table.crosshair && hover?.[0] === ri ? 'hl' : undefined}>
              {row.map((c, ci) => {
                const head = (table.rowHead && ci === 0) || (typeof c !== 'string' && c.head);
                const on = table.crosshair && (hover?.[0] === ri || hover?.[1] === ci) ? 'hl' : '';
                const props = {
                  className: cls(c, on),
                  ...span(c),
                  onMouseEnter: table.crosshair ? () => setHover([ri, ci]) : undefined,
                };
                return head ? (
                  <th key={ci} {...props}>
                    {cellText(c)}
                  </th>
                ) : (
                  <td key={ci} {...props}>
                    {cellText(c)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
