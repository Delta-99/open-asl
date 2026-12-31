import { describe, expect, it } from 'vitest';
import { RU_VS_GE, act, makeEngine } from './fixtures';
import { assaultMoving, moveState, roadBonusEarned, simpleDeclarations } from '../src';

// SK1 MPh/DFPh example, figure 2 (board z).
const terrain = {
  zJ3: { terrain: 'building-stone' },
  zK5: { terrain: 'building-stone' },
};

describe('Movement Phase', () => {
  const setup = (dice: number[] = []) =>
    makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice,
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rMMG', def: 'ru.MMG', side: 'ru', heldBy: 'r1' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'gMMG', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
      ],
    });

  it('portage: a 5PP MMG leaves a 4-4-7 two MF, three when Double Timing', () => {
    const { engine, state } = setup();
    const plain = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    expect(moveState({ state: plain } as never)!.allowance['r1']).toBe(2);
    const dt = act(engine, state, { type: 'move.start', units: ['r1'], doubleTime: true }).state;
    expect(moveState({ state: dt } as never)!.allowance['r1']).toBe(3);
    expect(dt.pieces['r1']!.tags['cx']).toBe(true);
  });

  it('a leader lends the squad his own IPC: one plain (SK1 4.0 example), none when Double Time makes him CX too (SK1 3.3)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zF5' },
        { id: 'rMMG', def: 'ru.MMG', side: 'ru', heldBy: 'r1' },
        { id: 'l1', def: 'ru.L91', side: 'ru', hex: 'zF5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    // 6 MF with the leader; the MMG's 5 PP against 3 + 1 IPC: 5 MF, as in the example.
    const plain = act(engine, state, { type: 'move.start', units: ['r1', 'l1'] }).state;
    expect(moveState({ state: plain } as never)!.allowance['r1']).toBe(5);
    // Double Time: 8 MF, but both are CX: the squad's IPC is 2 and the leader's 0, so 3 PP over: 5 MF.
    const dt = act(engine, state, { type: 'move.start', units: ['r1', 'l1'], doubleTime: true }).state;
    expect(moveState({ state: dt } as never)!.allowance['r1']).toBe(5);
    expect(moveState({ state: dt } as never)!.allowance['l1']).toBe(8);
  });

  it('a CX counter comes off at the start of the next MPh, which still forbids Double Time (SK1 3.3)', () => {
    // The Russian squad went CX last turn: its Prep Fire Phase now, the MPh next.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'PFPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4', tags: { cx: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const mph = act(engine, state, { type: 'endPhase' }).state;
    expect(mph.phase).toBe('MPh');
    expect(mph.pieces['r1']!.tags['cx']).toBeUndefined();
    const d = engine.currentDecision(mph)!;
    expect(engine.validate(mph, { type: 'move.start', units: ['r1'], doubleTime: true, side: 'ru', decisionId: d.id } as never)).toMatch(/cannot Double Time: it was CX when this MPh began/);
    expect(engine.validate(mph, { type: 'move.start', units: ['r1'], side: 'ru', decisionId: d.id } as never)).toBeNull();
    // Once this MPh is over the unit is free to Double Time again.
    const after = act(engine, mph, { type: 'endPhase' }).state;
    expect(after.pieces['r1']!.tags['cxPrev']).toBeUndefined();
  });

  it('in full ASL the same reasons cite the full rules: A4.51 for the CX counter taken off, A4.5 for a CX or wounded unit', () => {
    const bed = (tags: Record<string, boolean | number>, ruleset?: 'full-asl', def = 'ru.447') =>
      makeEngine({ board: 'z', terrain, scenario: { ...RU_VS_GE, ...(ruleset ? { ruleset } : {}) }, startPhase: 'PFPh', pieces: [{ id: 'r1', def, side: 'ru', hex: 'zI4', tags }, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' }] });
    const why = (g: ReturnType<typeof bed>) => {
      const mph = act(g.engine, g.state, { type: 'endPhase' }).state;
      const d = g.engine.currentDecision(mph)!;
      return g.engine.validate(mph, { type: 'move.start', units: ['r1'], doubleTime: true, side: 'ru', decisionId: d.id } as never);
    };
    expect(why(bed({ cx: true }, 'full-asl'))).toMatch(/it was CX when this MPh began.*\(ASLRB A4\.51\)$/);
    expect(why(bed({ cx: true }))).toMatch(/\(SK1 3\.3\)$/);
    expect(why(bed({ wounds: 1 }, 'full-asl', 'ru.L91'))).toMatch(/wounded \(ASLRB A4\.5\)$/);
  });

  it('First Fire on a moving stack: FFNAM/FFMO, Residual FP and First Fire markers', () => {
    // German 4-6-7 fires at J3: DR 4+3 (+2 DRM) → no effect. MMG fires at K3: DR 5+4 (-2 DRM).
    const { engine, state } = setup([4, 3, 5, 4]);
    let s = act(engine, state, { type: 'move.start', units: ['r1'], doubleTime: true }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });

    let t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    const a1 = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; column: number; drm: number };
    expect(a1).toMatchObject({ fp: 4, column: 4, drm: 2 });
    expect(t.state.hexMarkers['zJ3']).toMatchObject({ residualFp: 2 });
    expect(t.state.pieces['g1']!.tags['fire']).toBe('first');
    // The MMG could still fire here, so the defender is asked again; pass.
    s = act(engine, t.state, { type: 'defPass' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });

    s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
    t = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['gMMG'], target: 'zK3' } });
    const a2 = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; column: number; drm: number };
    expect(a2).toMatchObject({ fp: 5, column: 4, drm: -2 });
    expect(t.state.pieces['gMMG']!.tags['fire']).toBe('first');
    expect(t.state.hexMarkers['zK3']).toMatchObject({ residualFp: 2 });
  });

  it('a Residual FP attack names its DRM: FFNAM and FFMO apply (SK1 3.3.1)', () => {
    // r1 walks I4-J3-K3 and the MMG fires at K3 (DR 5+4), leaving 2 Residual FP; r2 follows into K3 (DR 6+6).
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 4, 6, 6],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'gMMG', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
      ],
    });
    const go = (st: typeof state, a: Record<string, unknown>) => ({ s: act(engine, st, a as never).state });
    let s = go(state, { type: 'move.start', units: ['r1'] }).s;
    s = go(s, { type: 'move.step', to: 'zJ3' }).s;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = go(s, { type: 'move.step', to: 'zK3' }).s;
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['gMMG'], target: 'zK3' } }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 2 });
    s = go(s, { type: 'move.end' }).s;
    s = go(s, { type: 'move.start', units: ['r2'] }).s;
    s = go(s, { type: 'move.step', to: 'zJ3' }).s;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const r = act(engine, s, { type: 'move.step', to: 'zK3' });
    const residual = r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; drm: number; explain: { label?: string }[] };
    expect(residual).toMatchObject({ fp: 2, drm: -2 });
    expect(residual.explain.map((n) => n.label)).toEqual(['Residual FP 2 (Open Ground)', '-1 FFNAM', '-1 FFMO']);
  });

  it('the Mandatory Fire Group binds per moving stack and MF expenditure, not per hex (SK1 1.2.4, ASLRB A7.55)', () => {
    // Tester report: a squad fired its LMG alone at one stack entering a hex; when a second stack entered the
    // same hex later, the squad's own FP was refused ("already attacked ... this phase"). The rule asks for one
    // FG only against the same unit on the same expenditure.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 6, 5, 6, 5, 6],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'gLMG', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
        // A squad in another hex keeps the defender's question open after the LMG shot.
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK4' },
      ],
    });
    const passes = (st: typeof state) => {
      while (engine.currentDecision(st)?.kind === 'firstFire') st = act(engine, st, { type: 'defPass' }).state;
      return st;
    };
    const decision = (st: typeof state) => engine.currentDecision(st)!;
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(decision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['gLMG'], target: 'zJ3' } }).state;
    // The squad's own FP against the same stack on the same expenditure would have had to join the LMG;
    // the squad in the other hex is not bound.
    expect(decision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.validate(s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' }, side: 'ge', decisionId: decision(s).id } as never)).toMatch(/this MF expenditure .*one Fire Group/);
    expect(engine.validate(s, { type: 'defFire', decl: { units: ['g2'], sw: [], target: 'zJ3' }, side: 'ge', decisionId: decision(s).id } as never)).toBeNull();
    s = passes(s);
    s = act(engine, s, { type: 'move.end' }).state;
    s = passes(s);

    // A second stack entering the hex is a new target: the squad's FP fires at it on its own.
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(decision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.validate(s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' }, side: 'ge', decisionId: decision(s).id } as never)).toBeNull();
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(t.events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ fp: 4 });
    expect(t.state.pieces['g1']!.tags['fire']).toBe('first');
  });

  it('a Fire Group may mix a unit marked First Fire (Subsequent First Fire) with one firing for the first time', () => {
    // Tester report: "must be marked First Fire for Subsequent First Fire" refused such a group. SK1 3.3.1
    // defines SFF per unit and the FG rules (3.2) ask only for adjacency and LOS: each firer is judged by
    // its own marker. The 4-6-7 already marked fires at half FP (2), its fellow at full (4): 6 FP column.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [4, 3, 3, 4],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'first' } },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'gMMG', def: 'ge.MMG', side: 'ge', heldBy: 'g1' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g2'], sw: [], target: 'zJ3' } });
    const a = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; column: number };
    expect(a).toMatchObject({ fp: 6, column: 6 });
    // The unit firing again flips to Final Fire with its unfired MMG; the other is marked First Fire.
    expect(t.state.pieces['g1']!.tags['fire']).toBe('final');
    expect(t.state.pieces['gMMG']!.tags['fire']).toBe('final');
    expect(t.state.pieces['g2']!.tags['fire']).toBe('first');
  });

  it('a Fire Group may mix a unit using FPF with one firing for the first time: only the FPF user takes the NMC', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 6, 3, 4, 3, 4, 3, 4],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g2'], sw: [], target: 'zK4' } });
    // Point Blank Fire doubles both; the FPF user is halved first: 4 + 8 = 12 FP.
    const a = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; column: number };
    expect(a).toMatchObject({ fp: 12, column: 12 });
    const fpfChecks = t.events.filter((e) => e.type === 'sk1.check' && (e.payload as { reason?: string }).reason === 'FPF').map((e) => (e.payload as { unit: string }).unit);
    expect(fpfChecks).toEqual(['g1']);
    expect(t.state.pieces['g1']!.tags['fire']).toBe('final');
    expect(t.state.pieces['g2']!.tags['fire']).toBe('first');
  });

  it('two units of one hex using FPF on the same MF expenditure fire as one Fire Group, never one after the other (ASLRB A7.55)', () => {
    // A7.55 names no exception for Subsequent First Fire or FPF: units of one Location "going to fire at the same target"
    // on the same "simultaneous" MF expenditure "must form a FG".
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 6, 3, 4, 5, 6, 3, 4],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
        // A squad in another hex keeps the defender's question open.
        { id: 'g3', def: 'ge.467', side: 'ge', hex: 'zL4' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const both = engine.validate(s, { type: 'defFire', decl: { units: ['g1', 'g2'], sw: [], target: 'zK4' }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    expect(both).toBeNull();
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zK4' } }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const v = (decl: { units: string[] }) => engine.validate(s, { type: 'defFire', decl: { sw: [], target: 'zK4', ...decl }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    expect(v({ units: ['g2'] })).toMatch(/this MF expenditure without g2 .*one Fire Group/);
    // The squad of the other hex is not bound.
    expect(v({ units: ['g3'] })).toBeNull();
  });

  it('on a two-MF entry the units that fired together may fire again; one that sat out may not join or fire alone (ASLRB A7.55)', () => {
    // Two MF to enter a building are one "simultaneous" expenditure (A7.55, SK1 3.3.1 Residual FP), and a unit may fire
    // on it as often as MF were spent there (SK1 3.3.1). Perry Sez A7.55: after one unit fires on the first MF, two units of
    // that Location may not form a FG on the second.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 6, 5, 6, 5, 6, 5, 6],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g3', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g4', def: 'ge.467', side: 'ge', hex: 'zL4' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(moveState({ state: s } as never)!.mfHere).toBe(2);
    const v = (units: string[]) => engine.validate(s, { type: 'defFire', decl: { units, sw: [], target: 'zJ3' }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g2'], sw: [], target: 'zJ3' } }).state;
    expect(v(['g3'])).toMatch(/without g3 .*one Fire Group/);
    expect(v(['g1', 'g3'])).toMatch(/without g3 .*one Fire Group/);
    expect(v(['g1', 'g2'])).toBeNull();
    // Subsequent First Fire by one of them on the second MF; its fellow may not follow alone on that MF.
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    expect(v(['g2'])).toMatch(/without g2 .*one Fire Group/);
    expect(v(['g4'])).toBeNull();
  });

  it('a multi-hex Fire Group that fired on the first MF of a building entry may fire again as that FG on the second', () => {
    // Each hex's units fired together, so each may fire again with the same fellows (SK1 3.3.1, ASLRB A7.55): the units of
    // the other hex are no newcomers to it.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 6, 5, 6, 5, 6, 5, 6],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g4', def: 'ge.467', side: 'ge', hex: 'zL4' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    const v = (units: string[]) => engine.validate(s, { type: 'defFire', decl: { units, sw: [], target: 'zJ3' }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g4'], sw: [], target: 'zJ3' } }).state;
    expect(v(['g1', 'g4'])).toBeNull();
    expect(v(['g1', 'g2', 'g4'])).toMatch(/without g2 .*one Fire Group/);
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g4'], sw: [], target: 'zJ3' } }).state;
    expect(s.pieces['g1']!.tags['fire']).toBe('final');
    expect(s.pieces['g4']!.tags['fire']).toBe('final');
  });

  it('a unit using FPF fires all its FP and usable MG in one attack, never its MG and its own FP apart on one MF (SK1 3.3.1, 4.1)', () => {
    // A squad marked Final Fire with its LMG, adjacent to the hex the Russian squad enters for one MF. (A HS fires its LMG
    // alone: its full SW capability negates its own FP, ASLRB A7.353; test/asl/fpf.test.ts.)
    const game = (lmg: Record<string, unknown> = {}) =>
      makeEngine({
        board: 'z',
        terrain,
        scenario: RU_VS_GE,
        startPhase: 'MPh',
        dice: [5, 6, 5, 6, 5, 6],
        pieces: [
          { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
          { id: 'gh', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
          { id: 'gLMG', def: 'ge.LMG', side: 'ge', heldBy: 'gh', tags: { fire: 'final', ...lmg } },
        ],
      });
    const { engine, state } = game();
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    const decision = engine.currentDecision(s)!.id;
    const fire = (units: string[], sw: string[]) => ({ type: 'defFire', decl: { units, sw, target: 'zK4' }, side: 'ge', decisionId: decision }) as never;
    // The LMG alone, or the HS's own FP alone: each leaves part of the unit's FP out of its FPF.
    expect(engine.validate(s, fire([], ['gLMG']))).toMatch(/must fire all its FP with its MG/);
    expect(engine.validate(s, fire(['gh'], []))).toMatch(/must fire its usable MG\/IFE \(gLMG missing\)/);
    // Both together, one attack; then neither may fire again on that one MF.
    expect(engine.validate(s, fire(['gh'], ['gLMG']))).toBeNull();
    const t = act(engine, s, { type: 'defFire', decl: { units: ['gh'], sw: ['gLMG'], target: 'zK4' } });
    expect(t.events.filter((e) => e.type === 'sk1.fire.attack')).toHaveLength(1);
    const next = engine.currentDecision(t.state);
    if (next?.kind === 'firstFire') {
      const again = (units: string[], sw: string[]) => ({ type: 'defFire', decl: { units, sw, target: 'zK4' }, side: 'ge', decisionId: next.id }) as never;
      expect(engine.validate(t.state, again([], ['gLMG']))).toMatch(/cannot fire again at this location/);
      expect(engine.validate(t.state, again(['gh'], []))).toMatch(/cannot fire again at this location/);
    }
    // A malfunctioned LMG is no usable MG: the squad's own FP may use FPF alone.
    const broken = game({ malf: true });
    let b = act(broken.engine, broken.state, { type: 'move.start', units: ['r1'] }).state;
    b = act(broken.engine, b, { type: 'move.step', to: 'zK4' }).state;
    expect(broken.engine.validate(b, { type: 'defFire', decl: { units: ['gh'], sw: [], target: 'zK4' }, side: 'ge', decisionId: broken.engine.currentDecision(b)!.id } as never)).toBeNull();
  });

  it('FPF NMC: the leader checks first, on the Original DR; pinned, he lends no DRM and the squad he directed breaks (ASLRB A8.31 EX; SK1 3.2.1)', () => {
    // A8.31 EX: "if the Original DR had been an 8 the German 8-1 would have immediately been pinned which in turn would
    // have caused the 4-6-7 to break (due to the temporary loss of his -1 DRM)": 8 vs 8 pins him, then 8 vs 7.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [5, 3],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
        { id: 'gL', def: 'ge.L81', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zK4', directors: ['gL'] } });
    const checks = t.events.filter((e) => e.type === 'sk1.check' && (e.payload as { reason?: string }).reason === 'FPF').map((e) => e.payload);
    expect(checks).toEqual([
      expect.objectContaining({ unit: 'gL', dr: 8, drm: 0, final: 8, target: 8, outcome: 'pinned' }),
      expect.objectContaining({ unit: 'g1', dr: 8, drm: 0, final: 8, target: 7, outcome: 'broken' }),
    ]);
  });

  const fpfByLeader = (dice: [number, number]) => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice,
      counters: {
        'ge.L92': { id: 'ge.L92', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -2, selfRally: true, elrReplacement: 'ge.L91' },
        'ge.468': { id: 'ge.468', nationality: 'ge', kind: 'squad', quality: 'E', fp: 4, range: 6, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, smoke: 2, elrExempt: false, reducesTo: 'ge.247', elrReplacement: 'ge.467' },
      } as never,
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK3' },
        // The leader's id sorts after the squad's: the order of the checks must come from the rule, not the ids.
        { id: 'a1', def: 'ge.468', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
        { id: 'zL', def: 'ge.L92', side: 'ge', hex: 'zK5', tags: { fire: 'final' } },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    const t = act(engine, s, { type: 'defFire', decl: { units: ['a1'], sw: [], target: 'zK4', directors: ['zL'] } });
    return { engine, t, checks: t.events.filter((e) => e.type === 'sk1.check' && (e.payload as { reason?: string }).reason === 'FPF').map((e) => e.payload) };
  };

  it('FPF NMC: a 9-2 directing an 8-morale squad on an Original DR of 10 breaks first, and the squad then checks without his -2 and breaks (SK1 3.2.1, 3.3.1)', () => {
    const { checks } = fpfByLeader([6, 4]);
    expect(checks).toEqual([
      expect.objectContaining({ unit: 'zL', dr: 10, drm: 0, target: 9, outcome: 'broken' }),
      expect.objectContaining({ unit: 'a1', dr: 10, drm: 0, final: 10, target: 8, outcome: 'broken' }),
    ]);
  });

  it('FPF NMC: a leader who passes unharmed lends his DRM to the squad after him (SK1 3.2.1)', () => {
    // Original DR 9: the 9-2 passes (9 vs 9 would pin him, so DR 8), and the 8-morale squad checks 8 -2 = 6 vs 8.
    const { checks } = fpfByLeader([5, 3]);
    expect(checks).toEqual([
      expect.objectContaining({ unit: 'zL', dr: 8, drm: 0, target: 9, outcome: 'passed' }),
      expect.objectContaining({ unit: 'a1', dr: 8, drm: -2, final: 6, target: 8, outcome: 'passed' }),
    ]);
  });

  it('FPF NMC: broken by his own FPF, the leader and squad play on into the next Player Turn with nothing left over', () => {
    const { engine, t } = fpfByLeader([6, 4]);
    let s = t.state;
    for (let i = 0; i < 400 && !(s.turn === 2 && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = engine.submit(s, legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'move.end') ?? legal[0]!).state;
    }
    expect(s.turn).toBe(2);
    for (const id of ['a1', 'zL']) {
      const p = s.pieces[id];
      if (!p || p.loc.kind === 'eliminated') continue;
      expect(p.tags['fire'], id).toBeUndefined();
      expect(p.tags['pinned'], id).toBeUndefined();
    }
  });

  it('a squad out of range of a moving stack still offers its LMG for Defensive First Fire', () => {
    // A 5-2-7 reaches four hexes at long range; its LMG six. The Germans step to five hexes away.
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.527', side: 'ru', hex: 'zK5' },
        { id: 'rLMG', def: 'ru.LMG', side: 'ru', heldBy: 'r1' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zE5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zF5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const t = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['rLMG'], target: 'zF5' } });
    expect(t.events.some((e) => e.type === 'sk1.fire.attack')).toBe(true);
  });

  it('a defender whose units are all marked First Fire is still asked, for Subsequent First Fire', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [4, 3, 3, 4],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { fire: 'first' } },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire')).toBe(true);
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect((t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number }).fp).toBe(2);
    expect(t.state.pieces['g1']!.tags['fire']).toBe('final');
  });

  it('a broken unit not under DM is placed under DM when an enemy moves adjacent to it (SK1 3.2.1)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK2' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { broken: true } },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
    // Two hexes away: not adjacent, no DM yet.
    expect(s.pieces['g1']!.tags['dm']).toBeUndefined();
    const t = act(engine, s, { type: 'move.step', to: 'zK4' });
    expect(t.state.pieces['g1']!.tags['dm']).toBe(true);
  });

  it('road bonus: earned only by road steps, and never spent on Smoke', () => {
    const road = { terrain: 'open', features: ['road:dirt'] };
    const { engine, state } = makeEngine({
      board: 'z',
      terrain: { zQ1: road, zQ2: road, zQ3: road, zQ4: road, zQ5: road, zQ6: road },
      roadHexsides: [['zQ1', 'zQ2'], ['zQ2', 'zQ3'], ['zQ3', 'zQ4'], ['zQ4', 'zQ5'], ['zQ5', 'zQ6']],
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      startPhase: 'MPh',
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zQ1' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' },
      ],
    });
    const step = (st: typeof state, to: string) => {
      const next = act(engine, st, { type: 'move.step', to }).state;
      return engine.currentDecision(next)?.kind === 'firstFire' ? act(engine, next, { type: 'defPass' }).state : next;
    };
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    expect(moveState({ state: s } as never)!.allowance['g1']).toBe(4);
    for (const to of ['zQ2', 'zQ3', 'zQ4', 'zQ5']) s = step(s, to);
    // All 4 MF spent along the road: the bonus pays for one more road step, but not for Smoke.
    expect(engine.validate(s, { type: 'move.smoke', unit: 'g1', target: 'zQ5', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/MF/);
    expect(engine.validate(s, { type: 'move.step', to: 'zR5', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/MF/);
    s = step(s, 'zQ6');
    expect(s.pieces['g1']!.loc).toEqual({ kind: 'hex', hex: 'zQ6' });

    // Leaving the road forfeits the bonus: three road hexes then open ground leaves no fifth MF.
    let t = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    for (const to of ['zQ2', 'zQ3', 'zQ4', 'zR4']) t = step(t, to);
    expect(() => act(engine, t, { type: 'move.step', to: 'zR5' })).toThrow(/MF/);
  });

  it('road bonus: forfeited by entering Smoke (SK1 1.1.1), even along the road', () => {
    const road = { terrain: 'open', features: ['road:dirt'] };
    const { engine, state } = makeEngine({
      board: 'z',
      terrain: { zQ1: road, zQ2: road, zQ3: road, zQ4: road, zQ5: road, zQ6: road },
      roadHexsides: [['zQ1', 'zQ2'], ['zQ2', 'zQ3'], ['zQ3', 'zQ4'], ['zQ4', 'zQ5'], ['zQ5', 'zQ6']],
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      startPhase: 'MPh',
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zQ1' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' },
      ],
      hexMarkers: { zQ3: { smoke: true } },
    });
    const step = (st: typeof state, to: string) => {
      const next = act(engine, st, { type: 'move.step', to }).state;
      return engine.currentDecision(next)?.kind === 'firstFire' ? act(engine, next, { type: 'defPass' }).state : next;
    };
    // Q2 (1 MF), Q3 through Smoke (road 1 + Smoke 1 = 2 MF), Q4 (1 MF): 4 MF spent, every hexside a road.
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    for (const to of ['zQ2', 'zQ3', 'zQ4']) s = step(s, to);
    expect(moveState({ state: s } as never)!.spent['g1']).toBe(4);
    expect(roadBonusEarned(moveState({ state: s } as never)!)).toBe(false);
    // No fifth MF: the Smoke hex cost the road bonus.
    expect(() => act(engine, s, { type: 'move.step', to: 'zQ5' })).toThrow(/MF/);

    // Nor does the bonus pay for the step into Smoke itself: Q2..Q5 on 4 MF, then Smoke in Q6 needs 2.
    const { engine: e2, state: s2 } = makeEngine({
      board: 'z',
      terrain: { zQ1: road, zQ2: road, zQ3: road, zQ4: road, zQ5: road, zQ6: road },
      roadHexsides: [['zQ1', 'zQ2'], ['zQ2', 'zQ3'], ['zQ3', 'zQ4'], ['zQ4', 'zQ5'], ['zQ5', 'zQ6']],
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      startPhase: 'MPh',
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zQ1' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' },
      ],
      hexMarkers: { zQ6: { smoke: true } },
    });
    let t = act(e2, s2, { type: 'move.start', units: ['g1'] }).state;
    for (const to of ['zQ2', 'zQ3', 'zQ4', 'zQ5']) {
      t = act(e2, t, { type: 'move.step', to }).state;
      if (e2.currentDecision(t)?.kind === 'firstFire') t = act(e2, t, { type: 'defPass' }).state;
    }
    expect(roadBonusEarned(moveState({ state: t } as never)!)).toBe(true);
    expect(() => act(e2, t, { type: 'move.step', to: 'zQ6' })).toThrow(/MF/);
  });

  it('a SMC wounded on the way drops to 3 MF at once and cannot Double Time (SK1 3.3)', () => {
    // Tester report: a leader wounded by Defensive First Fire after 3+ MF kept his 8 MF allowance and walked on.
    const setup = (doubleTime: boolean) =>
      makeEngine({
        board: 'z',
        scenario: { ...RU_VS_GE, firstSide: 'ge' },
        startPhase: 'MPh',
        // 4 FP column, -2 DRM (FFNAM, FFMO): DR 1+3 = 2 → K/1; wound severity 2 → wounded (no MC for the SMC).
        dice: [1, 3, 2],
        pieces: [
          { id: 'gL', def: 'ge.L81', side: 'ge', hex: 'zQ1' },
          { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zQ8' },
        ],
      });
    const walk = (engine: ReturnType<typeof setup>['engine'], st: ReturnType<typeof setup>['state'], hexes: string[]) => {
      for (const to of hexes) {
        st = act(engine, st, { type: 'move.step', to }).state;
        if (engine.currentDecision(st)?.kind === 'firstFire') st = act(engine, st, { type: 'defPass' }).state;
      }
      return st;
    };
    // Three MF spent, then the wound: finished where he stands.
    {
      const { engine, state } = setup(false);
      let s = act(engine, state, { type: 'move.start', units: ['gL'] }).state;
      s = walk(engine, s, ['zQ2', 'zQ3']);
      s = act(engine, s, { type: 'move.step', to: 'zQ4' }).state;
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
      s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'zQ4' } }).state;
      expect(s.pieces['gL']!.tags['wounds']).toBe(1);
      // His third MF was his last: he moves no further, a target there at 0 MF until his move is ended (SK1 3.3.1).
      expect(moveState({ state: s } as never)).toMatchObject({ units: ['gL'], allowance: { gL: 3 }, spent: { gL: 3 } });
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(false);
      s = act(engine, s, { type: 'move.end' }).state;
      expect(s.pieces['gL']!.tags['moved']).toBe(true);
      expect(moveState({ state: s } as never)).toBeUndefined();
    }
    // Double Time (8 MF), wounded after 2: one MF of a wounded SMC's three is left, no more.
    {
      const { engine, state } = setup(true);
      let s = act(engine, state, { type: 'move.start', units: ['gL'], doubleTime: true }).state;
      expect(moveState({ state: s } as never)!.allowance['gL']).toBe(8);
      s = walk(engine, s, ['zQ2']);
      s = act(engine, s, { type: 'move.step', to: 'zQ3' }).state;
      s = act(engine, s, { type: 'defFire', decl: { units: ['r1'], sw: [], target: 'zQ3' } }).state;
      expect(s.pieces['gL']!.tags['wounds']).toBe(1);
      const ms = moveState({ state: s } as never)!;
      expect(ms.allowance['gL']).toBe(3);
      expect(ms.spent['gL']).toBe(2);
      // His last MF, into Q4: the defender may fire at him there (SK1 3.3.1), then his move is ended.
      s = act(engine, s, { type: 'move.step', to: 'zQ4' }).state;
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru', data: { hex: 'zQ4', units: ['gL'] } });
      s = act(engine, s, { type: 'defPass' }).state;
      expect(s.pieces['gL']!.loc).toEqual({ kind: 'hex', hex: 'zQ4' });
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step')).toBe(false);
      s = act(engine, s, { type: 'move.end' }).state;
      expect(moveState({ state: s } as never)).toBeUndefined();
    }
  });

  it('a stack breaks up: the unit out of MF stops, the rest move on (SK1 3.3)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rMMG', def: 'ru.MMG', side: 'ru', heldBy: 'r1' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2'] }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.stopUnits')).toBe(true);
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state; // r1 (2 MF with the MMG) is spent, r2 has 2 left
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(() => act(engine, s, { type: 'move.step', to: 'zK3' })).toThrow(/r1 lacks the MF/);
    s = act(engine, s, { type: 'move.stopUnits', units: ['r1'] }).state;
    expect(s.pieces['r1']!.tags['moved']).toBe(true);
    expect(s.pieces['rMMG']!.tags['moved']).toBe(true);
    expect(moveState({ state: s } as never)!.units).toEqual(['r2']);
    s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['r2']!.loc).toMatchObject({ kind: 'hex', hex: 'zK3' });
    expect(s.pieces['r1']!.loc).toMatchObject({ kind: 'hex', hex: 'zJ3' });
    // Stopping the last mover ends the stack's move (after the defender's last chance to fire there).
    s = act(engine, s, { type: 'move.stopUnits', units: ['r2'] }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge', data: { hex: 'zK3', ending: true } });
    s = act(engine, s, { type: 'defPass' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
  });

  it('a step may name the units going on: the rest wait to move separately (SK1 3.3)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zG4' },
        { id: 'rMMG', def: 'ru.MMG', side: 'ru', heldBy: 'r1' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zG4' },
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zG4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const pass = (s: typeof state) => (engine.currentDecision(s)?.kind === 'firstFire' ? act(engine, s, { type: 'defPass' }).state : s);
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2', 'rL'] }).state;
    s = pass(act(engine, s, { type: 'move.step', to: 'zH4' }).state); // 1 MF of the stack's 6 (5 with the MMG)
    // Units outside the stack, or none at all, are refused.
    expect(() => act(engine, s, { type: 'move.step', to: 'zI4', units: ['g1'] })).toThrow(/not part of the moving stack/);
    expect(() => act(engine, s, { type: 'move.step', to: 'zI4', units: [] })).toThrow(/not part of the moving stack/);
    // The leader and r2 go on; r1 stays in H4 with its MMG, its remaining MF preserved.
    s = pass(act(engine, s, { type: 'move.step', to: 'zI4', units: ['rL', 'r2'] }).state);
    expect(s.pieces['r1']!.loc).toMatchObject({ kind: 'hex', hex: 'zH4' });
    expect(s.pieces['r1']!.tags['moved']).toBeUndefined();
    expect(s.pieces['rMMG']!.tags['moved']).toBeUndefined();
    expect(s.pieces['r2']!.loc).toMatchObject({ kind: 'hex', hex: 'zI4' });
    expect(s.pieces['rL']!.loc).toMatchObject({ kind: 'hex', hex: 'zI4' });
    let ms = moveState({ state: s } as never)!;
    expect(ms.units).toEqual(['r2', 'rL']);
    expect(ms.allowance['r2']).toBe(6); // still with its leader
    expect(ms.spent['r2']).toBe(2);
    // The squad goes on without the leader: its own 4 MF, 2 spent, so one more open hex is within them.
    s = pass(act(engine, s, { type: 'move.step', to: 'zJ4', units: ['r2'] }).state);
    expect(s.pieces['rL']!.loc).toMatchObject({ kind: 'hex', hex: 'zI4' });
    expect(s.pieces['rL']!.tags['moved']).toBeUndefined();
    ms = moveState({ state: s } as never)!;
    expect(ms.units).toEqual(['r2']);
    expect(ms.allowance['r2']).toBe(4);
    expect(ms.spent['r2']).toBe(3);
    // Every unit of the stack named: an ordinary step.
    s = pass(act(engine, s, { type: 'move.step', to: 'zJ5', units: ['r2'] }).state);
    expect(s.pieces['r2']!.loc).toMatchObject({ kind: 'hex', hex: 'zJ5' });
    expect(() => act(engine, s, { type: 'move.step', to: 'zJ6' })).toThrow(/lacks the MF/);
  });

  it('a step naming only units without the MF left to go on is refused, and stops no one (SK1 3.3)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zG4' },
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zG4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const pass = (s: typeof state) => (engine.currentDecision(s)?.kind === 'firstFire' ? act(engine, s, { type: 'defPass' }).state : s);
    let s = act(engine, state, { type: 'move.start', units: ['r2', 'rL'] }).state;
    for (const to of ['zH4', 'zI4', 'zJ4', 'zJ5', 'zJ6']) s = pass(act(engine, s, { type: 'move.step', to }).state); // 5 of 6 MF
    // Without the leader the squad has 4 MF, all spent: it may not go on alone, and the leader is not left behind.
    expect(() => act(engine, s, { type: 'move.step', to: 'zJ7', units: ['r2'] })).toThrow(/None of them has MF left/);
    expect(moveState({ state: s } as never)!.units).toEqual(['r2', 'rL']);
    expect(s.pieces['rL']!.tags['moved']).toBeFalsy();
  });

  it('ending a move with MF left gives the defender a last First Fire chance where the stack stands (SK1 3.3.1)', () => {
    // Double Time: 3 MF with the MMG, so the squad still has one left after the 2-MF building.
    const { engine, state } = setup([4, 3]);
    let s = act(engine, state, { type: 'move.start', units: ['r1'], doubleTime: true }).state;
    // Nothing spent yet: ending here draws no fire.
    expect(engine.currentDecision(act(engine, s, { type: 'move.end' }).state)).toMatchObject({ kind: 'phase', owner: 'ru' });
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge', data: { hex: 'zJ3', units: ['r1'], ending: true } });
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(t.events.some((e) => e.type === 'sk1.fire.attack')).toBe(true);
    // The MMG could still fire; once the defender is done the stack is finished.
    s = act(engine, t.state, { type: 'defPass' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(s.pieces['r1']!.tags['moved']).toBe(true);
  });

  it('a stack that spent its last MF is not asked about again when the move ends', () => {
    // 2 MF with the MMG, all spent entering the building: the defender was offered after that step and
    // could see nothing was left, so the end of the move draws no second question.
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(s.pieces['r1']!.tags['moved']).toBe(true);
  });

  it('a defender who has fired all it can at the stack there is not asked again when the move ends', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [4, 3, 5, 4],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    // The building cost 2 MF: First Fire, then Subsequent First Fire, and the squad has fired all it may there.
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    s = act(engine, s, { type: 'move.end' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(moveState({ state: s } as never)).toBeFalsy();
  });

  it('a leader pinned by Defensive First Fire takes the leader bonus with him (SK1 3.3, ASLRB A4.12)', () => {
    // NMC on the 4 column (DR 1+2 +2): the 8-1 rolls 3+5 = 8, exactly his morale, and is pinned; the 4-4-7 passes on 1+2.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [1, 2, 3, 5, 1, 2],
      pieces: [
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r2', 'rL'] }).state;
    expect(moveState({ state: s } as never)!.allowance['r2']).toBe(6);
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state; // 2 MF
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    expect(s.pieces['rL']!.tags['pinned']).toBe(true);
    // The squad goes on alone with its own 4 MF, 2 of them spent.
    const ms = moveState({ state: s } as never)!;
    expect(ms.units).toEqual(['r2']);
    expect(ms.allowance['r2']).toBe(4);
    expect(ms.spent['r2']).toBe(2);
  });

  it('a DC placer that spent its last MF on the placement still places it when its leader is pinned there (SK1 4.3, ASLRB A23.3)', () => {
    // The 4-4-7 with an 8-1 has 6 MF: 2 into the J3 building, 2 more to place the DC into the K3 building. The
    // First Fire at that expenditure pins the leader (as in the test above), so the squad falls back to its own
    // 4 MF, all spent. It is neither broken nor pinned, so the placement stands; it just moves no further.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain: { ...terrain, zK3: { terrain: 'building-stone' } },
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [1, 2, 3, 5, 1, 2],
      pieces: [
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zI4' },
        { id: 'rDC', def: 'ge.DC', side: 'ru', heldBy: 'r2' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const pass = (st: typeof state) => (engine.currentDecision(st)?.kind === 'firstFire' ? act(engine, st, { type: 'defPass' }).state : st);
    let s = act(engine, state, { type: 'move.start', units: ['r2', 'rL'] }).state;
    s = pass(act(engine, s, { type: 'move.step', to: 'zJ3' }).state);
    s = act(engine, s, { type: 'move.placeDc', dc: 'rDC', target: 'zK3' }).state;
    expect(moveState({ state: s } as never)!.spent['r2']).toBe(4);
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    expect(s.pieces['rL']!.tags['pinned']).toBe(true);
    expect(s.pieces['r2']!.tags['pinned']).toBeFalsy();
    s = pass(s);
    expect(s.pieces['rDC']!.loc).toEqual({ kind: 'hex', hex: 'zK3' });
    expect(s.pieces['rDC']!.tags).toMatchObject({ dcPlaced: true, dcPlacer: 'r2' });
    // Out of MF, the squad moves no further; once its move is ended the phase goes on and ends normally.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step')).toBe(false);
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('DFPh');
  });

  it('Smoke grenades: once per unit per MPh, so each squad of a moving stack may try (SK1 3.3)', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { ...RU_VS_GE, firstSide: 'ge' },
      startPhase: 'MPh',
      dice: [2, 3],
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zQ1' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zQ1' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zA1' },
      ],
    });
    const go = (st: typeof state, a: Record<string, unknown>) => {
      const next = act(engine, st, a as never).state;
      return engine.currentDecision(next)?.kind === 'firstFire' ? act(engine, next, { type: 'defPass' }).state : next;
    };
    let s = go(state, { type: 'move.start', units: ['g1', 'g2'] });
    s = go(s, { type: 'move.smoke', unit: 'g1', target: 'zQ1' });
    const again = (unit: string) => engine.validate(s, { type: 'move.smoke', unit, target: 'zQ1', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    expect(again('g1')).toMatch(/already attempted Smoke/);
    expect(again('g2')).toBeNull();
    s = go(s, { type: 'move.smoke', unit: 'g2', target: 'zQ1' });
    expect(moveState({ state: s } as never)!.smokeTriedBy).toEqual(['g1', 'g2']);
    expect(again('g2')).toMatch(/already attempted Smoke/);
  });

  it('rejects movement beyond MF and into enemy hexes', () => {
    const { engine, state } = setup();
    const s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    expect(() => act(engine, s, { type: 'move.step', to: 'zK5' })).toThrow();
    const s2 = act(engine, s, { type: 'move.step', to: 'zJ3' }).state; // 2 MF: all of it
    const s3 = engine.currentDecision(s2)?.kind === 'firstFire' ? act(engine, s2, { type: 'defPass' }).state : s2;
    expect(() => act(engine, s3, { type: 'move.step', to: 'zK3' })).toThrow(/MF/);
  });
});

describe('Follow-up Defensive First Fire (SK1 3.3.1, ASLRB A8.14)', () => {
  // Two Russian 4-4-7s move yN5 → yN6 (Open Ground); German 4-6-7s wait in yN8 and yN9.
  const setup = (dice: number[]) =>
    makeEngine({
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice,
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yN5' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yN5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yN8' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yN9' },
      ],
    });
  const results = (t: { events: { type: string; payload: unknown }[] }) =>
    Object.fromEntries(t.events.filter((e) => e.type === 'sk1.fire.result').map((e) => [(e.payload as { unit: string }).unit, (e.payload as { finalDr: number }).finalDr]));

  it('a stack broken whole by Defensive First Fire may be fired on again there, FFNAM/FFMO still applying, before its move ends', () => {
    // S35: a T-34's MA broke a whole stack and its CMG was offered no shot after.
    // g1: DR 4+3 -2 = 5, a NMC; r1 5+4 and r2 6+3 fail by 2 (within ELR 3): both broken.
    const { engine, state } = setup([4, 3, 5, 4, 6, 3, 5, 1, 6, 6, 6, 6]);
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yN6' }).state;
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'yN6' } }).state;
    expect([s.pieces['r1']!.tags['broken'], s.pieces['r2']!.tags['broken']]).toEqual([true, true]);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge', data: { hex: 'yN6', units: ['r1', 'r2'] } });
    // Passing ends the move there.
    const passed = act(engine, s, { type: 'defPass' }).state;
    expect(moveState(engine.env(passed))).toBeUndefined();
    expect(engine.currentDecision(passed)).toMatchObject({ kind: 'phase', owner: 'ru' });
    // g2: DR 5+1 with FFNAM and FFMO still -2 against the broken movers.
    const second = act(engine, s, { type: 'defFire', decl: { units: ['g2'], sw: [], target: 'yN6' } });
    expect((second.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { drm: number }).drm).toBe(-2);
    expect(results(second)).toEqual({ r1: 4, r2: 4 });
    // With no German shot left, the move is over and the mover may move another unit.
    expect(moveState(engine.env(second.state))).toBeUndefined();
    expect(engine.currentDecision(second.state)).toMatchObject({ kind: 'phase', owner: 'ru' });
  });

  it('a unit broken there is left behind when the rest of its stack moves on, and no longer a target', () => {
    // g1: DR 4+3 -2 = 5, a NMC; r1 5+4 fails (broken), r2 1+2 passes and walks on to yN7.
    const { engine, state } = setup([4, 3, 5, 4, 1, 2, 5, 1, 6, 6, 6, 6]);
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yN6' }).state;
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'yN6' } }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', data: { units: ['r2', 'r1'] } });
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yN7' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', data: { hex: 'yN7', units: ['r2'] } });
    expect(Object.keys(results(act(engine, s, { type: 'defFire', decl: { units: ['g2'], sw: [], target: 'yN7' } })))).toEqual(['r2']);
  });
});

