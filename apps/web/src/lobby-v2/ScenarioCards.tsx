import { useState } from 'react';
import { productById, productCoverPath, scenarioFacts, scenarioName, scenarioNumber, type ScenarioFacts, type SideFacts } from '@asl/content';
import { balanceOf, type ScenarioStatsDoc } from '@asl/platform';
import type { ScenarioDef } from '@asl/rules';
import { assetUrl } from '../game/assets';
import { MapPreview } from '../panels/MapPreview';
import { Paragraphs } from '../panels/Briefing';
import { t, type MessageKey } from '../i18n';
import { balanceText } from './balanceText';
import { ProductCover } from './ProductCover';
import './collection.css';

const CHIT: Record<string, string> = { ge: '#86acd0', ru: '#d0a24e', am: '#9cbb4e', br: '#d9c38a', al: '#8fb36a', it: '#aab4ba', ja: '#e9c22a', ch: '#8fb8cc' };

function SideCard({ role, side }: { role: 'attacker' | 'defender'; side: SideFacts }) {
  return (
    <div className="facts-side">
      <span className="facts-flag" style={{ background: CHIT[side.nationality] ?? '#b9b09a' }}>{side.nationality.toUpperCase()}</span>
      <div><span>{t(role === 'attacker' ? 'lobby.facts.attacker' : 'lobby.facts.defender')}</span><b>{side.name}</b></div>
    </div>
  );
}

/** A special rule's name: the facts give its key, one of these, or a module's own full key (one with a dot). */
type RuleKey = Extract<MessageKey, `lobby.facts.rule.${string}`>;
const ruleName = (key: string): string => t((key.includes('.') ? key : `lobby.facts.rule.${key}`) as RuleKey);

