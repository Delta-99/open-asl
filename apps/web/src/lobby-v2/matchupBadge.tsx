import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Map as MlMap } from 'maplibre-gl';
import { scenarioById } from '@asl/content';
import { Emblem } from '../fx/TurnChit';
import { t } from '../i18n';

/** The Axis nations; every other counter nationality is on the Allied side. */
const AXIS = new Set(['ge', 'it', 'ja', 'ax']);
/** Counter colour of each nationality (the --ge, --ru… tokens), the chit an emblem sits on. */
const CHIT: Record<string, string> = { ge: '#86acd0', ru: '#d0a24e', am: '#9cbb4e', br: '#d9c38a', al: '#8fb36a', it: '#aab4ba', ja: '#e9c22a', ch: '#8fb8cc' };

/** A scenario's two sides as counter nationalities, Allied first, Axis second (the order the badge reads). */
export function matchupOf(scenarioId: string): string[] {
  const nations = [...new Set((scenarioById(scenarioId)?.sides ?? []).map((s) => s.nationality))];
  return nations.sort((a, b) => Number(AXIS.has(a)) - Number(AXIS.has(b)));
}

/** The map image id of a matchup's badge; the locked one marks a scenario from a product the account does not own. */
export const badgeId = (nations: string[], locked = false) => `vs-${nations.join('-')}${locked ? '-locked' : ''}`;

const LOCKED_CHIT = '#6b6d66';
const LOCKED_RIM = '#8a8b80';

const R = 15;
const W = 60;
const H = 34;

/** One nation's chit: its counter colour, its emblem, a brass rim. */
function Chit({ nation, cx, locked }: { nation: string; cx: number; locked?: boolean }) {
  return (
    <g transform={`translate(${cx},${H / 2})`} opacity={locked ? 0.8 : 1}>
      <circle r={R} fill={locked ? LOCKED_CHIT : (CHIT[nation] ?? '#b9b09a')} stroke={locked ? LOCKED_RIM : '#f0cf72'} strokeWidth="1.8" />
      <circle r={R - 2.6} fill="none" stroke="#10140f" strokeOpacity="0.35" strokeWidth="1" />
      <g transform="scale(0.5)">
        <Emblem side={nation} />
      </g>
    </g>
  );
}

/**
 * The matchup badge: the two sides' chits overlapping, Allied left and Axis right, with a "VS" seal where they
 * meet, so the atlas shows who fights whom at a glance. A one-nation scenario gets its single chit.
 */
function Badge({ nations, locked = false }: { nations: string[]; locked?: boolean }) {
  const [a, b] = nations;
  const rim = locked ? LOCKED_RIM : '#f0cf72';
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={W * 2} height={H * 2} viewBox={`0 0 ${W} ${H}`}>
      <ellipse cx={W / 2} cy={H / 2 + 2.5} rx={W / 2 - 2} ry={R} fill="#000" fillOpacity="0.45" />
      {b ? (
        <>
          <Chit nation={b} cx={W - R - 1.5} locked={locked} />
          <Chit nation={a!} cx={R + 1.5} locked={locked} />
          <g transform={`translate(${W / 2},${H / 2})`}>
            <path d="M0,-9.5 L9.5,0 L0,9.5 L-9.5,0 Z" fill="#10140f" stroke={rim} strokeWidth="1.4" />
            <text y="2.9" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="7.8" fill={rim}>
              {t('lobby.matchupBadge.vs')}
            </text>
          </g>
        </>
      ) : (
        <Chit nation={a ?? '?'} cx={W / 2} locked={locked} />
      )}
      {locked && (
        <g transform={`translate(${W - 7},7)`}>
          <circle r="6.5" fill="#2a2d27" stroke={LOCKED_RIM} strokeWidth="1" />
          <path d="M-2.6,-0.6 V-2 a2.6,2.6 0 0 1 5.2,0 V-0.6 h0.8 V4 H-3.4 V-0.6 Z M-1.3,-0.6 h2.6 V-2 a1.3,1.3 0 0 0 -2.6,0 Z" fill="#d8d0b4" fillRule="evenodd" />
        </g>
      )}
    </svg>
  );
}

/** The badge as SVG markup (rendered once per matchup, off screen). */
function badgeSvg(nations: string[], locked: boolean): string {
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(<Badge nations={nations} locked={locked} />));
  const svg = host.innerHTML;
  root.unmount();
  return svg;
}

/** Add the badge images the map does not have yet, plain and locked; resolves once they are all usable by a symbol layer. */
export async function addMatchupBadges(map: MlMap, matchups: string[][]): Promise<void> {
  const todo = new Map(matchups.flatMap((n) => [false, true].map((locked) => [badgeId(n, locked), { n, locked }] as const)));
  await Promise.all(
    [...todo].map(async ([id, { n: nations, locked }]) => {
      if (map.hasImage(id)) return;
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(badgeSvg(nations, locked))}`;
      await img.decode();
      if (!map.hasImage(id)) map.addImage(id, img, { pixelRatio: 2 });
    }),
  );
}

/** The map image id of a Campaign Game's plaque. */
export const plaqueId = (locked: boolean) => (locked ? 'campaign-plaque-locked' : 'campaign-plaque');

/**
 * A Campaign Game's marker: a crimson hexagonal plaque in a brass rim with a star, and a "Campaign" banner under it, so
 * it never reads as one more scenario. The locked one is grey, for a product the account does not own.
 */
function plaqueSvg(locked: boolean, banner: string): string {
  const fill = locked ? ['#5d5f58', '#3c3e38'] : ['#9a2a22', '#5a1410'];
  const rim = locked ? LOCKED_RIM : '#f0cf72';
  const star = locked ? '#c9c4ae' : '#f0cf72';
  const text = banner.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="168" viewBox="0 0 84 84">
<defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill[0]}"/><stop offset="1" stop-color="${fill[1]}"/></linearGradient></defs>
<ellipse cx="42" cy="66" rx="30" ry="6" fill="#000" fill-opacity=".45"/>
<path d="M24 4h36l18 30-18 30H24L6 34Z" fill="url(#p)" stroke="${rim}" stroke-width="3"/>
<path d="M27 10h30l14.5 24L57 58H27L12.5 34Z" fill="none" stroke="${rim}" stroke-width="1.2" opacity=".7"/>
<path d="m42 16 4.6 10 10.9 1.2-8.1 7.4 2.2 10.8L42 40.1l-9.6 5.3 2.2-10.8-8.1-7.4 10.9-1.2z" fill="${star}"/>
<rect x="9" y="56" width="66" height="17" rx="1.5" fill="${locked ? '#3c3e38' : '#561410'}" stroke="${rim}" stroke-width="1.2"/>
<text x="42" y="68.2" text-anchor="middle" font-family="Oswald, Arial Narrow, Arial, sans-serif" font-weight="700" font-size="9.5" letter-spacing="1.6" fill="${rim}">${text}</text>
</svg>`;
}

/** Add both Campaign Game plaques to the map. */
export async function addCampaignPlaques(map: MlMap): Promise<void> {
  await Promise.all(
    [false, true].map(async (locked) => {
      const id = plaqueId(locked);
      if (map.hasImage(id)) return;
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(plaqueSvg(locked, t('lobby.facts.campaignBanner').toUpperCase()))}`;
      await img.decode();
      if (!map.hasImage(id)) map.addImage(id, img, { pixelRatio: 2 });
    }),
  );
}
