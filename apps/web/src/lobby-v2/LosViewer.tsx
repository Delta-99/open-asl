import { useEffect, useMemo, useState } from 'react';
import { engineFor, scenarioBoardArt } from '@asl/content';
import { levelOfLoc, locId, locationsOf, parseLoc, type ScenarioDef, type Statics } from '@asl/rules';
import type { HexId } from '@asl/engine';
import { BoardView, type Placement } from '../board/BoardView';
import { CompassRose } from '../hud/CompassRose';
import { privateBoardShape, privateSources, usePrivateBoards } from '../game/privateBoards';
import { northScreenAngle } from '../game/weatherView';
import { t } from '../i18n';

/** A map-only LOS check from a selected Location to the ground-level Location in every playable hex. */
export function LosViewer({ scenario, onClose }: { scenario: ScenarioDef; onClose(): void }) {
  const boards = usePrivateBoards(scenario);
  const engine = useMemo(() => boards === 'ready' ? engineFor(scenario, { los: 'pixel', sources: Object.fromEntries(Object.entries(privateSources(scenario)).map(([id, board]) => [id, board.source])) }) : null, [scenario, boards]);
  const statics = engine?.statics as Statics | undefined;
  const [source, setSource] = useState<HexId | null>(null);
  const [target, setTarget] = useState<HexId | null>(null);
  const [sourceLevel, setSourceLevel] = useState(0);
  const [quarterTurns, setQuarterTurns] = useState(0);
  const state = useMemo(() => engine?.initialState({ scenarioId: scenario.id, sides: scenario.sides.map((s) => s.side), attacker: scenario.firstSide, seed: 'los-viewer' }) ?? null, [engine, scenario]);
  const env = useMemo(() => engine && state ? engine.env(state) : null, [engine, state]);
  const placements: Placement[] = useMemo(() => {
    const art = scenarioBoardArt(scenario);
    return scenario.boards.map((b, i) => ({
      board: b.board,
      x: Number(b.position.split(',')[0]),
      y: Number(b.position.split(',')[1]),
      ...(b.shape ?? privateBoardShape(b.board) ? { shape: b.shape ?? privateBoardShape(b.board) } : {}),
      ...(b.columns ? { columns: b.columns } : {}),
      ...(b.rows ? { rows: b.rows } : {}),
      ...(b.rotation ? { rotation: b.rotation } : {}),
      art: art[i]!,
    }));
  }, [scenario]);
  const northUp = { N: 0, E: 270, S: 180, W: 90 }[scenario.compass?.N ?? 'N'];
  const rotation = (northUp + quarterTurns * 90 + 360) % 360;
  const northAngle = northScreenAngle(scenario, rotation);
  const sourceLoc = source ? locId(source, sourceLevel) : null;
  const levels = source && env
    ? [...new Set(locationsOf(env, source).filter((loc) => !parseLoc(loc).sub).map(levelOfLoc))].sort((a, b) => a - b)
    : [];
  const shadedHexes = useMemo(() => {
    if (!sourceLoc || !env || !engine) return [];
    return [...statics!.map.hexes()].filter((hex) => {
      const result = env.query('los.trace', { from: sourceLoc, to: locId(hex.id), clearOnly: true }, { clear: true, hindrance: 0, parts: [] });
      return !result.clear;
    }).map((hex) => hex.id);
  }, [engine, env, sourceLoc, statics]);
  const losThread = useMemo(() => {
    if (!sourceLoc || !target || !env) return null;
    const trace = env.query('los.trace', { from: sourceLoc, to: locId(target) }, { clear: true, hindrance: 0, parts: [] });
    return [{
      from: source!,
      to: target,
      clear: trace.clear,
      ...(trace.blockedAt ? { blockedAt: trace.blockedAt } : {}),
      ...(sourceLevel ? { fromLevel: sourceLevel } : {}),
    }];
  }, [source, sourceLoc, sourceLevel, target, env]);

  useEffect(() => {
    const typing = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };
    const rotate = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || typing(event)) return;
      if (event.key === '[') setQuarterTurns((turns) => turns - 1);
      else if (event.key === ']') setQuarterTurns((turns) => turns + 1);
    };
    window.addEventListener('keydown', rotate);
    return () => window.removeEventListener('keydown', rotate);
  }, []);

  return (
    <main className="los-viewer-screen">
      <header className="los-viewer-bar">
        <button type="button" className="btn" onClick={onClose}>{t('lobby.gamesHub.backToScenario')}</button>
        <h1>{t('lobby.gamesHub.losViewer')}</h1>
        {source && levels.length > 1 && <label className="los-viewer-level">
          <span>{t('lobby.gamesHub.sourceLevel')}</span>
          <select value={sourceLevel} onChange={(event) => setSourceLevel(Number(event.target.value))}>
            {levels.map((level) => <option key={level} value={level}>{level === 0 ? t('lobby.gamesHub.groundLevel') : t('lobby.gamesHub.buildingLevel', { level })}</option>)}
          </select>
        </label>}
        <span className="los-viewer-hint">{source && target
          ? t('lobby.gamesHub.losViewerThreadSelected', { from: source, to: target })
          : source
            ? t('lobby.gamesHub.losViewerSelected', { hex: source })
            : t('lobby.gamesHub.losViewerPrompt')}</span>
      </header>
      {boards === 'unavailable'
        ? <div className="los-viewer-unavailable">{t('lobby.gamesHub.losViewerMapUnavailable')}</div>
        : boards === 'loading' || !engine || !state || !env
          ? <div className="los-viewer-unavailable">{t('lobby.gamesHub.losViewerLoading')}</div>
          : <div className="board-pane los-viewer-board">
              <BoardView
                state={state}
                statics={statics!}
                env={env}
                placements={placements}
                rotation={rotation}
                overlay={{ selectedHex: source, selectedHexColor: 0x5fd35f, shadedHexes, los: losThread }}
                onHexClick={(hex) => {
                  setSource(hex);
                  setSourceLevel(0);
                  setTarget(null);
                }}
                onHexContextMenu={(hex) => {
                  if (!source || target) {
                    setSource(hex);
                    setSourceLevel(0);
                    setTarget(null);
                  } else if (hex !== source) {
                    setTarget(hex);
                  }
                }}
                hidePieces
                preserveHighlights
                hideMarkers
                hideObjectives
                hideControlMarkers
                animate={false}
              />
              <CompassRose north={northAngle} onRotate={(dir) => setQuarterTurns((turns) => turns + dir)} />
            </div>}
    </main>
  );
}
