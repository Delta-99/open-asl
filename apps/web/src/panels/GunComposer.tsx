import type { IfePreview, ThPreview } from '../game/ordnance';
import { drmHeadline } from '../game/targetDrm';
import { t, tx } from '../i18n';

interface Props {
  /** The Gun's name and the manning unit's. */
  gunLabel: string;
  mannedBy: string | null;
  targetType: string;
  /** The ammunition announced ("HE", "Smoke"…) and its Depletion Number when limited (SK4 6.2). */
  ammo: string | null;
  depletion?: number;
  intensive: boolean;
  /** A Light Mortar (SK4 4.5): possessed rather than manned, no Covered Arc. */
  light?: boolean;
  /** A LATW: its Critical Hit is an original 2 that hits, as on the Area Target Type (SK4 6.1). */
  chOnOriginal2?: boolean;
  target: string | null;
  preview: ThPreview | null;
  /** The IFE shot's preview: on the IFT like a MG (ASLRB C2.29), its FP, column and DRM. */
  ife?: IfePreview | null;
  onCancel(): void;
  /** Fire at the previewed target (the Area Target Type may fire at any hex, SK4 6.11). */
  onFire?(): void;
  /** Leaders in the weapon's hex, each with why he may not modify its To Hit DR (null: he may). */
  leaders?: { id: string; label: string; why: string | null }[];
  /** The leader directing the shot, if any. */
  director?: string;
  onDirector?(id: string | null): void;
  /**
   * A SMC's crew-served Gun fired by two SMC (ASLRB A21.13): the second one's name, or null until he is picked on the map.
   * Absent for any other shot.
   */
  secondSmc?: string | null;
  /** Full ASL Canister (ASLRB C8.4): the picked vertex's preview, null until one is picked; `vertex` its name. */
  canister?: { illegal: string | null; fp: number; halvings: string[]; locs: { loc: string; fp: number; column: number | null; drm: number; los: boolean; note?: string }[] } | null;
  vertex?: string;
}

