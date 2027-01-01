import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, isSniperTarget, sewerFireIllegal, attackFp, buildAttack, aslConcealmentModules, aslCoreModules, aslSewersModule, hasLos, isManholeHex, piecesModule, redactState, sewerDestinations, sewerLoc, sewerState, statics, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Sewers (ASLRB B8.1–B8.5) on a synthetic board y: Manholes (black circles) in yK5, yK7, yL7 and yK9; yM5 a paved road hex
 * with three road hexsides (a Manhole by B8.1's second clause); yK8 a pond (a Water Obstacle, B8.4).
 * The Russians are granted Sewer Movement (the `sewers` SSR, as the A, B and C balance gives it); the Germans are not.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const MAP: Record<string, HexTerrainSpec> = {
  yK5: { terrain: 'open', features: ['manhole'] },
  yK7: { terrain: 'open', features: ['manhole'] },
  yL7: { terrain: 'open', features: ['manhole'] },
  yK9: { terrain: 'open', features: ['manhole'] },
  yM5: { terrain: 'open', features: ['road:paved'] },
  yK8: { terrain: 'pond', elevation: -1 },
};
const ROADS: [string, string][] = [['yM5', 'yM4'], ['yM5', 'yM6'], ['yM5', 'yL5']];
const SSR = [
  { module: 'concealment', params: {}, text: 'A12' },
  { module: 'sewers', params: { sides: ['ru'] }, text: 'Allow Sewer Movement by Russian units' },
];

function game(pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; sewers?: boolean; first?: 'ru' | 'ge' } = {}) {
  return makeEngine({
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'yA1' }],
    terrain: MAP,
    roadHexsides: ROADS,
    modules: [...ASL, ...(opts.sewers === false ? [] : [aslSewersModule])],
    startPhase: opts.startPhase ?? 'MPh',
    counters: { [CZ_DEF_ID]: CZ_DEF },
    scenario: { ...RU_VS_GE, ...(opts.first ? { firstSide: opts.first } : {}), ssr: opts.sewers === false ? [SSR[0]!] : SSR },
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
}
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const loc = (s: GameState, id: string) => {
  const p = s.pieces[id]!;
  return p.loc.kind === 'hex' ? `${p.loc.hex}${p.loc.sub ? `:${p.loc.sub}` : p.loc.level ? `:${p.loc.level}` : ''}` : p.loc.kind;
};
/** Sewer Movement for `units`, the destination `to` answered by whoever is asked. */
function sewerMove(engine: Engine, s: GameState, units: string[], to: string) {
  let n = act(engine, s, { type: 'sewer.move', units }).state;
  const d = engine.currentDecision(n);
  if (d?.kind === 'asl.sewerDest') n = engine.submit(n, { side: d.owner, decisionId: d.id, type: 'sewer.dest', to } as Action).state;
  return n;
}

describe('B8.1, B8.2: Manhole and Sewer Locations', () => {
  it('a black circle, or a paved road hex with three road hexsides, is a Manhole with a Sewer Location beneath it', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(isManholeHex(env, 'yK5')).toBe(true);
    expect(isManholeHex(env, 'yM5')).toBe(true);
    expect(isManholeHex(env, 'yM4')).toBe(false);
    expect(env.query('hex.locations', { hex: 'yK5' }, ['yK5'])).toContain('yK5:sewer');
    expect(env.query('hex.locations', { hex: 'yM5' }, ['yM5'])).toContain('yM5:sewer');
    // One level below its Manhole (B8.2).
    expect(env.query('loc.height', { loc: 'yK5:sewer' }, 0)).toBe(-1);
  });

  it('without the SSR no Sewer Location exists (B8.1: not usable unless specified by SSR)', () => {
    const { engine, state } = game([], { sewers: false });
    expect(engine.env(state).query('hex.locations', { hex: 'yK5' }, ['yK5'])).not.toContain('yK5:sewer');
  });

  it('LOS: a Sewer Location sees only the Sewer Locations of its own and the adjacent hexes (B8.2)', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(hasLos(env, 'yK7:sewer', 'yL7:sewer')).toBe(true);
    expect(hasLos(env, 'yK5:sewer', 'yK7:sewer')).toBe(false);
    expect(hasLos(env, 'yK5', 'yK5:sewer')).toBe(false);
    expect(hasLos(env, 'yK6', 'yK5:sewer')).toBe(false);
  });

  it('three hexes, not beneath a Water Obstacle, never its own Location (B8.4, B8.41)', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(sewerDestinations(env, 'yK5', 'ru')).toEqual(['yK7:sewer', 'yL7:sewer', 'yM5:sewer']);
    // yK9 is four hexes from yK5; from yK7 it lies beyond the pond in yK8, reached around it in two hexes.
    expect(sewerDestinations(env, 'yK7:sewer', 'ru')).toContain('yK9:sewer');
  });
});