describe('Assault Movement shown to the defender (SK1 3.3: no FFNAM against it, 3.3.1)', () => {
  const setup = () =>
    makeEngine({
      startPhase: 'MPh',
      pieces: [
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yN5' },
        { id: 'a2', def: 'am.747', side: 'am', hex: 'yM5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yN8' },
      ],
    });
  const am = (s: Parameters<typeof moveState>[0]['state']) => {
    const ms = moveState({ state: s } as never);
    return !!ms && assaultMoving(ms);
  };

  it('holds while the stack is asked about by Defensive First Fire, and not for a stack moving normally', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a1'], assault: true }).state;
    expect(am(s)).toBe(true);
    s = act(engine, s, { type: 'move.step', to: 'yN6' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(am(s)).toBe(true);
    s = act(engine, s, { type: 'defPass' }).state;
    if (moveState({ state: s } as never)) s = act(engine, s, { type: 'move.end' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(am(s)).toBe(false);

    // The next stack moves normally: nothing to show.
    s = act(engine, s, { type: 'move.start', units: ['a2'] }).state;
    expect(am(s)).toBe(false);
    s = act(engine, s, { type: 'move.step', to: 'yM6' }).state;
    expect(am(s)).toBe(false);
  });

  it('is gone by the next Player Turn, and the unit moves again normally', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a1'], assault: true }).state;
    s = act(engine, s, { type: 'move.step', to: 'yN6' }).state;
    for (let i = 0; i < 60 && !(s.turn === 1 && s.attacker !== state.attacker && s.phase === 'MPh') && !(s.turn > 1 && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const a = engine.legalActions(s, d.owner).find((x) => x.type === 'defPass' || x.type === 'move.end' || x.type === 'endPhase') ?? engine.legalActions(s, d.owner)[0]!;
      s = engine.submit(s, a).state;
    }
    expect(s.phase).toBe('MPh');
    expect(am(s)).toBe(false);
    expect(moveState({ state: s } as never)).toBeFalsy();
  });
});

// Assault Movement: one hex, "and the move does not take all of the unit's MF" (SK1 3.3; ASLRB A4.61). What a unit
// spends in place counts too: Smoke grenades, a Recovery, a DC.
describe('Assault Movement may not use all MF, Smoke and the rest included', () => {
  // A grenade dr of 1 (a 6 would end the unit's move, SK1 3.3), then 3s.
  const setup = () =>
    makeEngine({
      startPhase: 'MPh',
      dice: [1, ...new Array(20).fill(3)],
      terrain: { yN6: { terrain: 'building-stone' } },
      pieces: [
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yN5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yN9' },
      ],
    });
  const check = (engine: ReturnType<typeof setup>['engine'], s: Parameters<typeof moveState>[0]['state'], a: Record<string, unknown>) =>
    engine.validate(s, { ...a, side: 'am', decisionId: engine.currentDecision(s)!.id } as never);
  const pass = (engine: ReturnType<typeof setup>['engine'], s: Parameters<typeof moveState>[0]['state']) => {
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    return s;
  };

  it('into a building for 2 of 4 MF, then no Smoke in the next hex (2 MF more); Smoke in its own hex (1 MF) is fine', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a1'], assault: true }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'yN6' }).state);
    expect(moveState({ state: s } as never)!.spent['a1']).toBe(2);
    expect(check(engine, s, { type: 'move.smoke', unit: 'a1', target: 'yN7' })).toMatch(/Assault Movement may not use all MF/);
    expect(check(engine, s, { type: 'move.smoke', unit: 'a1', target: 'yN6' })).toBeNull();
    // Moving normally, the same Smoke is allowed: it is the Assault Movement that limits it.
    const { engine: e2, state: s2 } = setup();
    let t = act(e2, s2, { type: 'move.start', units: ['a1'] }).state;
    t = pass(e2, act(e2, t, { type: 'move.step', to: 'yN6' }).state);
    expect(check(e2, t, { type: 'move.smoke', unit: 'a1', target: 'yN7' })).toBeNull();
  });

  it('Smoke first counts toward the step: 1 MF of Smoke, then a 2 MF building is still under 4; open ground after 3 MF of Smoke is not', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['a1'], assault: true }).state;
    s = pass(engine, act(engine, s, { type: 'move.smoke', unit: 'a1', target: 'yN5' }).state);
    expect(check(engine, s, { type: 'move.step', to: 'yN6' })).toBeNull();
    // A 3-MF spend in place is not possible with grenades; a step after 3 MF already spent would take all 4.
    const ms = moveState({ state: s } as never)!;
    const spent3 = { ...s, ext: { ...s.ext, 'sk1.move': { ...ms, spent: { a1: 3 } } } };
    expect(check(engine, spent3, { type: 'move.step', to: 'yM5' })).toMatch(/Assault Movement may not use all MF|lacks the MF/);
  });
});