/** The side panel while a Gun is lined up: its target type, the To Hit number and the DRM a shot would take. */
export function GunComposer({ gunLabel, mannedBy, targetType, ammo, depletion, intensive, light, chOnOriginal2, target, preview, ife, onCancel, onFire, leaders, director, onDirector, secondSmc, canister, vertex }: Props) {
  return (
    <div className="composer gun-composer">
      <div className="row">
        <span>{t('panels.gunComposer.firing')}</span>
        <b>{gunLabel}{mannedBy ? <span className="muted"> · {t(light ? 'panels.gunComposer.possessedBy' : 'panels.gunComposer.mannedBy', { unit: mannedBy })}</span> : null}</b>
      </div>
      {secondSmc !== undefined && (
        <div className="row">
          <span>Fired with</span>
          <b>{secondSmc ?? <span className="muted">pick the second SMC on the map: right-click his counter</span>}{secondSmc ? <span className="muted"> · as a non-qualified MMC (A21.13)</span> : null}</b>
        </div>
      )}
      <div className="row">
        <span>{t('panels.gunComposer.targetType')}</span>
        <b>{targetType}{intensive ? ` · ${t('panels.gunComposer.intensive')}` : ''}</b>
      </div>
      {ammo && (
        <div className="row">
          <span>{t('panels.gunComposer.ammunition')}</span>
          <b>
            {ammo}
            {depletion !== undefined && <span className="muted"> · {t(targetType === 'CAN' ? 'panels.gunComposer.depletionCan' : 'panels.gunComposer.depletion', { n: depletion })}</span>}
          </b>
        </div>
      )}
      {onDirector && <DirectorPicker leaders={leaders ?? []} {...(director ? { director } : {})} onDirector={onDirector} />}
      {(targetType === 'CAN' ? vertex : target) && (
        <div className="row">
          <span>{t('panels.gunComposer.target')}</span>
          <b>{targetType === 'CAN' ? vertex : target}</b>
        </div>
      )}
      {preview && targetType !== 'IFE' && targetType !== 'CAN' && (
        <div className="preview">
          <div className="big">
            {tx('panels.gunComposer.th', { th: <b>{preview.th ?? '—'}</b> })}{preview.red ? <span className="muted"> {t('panels.gunComposer.red')}</span> : null} · {t('panels.gunComposer.drm', { drm: `${preview.drm >= 0 ? '+' : ''}${preview.drm}` })}
            {preview.hitOn !== null && (
              <span className="muted">
                {' '}
                ·{' '}
                {/* On the Area Target Type a Critical Hit is an original 2 that hits (SK4 6.1). */}
                {targetType === 'ATT' || chOnOriginal2
                  ? t(preview.hitOn >= 2 ? 'panels.gunComposer.hitsOnCh2' : 'panels.gunComposer.hitsOn', { n: preview.hitOn })
                  : preview.ch !== null
                    ? t('panels.gunComposer.hitsOnCh', { n: preview.hitOn, ch: preview.ch - preview.drm })
                    : t('panels.gunComposer.hitsOn', { n: preview.hitOn })}
              </span>
            )}
          </div>
          {/* Full ASL: the C3 Basic TH# and the C4 modifications that make the Modified TH# (ASLRB C3.3, C4.5). */}
          {preview.basic !== undefined && (
            <div className="muted">{t('panels.gunComposer.basicTh', { basic: preview.basic, mods: preview.thMods?.length ? preview.thMods.join(' · ') : t('panels.gunComposer.noC4') })}</div>
          )}
          {/* Full ASL: an Original 2 that waits on a subsequent dr (ASLRB C3.6, C3.7). */}
          {preview.originalTwo && (
            <div className="muted">
              {preview.originalTwo.kind === 'improbable'
                ? t('panels.gunComposer.improbable')
                : preview.originalTwo.kind === 'lowestOnly'
                  ? t('panels.gunComposer.lowestOnly')
                  : t('panels.gunComposer.originalTwoItt', { half: preview.originalTwo.half ?? 0 })}
            </div>
          )}
          {preview.ift && (
            <div className="ift-fp">
              {tx('panels.gunComposer.iftFp', { fp: <b>{t('panels.gunComposer.fp', { n: preview.ift.fp })}</b> })}
              {preview.ift.ch !== null && preview.ift.ch !== preview.ift.fp ? <span className="muted"> · {t('panels.gunComposer.chFp', { n: preview.ift.ch })}</span> : null}
            </div>
          )}
          {preview.also?.map((line) => (
            <div key={line} className="muted">
              {line}
            </div>
          ))}
          {preview.caChange > 0 && <div className="muted">{t('panels.gunComposer.turns', { count: preview.caChange })}</div>}
          {preview.caseKHitOn !== undefined && <div className="muted">{t('panels.gunComposer.caseK', { n: preview.caseKHitOn })}</div>}
          {preview.concealedTarget && <div className="muted">{t('panels.gunComposer.concealed')}</div>}
          {targetType === 'VTT' && preview.tk === null && !preview.concealedTarget && !preview.illegal && <div className="error">{t('panels.gunComposer.noVehicle')}</div>}
          {preview.deliberateImmobilization && <div className="muted">{t('panels.gunComposer.deliberateImmobilization')}</div>}
          {preview.tk && !preview.deliberateImmobilization && (
            <div className="tk">
              <div>
                <b>{preview.tk.wreck ? t('panels.gunComposer.wreckTarget', { name: preview.tk.target }) : preview.tk.target}</b> · {preview.tk.tk !== null ? t('panels.gunComposer.toKill', { tk: preview.tk.tk }) : t('panels.gunComposer.toKillNone')}
              </div>
              <div className="muted">
                {preview.tk.turretType !== 'NT'
                  ? t('panels.gunComposer.hullTurretAf', { front: preview.tk.hull.front, side: preview.tk.hull.side, rear: preview.tk.hull.rear, turretFront: preview.tk.turret.front, turretSide: preview.tk.turret.side, turretRear: preview.tk.turret.rear })
                  : t('panels.gunComposer.hullAf', { front: preview.tk.hull.front, side: preview.tk.hull.side, rear: preview.tk.hull.rear })}
              </div>
              {preview.tk.tk !== null && preview.tk.drCount !== undefined && <div className="muted">{t('panels.gunComposer.tkDrCount', { count: preview.tk.drCount })}</div>}
              {preview.tk.tk !== null && (
                <div className="muted">
                  {preview.tk.wreck
                    ? preview.tk.turretType !== 'NT'
                      ? t('panels.gunComposer.finalTkWreckTurret', { front: preview.tk.tk - preview.tk.hull.front, side: preview.tk.tk - preview.tk.hull.side, turretFront: preview.tk.tk - preview.tk.turret.front, turretSide: preview.tk.tk - preview.tk.turret.side })
                      : t('panels.gunComposer.finalTkWreck', { front: preview.tk.tk - preview.tk.hull.front, side: preview.tk.tk - preview.tk.hull.side })
                    : preview.tk.turretType !== 'NT'
                    ? t('panels.gunComposer.finalTkTurret', { front: preview.tk.tk - preview.tk.hull.front, side: preview.tk.tk - preview.tk.hull.side, turretFront: preview.tk.tk - preview.tk.turret.front, turretSide: preview.tk.tk - preview.tk.turret.side })
                    : t('panels.gunComposer.finalTk', { front: preview.tk.tk - preview.tk.hull.front, side: preview.tk.tk - preview.tk.hull.side })}
                </div>
              )}
            </div>
          )}
          <div className="muted">{[...preview.parts, t('panels.gunComposer.losChecked')].join(' · ')}</div>
          {preview.illegal && <div className="error">{preview.illegal}</div>}
        </div>
      )}
      {targetType === 'IFE' && ife && (
        <div className="preview">
          <div className="big">
            {ife.fp} FP → <b>{ife.column ?? '—'}</b> col · DRM {drmHeadline(ife.drmRange)}
          </div>
          <div className="muted">{[...ife.parts, t('panels.gunComposer.losChecked')].join(' · ')}</div>
        </div>
      )}
      {targetType === 'IFE' && (ife?.illegal ?? preview?.illegal) && <div className="error">{ife?.illegal ?? preview?.illegal}</div>}
      {targetType === 'CAN' && !canister && <div className="muted">{t('panels.gunComposer.canisterPick')}</div>}
      {targetType === 'CAN' && canister && (
        <div className="preview">
          <div className="big">{[t('panels.gunComposer.canisterNotes', { fp: canister.fp }), ...canister.halvings].join(' · ')}</div>
          {canister.locs.map((l) => (
            <div key={l.loc} className="muted">
              {l.los ? t('panels.gunComposer.canisterLoc', { loc: l.loc, fp: l.fp, column: l.column ?? '—', drm: l.drm >= 0 ? `+${l.drm}` : l.drm }) : t('panels.gunComposer.canisterNoLos', { loc: l.loc })}
              {l.note ? ` · ${l.note}` : ''}
            </div>
          ))}
          <div className="muted">{t('panels.gunComposer.canisterUnseen')}</div>
        </div>
      )}
      {targetType === 'CAN' && canister?.illegal && <div className="error">{canister.illegal}</div>}
      {targetType === 'CAN' && onFire && canister && !canister.illegal && vertex && (
        <button className="primary" onClick={onFire}>
          {t('panels.gunComposer.canisterFire', { vertex })}
        </button>
      )}
      {targetType !== 'CAN' && onFire && target && preview && !preview.illegal && (
        <button className="primary" onClick={onFire}>
          {t('panels.gunComposer.fireAt', { target })}
        </button>
      )}
      <p className="hint wheel-hint">
        {targetType === 'CAN' ? (
          <>
            {t('panels.gunComposer.hintCan')} {t('panels.gunComposer.hintCanPick')}{' '}
          </>
        ) : (
          <>
            {tx(targetType === 'ATT' ? 'panels.gunComposer.hintAtt' : targetType === 'VTT' ? 'panels.gunComposer.hintVtt' : 'panels.gunComposer.hint', {
              action: <b>{t('panels.gunComposer.fireAtHex')}</b>,
            })}{' '}
            {chOnOriginal2 && targetType !== 'VTT' ? `${t('panels.gunComposer.infantryOnly')} ` : chOnOriginal2 ? '' : light ? '' : `${t(targetType === 'IFE' ? 'panels.gunComposer.coveredArcIfe' : 'panels.gunComposer.coveredArc')} `}
          </>
        )}
        <a onClick={onCancel}>{t('panels.gunComposer.cancel')}</a>
      </p>
    </div>
  );
}

/**
 * "Directed by": the leaders in the firer's hex who may modify an ordnance SW's To Hit DR (ASL A7.531), and those
 * who may not, greyed out with the reason, so a missing option explains itself. Nothing for a Gun, which no leader
 * directs.
 */
export function DirectorPicker({ leaders, director, onDirector }: { leaders: { id: string; label: string; why: string | null }[]; director?: string; onDirector(id: string | null): void }) {
  const shown = leaders.filter((l) => !l.why || !/never a Gun/.test(l.why));
  if (!shown.length) return null;
  return (
    <div className="row">
      <span>{t('panels.gunComposer.directedBy')}</span>
      <b className="mp-ctl">
        <button className={`ghost small ${!director ? 'active' : ''}`} onClick={() => onDirector(null)}>
          {t('panels.gunComposer.noLeader')}
        </button>
        {shown.map((l) => (
          <button
            key={l.id}
            className={`ghost small ${director === l.id ? 'active' : ''}`}
            disabled={!!l.why}
            onClick={() => onDirector(l.id)}
            title={l.why ?? t('panels.gunComposer.directorTitle')}
          >
            {l.label}
          </button>
        ))}
      </b>
    </div>
  );
}