describe('B8.4, B8.41: Sewer Movement', () => {
  it('a granted squad enters at the start of its MPh, concealed beneath a "?", and has spent all its MF', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1] });
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'sewer.move')).toBe(true);
    const s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    expect(loc(s, 'sq')).toBe('yK7:sewer');
    expect(s.pieces['sq']!.tags['concealed']).toBe(true);
    expect(s.pieces['sq']!.tags['moved']).toBe(true);
    expect(Object.values(s.pieces).some((p) => p.defId === CZ_DEF_ID && p.loc.kind === 'hex' && p.loc.hex === 'yK7' && p.loc.sub === 'sewer')).toBe(true);
    // Done for the phase: no ordinary move from the sewer, nor a second Sewer Movement.
    expect(check(engine, s, { type: 'move.start', units: ['sq'] })).toBeTruthy();
    expect(check(engine, s, { type: 'sewer.move', units: ['sq'] })).toMatch(/already moved/);
  });

  it('units starting in one Location go as one combined stack: a second group from it is refused (B8.41)', () => {
    const { engine, state } = game(
      [
        { id: 'a', def: 'ru.447', side: 'ru', hex: 'yK5' },
        { id: 'b', def: 'ru.447', side: 'ru', hex: 'yK5' },
      ],
      { dice: [1] },
    );
    const s = sewerMove(engine, state, ['a'], 'yK7:sewer');
    expect(check(engine, s, { type: 'sewer.move', units: ['b'] })).toMatch(/combined stack/);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'sewer.move')).toBe(false);
  });

  it('no ordinary step, rout or advance into a sewer (B8.4, B8.45, A11.41)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }]);
    const env = engine.env(state);
    expect(env.query('move.stepIllegal', { ms: { units: ['sq'], hex: 'yK5' } as never, to: 'yK5:sewer' }, null)).toMatch(/B8\.4/);
    expect(env.query('rout.stepIllegal', { unit: 'sq', from: 'yK5', to: 'yK5:sewer' } as never, null)).toMatch(/B8\.45/);
    expect(env.query('advance.illegal', { units: ['sq'], to: 'yK5:sewer', side: 'ru' }, null)).toMatch(/B8\.4/);
  });

  it('a side not granted the capability needs a leader passing a 4TC; without one the wheel refuses with the reason', () => {
    const { engine, state } = game(
      [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yK7' },
        { id: 'gl', def: 'ge.L91', side: 'ge', hex: 'yK7' },
      ],
      { dice: [1, 1, 1], first: 'ge' },
    );
    const s0 = state;
    expect(check(engine, s0, { type: 'sewer.move', units: ['g1'] })).toMatch(/4TC/);
    // 9-1 leader: DR 2 + 4 ≤ 9 passes; the stack then moves.
    const s = sewerMove(engine, s0, ['g2', 'gl'], 'yK5:sewer');
    expect(loc(s, 'g2')).toBe('yK5:sewer');
    expect(loc(s, 'gl')).toBe('yK5:sewer');
  });

  it('a failed 4TC leaves the stack where it is, and the leader may do nothing else that phase (Q&A to B8.4)', () => {
    const { engine, state } = game(
      [
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yK7' },
        { id: 'gl', def: 'ge.L91', side: 'ge', hex: 'yK7' },
      ],
      { dice: [6, 6], first: 'ge' },
    );
    const s0 = state;
    const s = act(engine, s0, { type: 'sewer.move', units: ['g2', 'gl'] }).state;
    expect(loc(s, 'g2')).toBe('yK7');
    expect(s.pieces['gl']!.tags['moved']).toBe(true);
    expect(check(engine, s, { type: 'move.start', units: ['g2'] })).toBeNull();
  });

  it('a lost stack (dr 6) goes where the DEFENDER says, under a "Lost ?" (B8.41)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [6] });
    const s1 = act(engine, state, { type: 'sewer.move', units: ['sq'] }).state;
    const d = engine.currentDecision(s1)!;
    expect(d.kind).toBe('asl.sewerDest');
    expect(d.owner).toBe('ge');
    const s = engine.submit(s1, { side: 'ge', decisionId: d.id, type: 'sewer.dest', to: 'yM5:sewer' } as Action).state;
    expect(loc(s, 'sq')).toBe('yM5:sewer');
    expect(sewerState(engine.env(s)).lost).toEqual(['yM5:sewer']);
  });

  it('broken, pinned or portaging beyond its IPC: no Sewer Movement (B8.4, B8.45)', () => {
    const { engine, state } = game([
      { id: 'b', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { broken: true } },
      { id: 'p', def: 'ru.447', side: 'ru', hex: 'yK7', tags: { pinned: true } },
    ]);
    expect(check(engine, state, { type: 'sewer.move', units: ['b'] })).toMatch(/B8\.45/);
    expect(check(engine, state, { type: 'sewer.move', units: ['p'] })).toMatch(/pinned/);
  });
});