const count = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`);
const yesNo = (v: boolean) => <b className={v ? '' : 'no'}>{t(v ? 'lobby.facts.yes' : 'lobby.facts.no')}</b>;

/** The scenario's facts by type: sides, length, OBA and Night, the order of battle counted, VC types and special rules. */
export function FactsPanel({ facts, campaign = false }: { facts: ScenarioFacts; campaign?: boolean }) {
  const rows = [['lobby.facts.squads', 'squads'], ['lobby.facts.afvs', 'afvs'], ['lobby.facts.guns', 'guns']] as const;
  return (
    <>
      <div className="facts-sides"><SideCard role="attacker" side={facts.attacker} /><SideCard role="defender" side={facts.defender} /></div>
      <div className="facts-grid">
        <div><span>{t(campaign ? 'lobby.facts.cgDates' : 'lobby.facts.turns')}</span><b>{facts.turns}</b></div>
        <div><span>{t('lobby.facts.oba')}</span>{yesNo(facts.oba)}</div>
        <div><span>{t('lobby.facts.night')}</span>{yesNo(facts.night)}</div>
      </div>
      <h4 className="facts-head">{t(campaign ? 'lobby.facts.obStart' : 'lobby.facts.ob')}</h4>
      <table className="facts-ob">
        <thead><tr><th /><th>{t('lobby.facts.attacker')}</th><th>{t('lobby.facts.defender')}</th></tr></thead>
        <tbody>{rows.map(([label, k]) => <tr key={k}><td>{t(label)}</td><td><b>{count(facts.attacker[k])}</b></td><td><b>{count(facts.defender[k])}</b></td></tr>)}</tbody>
      </table>
      {campaign && <p className="facts-note">{t('lobby.facts.obCampaignNote')}</p>}
      <h4 className="facts-head">{t('lobby.facts.vcType')}</h4>
      <div className="facts-vc">{(['exit', 'building', 'area', 'unit', 'los'] as const).map((v) => <span key={v} className={facts.vcTypes.includes(v) ? 'on' : ''}>{t(`lobby.facts.vc.${v}`)}</span>)}</div>
      {facts.rules.length > 0 && <>
        <h4 className="facts-head">{t('lobby.facts.rules')}</h4>
        <div className="facts-rules">{facts.rules.map((r) => (
          <span key={`${r.key}${r.role ?? ''}`}>
            {r.role && <i>{t(r.role === 'attacker' ? 'lobby.facts.roleA' : 'lobby.facts.roleD')}</i>}
            {ruleName(r.key)}
            {r.rule && <em>({r.rule})</em>}
          </span>
        ))}</div>
      </>}
    </>
  );
}

/** Wins by side from the public play record, as a bar, with the balance reading. */
function BalanceBar({ scenario, facts, stats }: { scenario: ScenarioDef; facts: ScenarioFacts; stats: ScenarioStatsDoc | null }) {
  const label = balanceText(stats ? balanceOf(stats) : null, scenario.sides);
  const a = stats?.sideWins[facts.attacker.side] ?? 0;
  const d = stats?.sideWins[facts.defender.side] ?? 0;
  const total = a + d;
  return (
    <div className="facts-balance">
      {total > 0 && (
        <div className="facts-balbar">
          {a > 0 && <div style={{ flexGrow: a, background: CHIT[facts.attacker.nationality] }}>{facts.attacker.name} {a}</div>}
          {d > 0 && <div style={{ flexGrow: d, background: CHIT[facts.defender.nationality] }}>{facts.defender.name} {d}</div>}
        </div>
      )}
      <p>{label ?? (stats ? t('lobby.scenarioExplorer.needed', { n: Math.max(0, 10 - stats.rankedResults) }) : t('lobby.scenarioExplorer.awaiting'))}{stats ? ` · ${t('lobby.facts.rankedResults', { count: stats.rankedResults })}` : ''}</p>
    </div>
  );
}

/** A small picture of the scenario's map for an account without the module: a still, not the playable board. */
function MapStill({ scenario }: { scenario: ScenarioDef }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <><h4 className="facts-head">{t('lobby.facts.map')}</h4><img className="facts-map" src={assetUrl(`scenarios/${scenario.id}.map.webp`)} alt={t('lobby.facts.mapAlt')} loading="lazy" onError={() => setFailed(true)} /></>;
}

/** The first paragraph of the card's history: the scenario's introduction. */
const intro = (s: ScenarioDef) => s.history?.split(/\n\s*\n/)[0]?.trim();

/**
 * A scenario or Campaign Game from a product the account has not shown it owns: its name and number, picture and
 * introduction, and the facts by type (the dialog's header holds the ways to verify or buy). Nothing that needs the product to read: no setup,
 * no units by name, no card text.
 */
export function AbridgedCard({ scenario, stats }: { scenario: ScenarioDef; stats: ScenarioStatsDoc | null }) {
  const facts = scenarioFacts(scenario);
  const product = productById(scenario.product);
  const text = intro(scenario);
  return (
    <div className="abridged">
      <section>
        <div className="abridged-title">
          {scenario.product && <ProductCover product={scenario.product} />}
          <div>
            <span className="abridged-id">{scenarioNumber(scenario)}</span>
            <h2>{scenarioName(scenario)}</h2>
            <p>{[product?.name, scenario.place, scenario.date].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        {scenario.campaign && <CampaignDates scenario={scenario} />}
        {scenario.photo && <img className="abridged-photo" src={assetUrl(scenario.photo.src)} alt={scenario.photo.caption ?? ''} onError={(e) => { e.currentTarget.hidden = true; }} />}
        {text && <p className="abridged-intro">{text}</p>}
        {!scenario.photo && !text && scenario.product && <img className="abridged-cover" src={assetUrl(productCoverPath(scenario.product))} alt={product?.name ?? ''} onError={(e) => { e.currentTarget.hidden = true; }} />}
      </section>
      <section>
        <FactsPanel facts={facts} campaign={!!scenario.campaign} />
        <MapStill scenario={scenario} />
        <h4 className="facts-head">{t('lobby.facts.balance')}</h4>
        <BalanceBar scenario={scenario} facts={facts} stats={stats} />
      </section>
    </div>
  );
}

/** The CG Dates in order, from the first to the last, as a bar. */
function CampaignDates({ scenario }: { scenario: ScenarioDef }) {
  const dates = scenario.campaign?.dates ?? [];
  return (
    <ol className="cg-dates" style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))` }}>
      {dates.map((d, i) => <li key={d.id}><i>{i + 1}</i><b>{d.time ?? d.title}</b><small>{d.id}</small></li>)}
    </ol>
  );
}

/**
 * A Campaign Game for an account that owns it: its own card, apart from a scenario briefing, with its CG Dates, its
 * facts and Victory Conditions and its map (the dialog's header holds the button that starts it).
 */
export function CampaignCard({ scenario }: { scenario: ScenarioDef }) {
  const facts = scenarioFacts(scenario);
  const product = productById(scenario.product);
  return (
    <div className="cg-card">
      <header className="cg-hero" style={scenario.product ? { ['--cover' as string]: `url(${assetUrl(productCoverPath(scenario.product))})` } : undefined}>
        <span className="cg-kind"><svg viewBox="0 0 24 24" aria-hidden><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" /></svg>{t('lobby.facts.campaignKind')}</span>
        <h2>{scenarioName(scenario)}</h2>
        <p>{[product?.name, scenario.place, scenario.date].filter(Boolean).join(' · ')}</p>
        <p className="cg-lede">{t('lobby.facts.campaignLede', { n: facts.turns })}</p>
        <CampaignDates scenario={scenario} />
      </header>
      <div className="abridged">
        <section>
          <FactsPanel facts={facts} campaign />
          <h4 className="facts-head">{t('lobby.facts.victory')}</h4>
          <div className="cg-victory">{scenario.victoryText && <Paragraphs text={scenario.victoryText} />}</div>
        </section>
        <section>
          <h4 className="facts-head first">{t('lobby.facts.map')}</h4>
          <div className="cg-map"><MapPreview scenario={scenario} width={640} height={420} /></div>
        </section>
      </div>
    </div>
  );
}