// A unit moves by expending MF (ASLRB A4.1, A4.11): choosing the stack is not yet movement, so the choice may be
// taken back until it spends any. After that the move ends only with `move.end`, and the units have moved.
describe('Cancelling a move before any MF is spent', () => {
  const setup = () =>
    makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rL', def: 'ru.L91', side: 'ru', hex: 'zI4', tags: { stackedOn: 'r1' } },
        { id: 'rLMG', def: 'ru.LMG', side: 'ru', heldBy: 'r2' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
  const check = (engine: ReturnType<typeof setup>['engine'], s: Parameters<typeof act>[1], type: string) => {
    const d = engine.currentDecision(s)!;
    return engine.validate(s, { type, side: d.owner, decisionId: d.id } as never);
  };

  it('puts the stack back as it was: no move, no CX, the leader on his old MMC, nothing marked moved', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r2', 'rL'], doubleTime: true }).state;
    expect(s.pieces['r2']!.tags['cx']).toBe(true);
    expect(s.pieces['rL']!.tags['stackedOn']).toBe('r2');
    expect(check(engine, s, 'move.cancel')).toBeNull();
    s = act(engine, s, { type: 'move.cancel' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    for (const id of ['r2', 'rL', 'rLMG']) {
      expect(s.pieces[id]!.tags['cx']).toBeUndefined();
      expect(s.pieces[id]!.tags['moved']).toBeUndefined();
    }
    expect(s.pieces['rL']!.tags['stackedOn']).toBe('r1');
    // Any of them may now move, in another stack or the same one.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r2'))).toBe(true);
    s = act(engine, s, { type: 'move.start', units: ['r1', 'rL'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['r1']!.loc).toMatchObject({ kind: 'hex', hex: 'zJ3' });
  });

  it('a SW dropped before any MF is spent does not commit the move', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r2'] }).state;
    s = act(engine, s, { type: 'move.drop', sw: 'rLMG' }).state;
    expect(check(engine, s, 'move.cancel')).toBeNull();
    s = act(engine, s, { type: 'move.cancel' }).state;
    expect(s.pieces['r2']!.tags['moved']).toBeUndefined();
  });

  it('once MF are spent the move is committed: no cancel, and the units cannot move again this turn', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(check(engine, s, 'move.cancel')).toMatch(/MF have been spent/);
    s = act(engine, s, { type: 'move.end' }).state;
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    expect(s.pieces['r1']!.tags['moved']).toBe(true);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r1'))).toBe(false);
  });

  it('a unit stopped also commits the move', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2'] }).state;
    s = act(engine, s, { type: 'move.stopUnits', units: ['r1'] }).state;
    expect(check(engine, s, 'move.cancel')).toMatch(/can no longer be cancelled/);
  });

  it('is never offered among the legal actions (the computer opponent has no use for it)', () => {
    const { engine, state } = setup();
    const s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.cancel')).toBe(false);
    expect(check(engine, state, 'move.cancel')).toMatch(/No stack is moving/);
  });

  it('across turns: after a cancel the units move and are fired on normally in the next Player Turn', () => {
    const { engine, state } = setup();
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2', 'rL'], doubleTime: true }).state;
    s = act(engine, s, { type: 'move.cancel' }).state;
    // Play on to the Russians' next MPh, passing and ending phases.
    for (let i = 0; i < 200 && !(s.turn > state.turn && s.attacker === 'ru' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const a = engine.legalActions(s, d.owner).find((x) => x.type === 'defPass' || x.type === 'move.end' || x.type === 'endPhase') ?? engine.legalActions(s, d.owner)[0]!;
      s = engine.submit(s, a).state;
    }
    expect(s.phase).toBe('MPh');
    expect(s.attacker).toBe('ru');
    expect(moveState({ state: s } as never)).toBeFalsy();
    for (const id of ['r1', 'r2', 'rL']) expect(s.pieces[id]!.tags['moved']).toBeUndefined();
    s = act(engine, s, { type: 'move.start', units: ['r1'], doubleTime: true }).state;
    expect(moveState({ state: s } as never)!.cancel).toBeDefined();
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(check(engine, s, 'move.cancel')).not.toBeNull();
  });
});

describe('A unit that spends its last MF in a Location is still a First Fire target there (SK1 3.3.1, ASLRB A8.1)', () => {
  // SK1 3.3.1: "Any time a unit or stack expends MF in the LOS of a Good Order DEFENDER unit, the DEFENDER has the option
  // to temporarily halt movement while he fires at it in that location"; the attacker "must give the DEFENDER ample
  // opportunity to declare his fire before moving on". That holds for the expenditure that uses a unit's last MF, also
  // when its allowance has just shrunk (a leader bonus lost, SK1 3.3, ASLRB A4.12; a wound, SK1 3.3, ASLRB A17.2).
  type Game = ReturnType<typeof makeEngine>;
  const setup = (dice: number[]) =>
    makeEngine({
      board: 'z',
      terrain: { ...terrain, zK3: { terrain: 'building-stone' } },
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice,
      pieces: [
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zI4' },
        { id: 'r3', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
  const pass = (engine: Game['engine'], st: Game['state']) => (engine.currentDecision(st)?.kind === 'firstFire' ? act(engine, st, { type: 'defPass' }).state : st);
  // NMC on the 4 column (DR 1+2 +2): the 8-1 rolls 3+5 = 8 and is pinned; the 4-4-7 passes on 1+2.
  const pinLeader = ({ engine, state }: Game) => {
    let s = act(engine, state, { type: 'move.start', units: ['r2', 'rL'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state; // 2 MF
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } }).state;
    expect(s.pieces['rL']!.tags['pinned']).toBe(true);
    s = pass(engine, s);
    expect(moveState({ state: s } as never)).toMatchObject({ units: ['r2'], allowance: { r2: 4 }, spent: { r2: 2 } });
    return s;
  };
  // Every decision passed or ended until the other side's Player Turn begins.
  const toNextPlayerTurn = (engine: Game['engine'], st: Game['state']) => {
    let s = st;
    const attacker = s.attacker;
    for (let i = 0; i < 60 && s.attacker === attacker; i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, d.kind === 'phase' ? { type: 'endPhase' } : { type: 'defPass' }).state;
    }
    expect(s.attacker).not.toBe(attacker);
    return s;
  };

  it('the leader bonus lost on the way, the squad entering a building with its last MF is offered to the defender', () => {
    const game = setup([1, 2, 3, 5, 1, 2]);
    const { engine } = game;
    let s = pinLeader(game);
    s = act(engine, s, { type: 'move.step', to: 'zK3' }).state; // 2 more MF: all of its own 4
    expect(moveState({ state: s } as never)).toMatchObject({ hex: 'zK3', units: ['r2'], spent: { r2: 4 } });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge', data: { hex: 'zK3', units: ['r2'] } });
    const env = engine.env(s);
    expect(env.query('move.firstFireAvailable', { hex: 'zK3', units: ['r2'], side: 'ge' }, false)).toBe(true);
    // g2 has not fired: First Fire; g1 already has: Subsequent First Fire.
    expect(simpleDeclarations(env, 'ge', ['zK3'], 'first', ['r2']).some((d) => d.units.includes('g2'))).toBe(true);
    expect(simpleDeclarations(env, 'ge', ['zK3'], 'subsequentFirst', ['r2']).some((d) => d.units.includes('g1'))).toBe(true);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire')).toBe(true);
    // The defender passes; the squad, with no MF left, moves no further and its move ends without a second window.
    s = act(engine, s, { type: 'defPass' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(engine.validate(s, { type: 'move.step', to: 'zL3', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/MF/);
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    // The next unit moves.
    s = act(engine, s, { type: 'move.start', units: ['r3'] }).state;
    expect(moveState({ state: s } as never)).toMatchObject({ units: ['r3'] });
  });

  it('the defender may fire at it there, and in the next Player Turn no movement or pin marker is left', () => {
    // g2 at the squad in K3: 4 FP, DR 3+3 +3 (TEM) +... no effect.
    const game = setup([1, 2, 3, 5, 1, 2, 6, 6]);
    const { engine } = game;
    let s = pinLeader(game);
    s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
    const fired = act(engine, s, { type: 'defFire', decl: { units: ['g2'], sw: [], target: 'zK3' } });
    expect(fired.events.some((e) => e.type === 'sk1.fire.attack')).toBe(true);
    s = pass(engine, fired.state);
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
    s = toNextPlayerTurn(engine, s);
    for (const id of ['r2', 'rL', 'r3', 'g1', 'g2']) {
      expect(s.pieces[id]!.tags['moved']).toBeFalsy();
      expect(s.pieces[id]!.tags['pinned']).toBeFalsy();
    }
    // The German MPh: g2 moves freely, and the squad in K3 is a target for the Russians.
    while (s.phase !== 'MPh') s = act(engine, s, { type: 'endPhase' }).state;
    s = act(engine, s, { type: 'move.start', units: ['g2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zL4' }).state;
    expect(moveState({ state: s } as never)).toMatchObject({ units: ['g2'] });
  });

  it('a wounded SMC entering a Location with his last MF is offered to the defender', () => {
    // The 8-1 alone, wounded on the way after 2 MF: a wounded SMC has 3 MF (SK1 3.3), so his next MF is his last.
    const game = makeEngine({
      board: 'z',
      terrain,
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      pieces: [
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zI4' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const { engine } = game;
    let s = act(engine, game.state, { type: 'move.start', units: ['rL'] }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ3' }).state);
    s = { ...s, pieces: { ...s.pieces, rL: { ...s.pieces['rL']!, tags: { ...s.pieces['rL']!.tags, wounds: 1 } } } };
    s = act(engine, s, { type: 'move.step', to: 'zJ4' }).state; // 1 MF: his third
    expect(moveState({ state: s } as never)).toMatchObject({ hex: 'zJ4', units: ['rL'], allowance: { rL: 3 }, spent: { rL: 3 } });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge', data: { hex: 'zJ4', units: ['rL'] } });
    s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(s.pieces['rL']!.tags['pinned']).toBeFalsy();
  });

  it('a unit that had already spent more than its new allowance moves no further and draws no extra window', () => {
    // 2 (J3) + 2 (K3) + 1 (K4) = 5 of the stack's 6 MF; First Fire then pins the leader in K4. The squad's own 4 MF are
    // overspent: it stops there with the leader, and with no shot left at that expenditure the move is over.
    // Adjacent, 8 FP: DR 4+6 -2 = 8, a NMC; the 8-1 rolls 3+5 and is pinned, the 4-4-7 passes on 1+2.
    const game = setup([4, 6, 3, 5, 1, 2]);
    const { engine } = game;
    let s = act(engine, game.state, { type: 'move.start', units: ['r2', 'rL'] }).state;
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zJ3' }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'zK3' }).state);
    s = act(engine, s, { type: 'move.step', to: 'zK4' }).state;
    expect(moveState({ state: s } as never)!.spent['r2']).toBe(5);
    s = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zK4' } }).state;
    expect(s.pieces['rL']!.tags['pinned']).toBe(true);
    // g2 may not fire alone at this same expenditure that g1 has fired on (SK1 1.2.4, ASLRB A7.55), so no shot is left.
    expect(moveState({ state: s } as never)).toBeFalsy();
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ru' });
    expect(s.pieces['r2']!.tags['moved']).toBe(true);
  });
});