describe('B8.42: Sewer Emergence, and the next Player Turn', () => {
  it('a dr ≤ 4 lets the stack advance up into its Manhole in the APh, keeping its "?"; the record is gone next Player Turn', () => {
    // Sewer Movement dr 1; Emergence dr 1 (-1 Manhole not in enemy LOS).
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1, 1] });
    let s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    s = playTo(engine, s, 'ru', 'APh');
    expect(sewerState(engine.env(s)).emergence?.['yK7:sewer']).toBe('emerge');
    // Only up, never sideways into the ground of another hex.
    expect(check(engine, s, { type: 'advance', units: ['sq'], to: 'yK6' })).toBeTruthy();
    expect(check(engine, s, { type: 'advance', units: ['sq'], to: 'yK7' })).toBeNull();
    s = act(engine, s, { type: 'advance', units: ['sq'], to: 'yK7' }).state;
    expect(loc(s, 'sq')).toBe('yK7');
    expect(s.pieces['sq']!.tags['concealed']).toBe(true);
    s = playTo(engine, s, 'ge', 'RPh');
    expect(sewerState(engine.env(s)).emergence).toBeUndefined();
    // Out of the sewer it moves as any unit does in its next MPh.
    s = playTo(engine, s, 'ru', 'MPh');
    expect(check(engine, s, { type: 'move.start', units: ['sq'] })).toBeNull();
  });

  it('a dr 5–6: no emergence this Game Turn; the stack must move again in its next MPh (B8.41, B8.42)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1, 6, 1] });
    let s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    s = playTo(engine, s, 'ru', 'APh');
    expect(sewerState(engine.env(s)).emergence?.['yK7:sewer']).toBe('wait');
    expect(check(engine, s, { type: 'advance', units: ['sq'], to: 'yK7' })).toMatch(/B8\.42/);
    s = playTo(engine, s, 'ru', 'MPh');
    // May not end the MPh before moving (B8.41) ...
    expect(engine.env(s).query('phase.endBlocked', {}, null)).toMatch(/B8\.41/);
    // ... nor move by ordinary movement.
    expect(check(engine, s, { type: 'move.start', units: ['sq'] })).toMatch(/B8\.41/);
    s = sewerMove(engine, s, ['sq'], 'yK5:sewer');
    expect(loc(s, 'sq')).toBe('yK5:sewer');
    expect(engine.env(s).query('phase.endBlocked', {}, null)).toBeNull();
  });

  it('a discovered stack (≥ 7) is attacked from the Manhole by Final Fire, PBF, -2, no Area Fire halving; its "?" stays (B8.3, B8.42)', () => {
    // Sewer dr 1; Emergence dr 6 +1 (German MMC in the Manhole) = 7.
    const { engine, state } = game(
      [
        { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK7' },
      ],
      { dice: [1, 6] },
    );
    let s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    s = playTo(engine, s, 'ru', 'DFPh');
    const env = engine.env(s);
    expect(sewerState(env).emergence?.['yK7:sewer']).toBe('discovered');
    expect(hasLos(env, 'yK7', 'yK7:sewer')).toBe(true);
    const decl = { units: ['g'], sw: [], target: 'yK7:sewer' };
    expect(env.query('fire.illegal', { decl, mode: 'final', side: 'ge' }, null)).toBeNull();
    // Never by First Fire (Q&A to the ASOP & B8.42), never by the sewer stack upward outside the AFPh (B8.43).
    expect(env.query('fire.illegal', { decl, mode: 'first', side: 'ge' }, null)).toMatch(/B8\./);
    expect(env.query('fire.illegal', { decl: { units: ['sq'], sw: [], target: 'yK7' }, mode: 'final', side: 'ru' }, null)).toMatch(/B8\.43/);
    // PBF (4 FP doubled), -2 (Hazardous Movement), not halved as Area Fire for the "?" (B8.3, B8.42).
    const attack = buildAttack(env, decl as never, 'final', 'ge');
    expect(attackFp(env, attack)).toBe(8);
    expect(env.query('fire.areaTargets', { attack }, [] as string[])).toEqual([]);
    expect(env.explain('fire.unitDrm', { attack, unit: 'sq' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('asl.sewers.drm');
    expect(env.query('fire.unitDrm', { attack, unit: 'sq' }, 0)).toBe(-2);
    // Still beneath its "?" (B8.42: concealment is not lost), and the record ends with the Player Turn.
    expect(s.pieces['sq']!.tags['concealed']).toBe(true);
    const next = playTo(engine, s, 'ge', 'RPh');
    expect(sewerState(engine.env(next)).emergence).toBeUndefined();
    expect(hasLos(engine.env(next), 'yK7', 'yK7:sewer')).toBe(false);
  });

  it('a stack that cannot reach a new Sewer Location is eliminated at the end of its MPh (B8.41)', () => {
    // Russians beneath yK9; every Sewer Location within three hexes of it (yK7, yL7) holds Germans.
    const { engine, state } = game(
      [
        { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK9', tags: { concealed: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK7' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yL7' },
      ],
      { dice: Array(10).fill(3) },
    );
    const s0 = JSON.parse(JSON.stringify(state)) as GameState;
    s0.pieces['sq']!.loc = { kind: 'hex', hex: 'yK9', sub: 'sewer' };
    s0.pieces['g1']!.loc = { kind: 'hex', hex: 'yK7', sub: 'sewer' };
    s0.pieces['g2']!.loc = { kind: 'hex', hex: 'yL7', sub: 'sewer' };
    const env = engine.env(s0);
    expect(sewerDestinations(env, 'yK9:sewer', 'ru')).toEqual([]);
    expect(env.query('phase.endBlocked', {}, null)).toBeNull();
    const s = act(engine, s0, { type: 'endPhase' }).state;
    expect(s.pieces['sq']!.loc.kind).toBe('eliminated');
  });

  it('a unit broken in a sewer is eliminated (B8.45)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1] });
    const s1 = JSON.parse(JSON.stringify(sewerMove(engine, state, ['sq'], 'yK7:sewer'))) as GameState;
    s1.pieces['sq']!.tags['broken'] = true;
    const s = act(engine, s1, { type: 'endPhase' }).state;
    expect(s.pieces['sq']!.loc.kind).toBe('eliminated');
  });
});

describe('B8.42: the asterisked drm, revealed at the DEFENDER\'s option after the dr', () => {
  // "* Any such concealed unit must be momentarily revealed (and hidden units placed on board) for this drm to apply, but
  // the DEFENDER may do so at his own option after the dr is made." A concealed German squad (beneath its "?") in the
  // Manhole Location yK7; the Russian stack moves beneath it (Sewer Movement dr 1) and rolls 4: Final dr 4, may emerge.
  // Before: the +1 was applied without asking (Final dr 5) and the log counted the concealed squad.
  const pieces = (): PieceSpec[] => [
    { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK7', tags: { concealed: true } },
    { id: 'gz', def: CZ_DEF_ID, side: 'ge', hex: 'yK7' },
  ];
  const toEmergence = () => {
    const { engine, state } = game(pieces(), { dice: [1, 4] });
    const s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    const r = act(engine, s, { type: 'endPhase' });
    return { engine, r };
  };

  it('the DEFENDER is asked; revealing the squad adds +1 (Final dr 5: cannot emerge) and it keeps its "?"', () => {
    const { engine, r } = toEmergence();
    const d = engine.currentDecision(r.state)!;
    expect(d).toMatchObject({ kind: 'asl.sewerReveal', owner: 'ge' });
    expect(engine.legalActions(r.state, 'ge').map((a) => a['units'])).toEqual([['g'], []]);
    const t = engine.submit(r.state, { side: 'ge', decisionId: d.id, type: 'sewer.reveal', units: ['g'] } as Action);
    expect(t.events.find((e) => e.type === 'asl.sewer.emergence')?.payload).toMatchObject({ dr: 4, drm: 1, result: 'wait', revealed: ['g'] });
    expect(t.events.find((e) => e.type === 'asl.cz.shown')?.payload).toMatchObject({ def: 'ge.467', side: 'ge', reason: 'sewer' });
    expect(sewerState(engine.env(t.state)).emergence?.['yK7:sewer']).toBe('wait');
    expect(t.state.pieces['g']!.tags['concealed']).toBe(true);
    // Into the German Player Turn: no question left, the squad still concealed, the record gone.
    const next = playTo(engine, t.state, 'ge', 'MPh');
    expect(engine.currentDecision(next)?.kind).not.toBe('asl.sewerReveal');
    expect(next.pieces['g']!.tags['concealed']).toBe(true);
    expect(sewerState(engine.env(next)).emergence).toBeUndefined();
  });

  it('declining keeps the squad unseen: Final dr 4, the stack may emerge, nothing shown', () => {
    const { engine, r } = toEmergence();
    const d = engine.currentDecision(r.state)!;
    const t = engine.submit(r.state, { side: 'ge', decisionId: d.id, type: 'sewer.reveal', units: [] } as Action);
    const ev = t.events.find((e) => e.type === 'asl.sewer.emergence')!.payload as { drm: number; result: string; lines: { label: string }[]; revealed?: string[] };
    expect([ev.drm, ev.result, ev.revealed]).toEqual([0, 'emerge', undefined]);
    expect(ev.lines.some((l) => /Good Order MMC/.test(l.label))).toBe(false);
    expect(t.events.some((e) => e.type === 'asl.cz.shown')).toBe(false);
  });

  it('redaction twin: the question names the concealed squad to the German only', () => {
    const { engine, r } = toEmergence();
    const own = redactState(engine, r.state, 'ge').decisions.find((x) => x.kind === 'asl.sewerReveal')!;
    expect(own.data?.['go']).toEqual(['g']);
    for (const viewer of ['ru', null]) {
      const d = redactState(engine, r.state, viewer).decisions.find((x) => x.kind === 'asl.sewerReveal')!;
      expect(d.data?.['go']).toEqual([]);
      expect(JSON.stringify(d)).not.toContain('"g"');
    }
  });

  it('with no "?" and no hidden unit possible there, nothing is asked: a seen squad\'s +1 applies at once', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK7' }], { dice: [1, 4] });
    const s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    const r = act(engine, s, { type: 'endPhase' });
    expect(engine.currentDecision(r.state)?.kind).not.toBe('asl.sewerReveal');
    expect(r.events.find((e) => e.type === 'asl.sewer.emergence')?.payload).toMatchObject({ dr: 4, drm: 1, result: 'wait' });
  });
});

describe('B8.3, B8.44: who fires into a sewer', () => {
  it('ADJACENT sewer stacks fire at each other in the DFPh, never from a hex above unless discovered; no enemy-occupied Sewer Location is entered (B8.44)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1, 1] });
    let s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    s = JSON.parse(JSON.stringify(s)) as GameState;
    s.pieces['far']!.loc = { kind: 'hex', hex: 'yL7', sub: 'sewer' };
    s.pieces['far']!.tags['concealed'] = true;
    const env0 = engine.env(s);
    expect(sewerDestinations(env0, 'yK5', 'ru')).not.toContain('yL7:sewer');
    s = playTo(engine, s, 'ru', 'DFPh');
    const env = engine.env(s);
    expect(env.query('fire.illegal', { decl: { units: ['far'], sw: [], target: 'yK7:sewer' }, mode: 'final', side: 'ge' }, null)).toBeNull();
    // From the ground beside it: no LOS, no attack.
    expect(hasLos(env, 'yK6', 'yK7:sewer')).toBe(false);
    expect(env.query('fire.illegal', { decl: { units: ['far'], sw: [], target: 'yK7' }, mode: 'final', side: 'ge' }, null)).toMatch(/B8\.43/);
    // PBF across the hexside, not halved for the "?" in Final Fire (Q&A to B8.44).
    const attack = buildAttack(env, { units: ['far'], sw: [], target: 'yK7:sewer' } as never, 'final', 'ge');
    expect(attackFp(env, attack)).toBe(8);
    expect(env.query('fire.areaTargets', { attack }, [] as string[])).toEqual([]);
  });

  it('no vehicle fires into a sewer, and no indirect fire reaches one (B8.3)', () => {
    const { engine, state } = game([]);
    const env = engine.env(state);
    expect(sewerFireIllegal(env, [], 'yK7:sewer', 'ge', 'final', true)).toMatch(/B8\.3/);
    expect(env.query('fire.indirectLocations', { target: 'yK7' }, ['yK7', 'yK7:sewer'])).toEqual(['yK7']);
  });
});

describe('hidden information: a sewer stack is a "?" to the enemy', () => {
  it('the German view shows a "?" beneath yK7, not the squad; the move\'s events name no unit to him', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1] });
    const s1 = act(engine, state, { type: 'sewer.move', units: ['sq'] }).state;
    const d = engine.currentDecision(s1)!;
    // The destination question shows the units to their owner only.
    expect((engine.ruleset.redactors.find((r) => r.id === 'asl.sewers.redact')!.redactDecision!(d, 'ge', engine.env(s1)).data as { units: string[] }).units).toEqual([]);
    const t = engine.submit(s1, { side: 'ru', decisionId: d.id, type: 'sewer.dest', to: 'yK7:sewer' } as Action);
    const s = t.state;
    const ge = redactState(engine, s, 'ge');
    expect(Object.values(ge.pieces).some((p) => p.defId === 'ru.447')).toBe(false);
    // One stack-sized "?" beneath yK7, its counters untold (A12.1).
    expect(Object.values(ge.pieces).filter((p) => p.side === 'ru').map((p) => [p.defId, p.loc])).toEqual([['?', { kind: 'hex', hex: 'yK7', sub: 'sewer' }]]);
    const ru = redactState(engine, s, 'ru');
    expect(ru.pieces['sq']?.defId).toBe('ru.447');
    // The move's own event names no unit to him (he saw the squad leave yK5, not what is beneath the "?"); its twin, the
    // owner's stream, names it.
    const moved = (viewer: string) => engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), s1, t.events).find((e) => e.type === 'asl.sewer.moved')!.payload as { units: string[] };
    expect(moved('ge').units).toEqual([]);
    expect(moved('ru').units).toEqual(['sq']);
  });

  it('a unit in a sewer neither holds nor denies the hex above it (B8.2, B8.45); its own Sewer Location only', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1] });
    const s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    const ctl = s.ext['sk1.control'] as { hexes: Record<string, string>; locations?: Record<string, string> };
    expect(ctl.hexes['yK7']).toBeUndefined();
    expect(ctl.locations?.['yK7:sewer']).toBe('ru');
  });

  it('a unit in a sewer is no Sniper target (A14.22: subterranean Locations)', () => {
    const { engine, state } = game([{ id: 'sq', def: 'ru.447', side: 'ru', hex: 'yK5' }], { dice: [1] });
    const s = sewerMove(engine, state, ['sq'], 'yK7:sewer');
    expect(isSniperTarget(engine.env(s), s.pieces['sq']!, 'ge')).toBe(false);
    expect(isSniperTarget(engine.env(state), state.pieces['sq']!, 'ge')).toBe(true);
    expect(statics(engine.env(s)).scenario.ssr.some((r) => r.module === 'sewers')).toBe(true);
    expect(sewerLoc('yK7')).toBe('yK7:sewer');
  });
});
