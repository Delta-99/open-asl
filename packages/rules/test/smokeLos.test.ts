import { describe, expect, it } from 'vitest';
import { statics } from '../src';
import { GE_VS_BR, act, makeEngine } from './fixtures';

describe('Smoke along a hexside (ASLRB A24.2, B.6)', () => {
  const game = (markers: Record<string, Record<string, unknown>>) => {
    const { engine, state } = makeEngine({ scenario: GE_VS_BR, pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }] });
    const env = engine.env({ ...state, hexMarkers: { ...state.hexMarkers, ...markers } } as typeof state);
    return { env, los: (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] }) };
  };

  it('a LOS exactly along a hexside of a Smoke hex is hindered by it', () => {
    const { env, los } = game({ yM6: { smoke58: 'smoke', smoke58Disp: true } });
    // N6 to L6 runs along the hexside between M6 and its neighbour.
    expect(statics(env).map.lineSteps!('yN6', 'yL6')).toEqual([expect.arrayContaining(['yM6'])]);
    expect(statics(env).map.lineSteps!('yN6', 'yL6')[0]).toHaveLength(2);
    expect(los('yN6', 'yL6')).toMatchObject({ clear: true, hindrance: 2 });
  });

  it('Smoke on both sides of the hexside counts once, the larger DRM', () => {
    const { env, los } = game({});
    const [pair] = statics(env).map.lineSteps!('yN6', 'yL6');
    const both = game({ [pair![0]!]: { smoke58: 'smoke', smoke58Disp: true }, [pair![1]!]: { smoke58: 'smoke' } });
    expect(los('yN6', 'yL6').hindrance).toBe(0);
    expect(both.los('yN6', 'yL6').hindrance).toBe(3);
  });
});

// ASLRB A24.2: "the application of SMOKE Hindrance DRM is cumulative for each SMOKE counter" and any number may be
// placed in a hex, but one Location's SMOKE DRM is never more than +3; SK4 1.2.5 "up to a maximum of +3 per hex". The
// outgoing +1 comes on top (A24.8). A Smoke grenade counter is +2 (SK1 3.3, A24.5).
describe('Several Smoke counters in one hex (ASLRB A24.2, SK4 1.2.5)', () => {
  const game = (markers: Record<string, Record<string, unknown>>) => {
    const { engine, state } = makeEngine({ scenario: GE_VS_BR, pieces: [{ id: 'e1', def: 'ge.467', side: 'ge', hex: 'yK5' }] });
    const env = engine.env({ ...state, hexMarkers: { ...state.hexMarkers, ...markers } } as typeof state);
    return { env, los: (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] }) };
  };
  const base = game({}).los('yN6', 'yL6').hindrance;
  const pair = (env: ReturnType<typeof game>['env']) => statics(env).map.lineSteps!('yN6', 'yL6')[0]!;
  const through = (smoke: Record<string, unknown>) => {
    const { env } = game({});
    return game({ [pair(env)[0]!]: smoke }).los('yN6', 'yL6').hindrance - base;
  };

  it('one grenade counter is +2; two or more add up to the +3 cap', () => {
    expect(through({ smoke: 1 })).toBe(2);
    expect(through({ smoke: true })).toBe(2);
    expect(through({ smoke: 2 })).toBe(3);
    expect(through({ smoke: 4 })).toBe(3);
  });

  it('a grenade counter adds to a ⅝" counter, still at most +3', () => {
    expect(through({ smoke: 1, smoke58: 'wp', smoke58Disp: true })).toBe(3);
    expect(through({ smoke: 1, smoke58: 'smoke' })).toBe(3);
  });

  it('⅝" counters add up too: two Dispersed Smoke +2 make +3, two Dispersed WP +1 make +2', () => {
    expect(through({ smoke58: 'smoke.d@ge' })).toBe(2);
    expect(through({ smoke58: 'smoke.d@ge,smoke.d@br' })).toBe(3);
    expect(through({ smoke58: 'wp.d@ge,wp.d@br' })).toBe(2);
    expect(through({ smoke58: 'wp.d@ge,wp.d@br,wp.d@ge' })).toBe(3);
  });

  it('firing out of the hex adds +1 beyond the cap (A24.8)', () => {
    const one = game({ yN6: { smoke: 1 } }).los('yN6', 'yL6').hindrance;
    const four = game({ yN6: { smoke: 4 } }).los('yN6', 'yL6').hindrance;
    expect(one - base).toBe(3);
    expect(four - base).toBe(4);
  });
});

describe('Smoke grenades placed by several units in one hex', () => {
  // German squads in yN6 Smoke yM6 one after the other; the British squad in yL6 is seen through it.
  const setup = () =>
    makeEngine({
      scenario: GE_VS_BR,
      startPhase: 'MPh',
      dice: [1, 1, 1],
      pieces: [
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yN6' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yN6' },
        { id: 'g3', def: 'ge.467', side: 'ge', hex: 'yN6' },
        { id: 'b1', def: 'br.457', side: 'br', hex: 'yA1' },
      ],
    });
  const smokeFrom = (engine: ReturnType<typeof setup>['engine'], s: ReturnType<typeof setup>['state'], unit: string, target: string) => {
    s = act(engine, s, { type: 'move.start', units: [unit] }).state;
    s = act(engine, s, { type: 'move.smoke', unit, target }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    return s;
  };
  const hindrance = (engine: ReturnType<typeof setup>['engine'], s: ReturnType<typeof setup>['state']) =>
    engine.env(s).query('los.trace', { from: 'yL6', to: 'yN6' }, { clear: true, hindrance: 0, parts: [] }).hindrance;

  it('each success is another counter: +2, then +3, and +3 stays the most; all gone after the MPh', () => {
    const { engine, state } = setup();
    const target = statics(engine.env(state)).map.lineSteps!('yL6', 'yN6')[0]![0]!;
    const base = hindrance(engine, state);
    let s = smokeFrom(engine, state, 'g1', target);
    expect(s.hexMarkers[target]?.['smoke']).toBe(1);
    expect(hindrance(engine, s) - base).toBe(2);
    s = smokeFrom(engine, s, 'g2', target);
    expect(s.hexMarkers[target]?.['smoke']).toBe(2);
    expect(hindrance(engine, s) - base).toBe(3);
    s = smokeFrom(engine, s, 'g3', target);
    expect(s.hexMarkers[target]?.['smoke']).toBe(3);
    expect(hindrance(engine, s) - base).toBe(3);
    // SK1 3.3: grenade Smoke comes off at the end of the MPh, every counter of it.
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).not.toBe('MPh');
    expect(s.hexMarkers[target]?.['smoke']).toBeUndefined();
    expect(hindrance(engine, s)).toBe(base);
  });
});

// SK1 2.0: Smoke designates the entire hex, hexsides included; "a LOS that enters such a hex (even if just traced along
// such a hexside) is affected". ASLRB B.6: "mere entrance of the hex (even if only to trace a LOS to or through a vertex
// of such a hex)" suffices. On board z the line R3 to S8 passes exactly through the vertex where R6, S6 and S7 meet (and,
// by symmetry, the one where R4, R5 and S5 meet).
describe('Smoke at a vertex the LOS passes through (SK1 2.0, ASLRB B.6)', () => {
  const zGame = (markers: Record<string, Record<string, unknown>>) => {
    const { engine, state } = makeEngine({ board: 'z', scenario: GE_VS_BR, terrain: { zS8: { terrain: 'building-stone' } }, pieces: [], hexMarkers: markers });
    const env = engine.env(state);
    return { env, los: (from: string, to: string) => env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] }) };
  };

  it('the hex line R3 to S8 touches R6 at a vertex, from either end, at range 3 with S6', () => {
    const map = statics(zGame({}).env).map;
    expect(map.lineSteps!('zR3', 'zS8')).toEqual([['zR4'], ['zR5', 'zS5'], ['zS6', 'zR6'], ['zS7']]);
    expect(map.lineSteps!('zS8', 'zR3')).toEqual([['zS7'], ['zS6', 'zR6'], ['zR5', 'zS5'], ['zR4']]);
  });

  it('a Smoke grenade counter in R6 hinders the LOS R3 to S8 +2, either way', () => {
    const { los } = zGame({ zR6: { smoke: 1 } });
    expect(los('zR3', 'zS8')).toMatchObject({ clear: true, hindrance: 2, parts: [expect.objectContaining({ hex: 'zR6', drm: 2 })] });
    expect(los('zS8', 'zR3')).toMatchObject({ clear: true, hindrance: 2 });
  });

  it('Smoke in hexes the line does not touch leaves it unhindered', () => {
    expect(zGame({ zQ6: { smoke: 1 }, zT6: { smoke: 1 }, zR7: { smoke: 1 } }).los('zR3', 'zS8')).toMatchObject({ clear: true, hindrance: 0 });
  });

  it('Smoke in both hexes at one vertex, at one range, counts once (ASLRB A6.7)', () => {
    // S6 is passed through and R6 only touched; both are 3 hexes from R3.
    expect(zGame({ zR6: { smoke: 1 }, zS6: { smoke: 1 } }).los('zR3', 'zS8')).toMatchObject({ clear: true, hindrance: 2 });
    expect(zGame({ zR6: { smoke: 2 }, zS6: { smoke: 1 } }).los('zR3', 'zS8')).toMatchObject({ clear: true, hindrance: 3 });
  });

  it('Smoke on both sides of a hexside the LOS runs along counts +2 once (ASLRB A24.2, A6.7)', () => {
    const map = statics(zGame({}).env).map;
    // N6 to L6 runs along the hexside between M6 and its neighbour.
    const [pair] = map.lineSteps!('zN6', 'zL6');
    expect(pair).toHaveLength(2);
    const both = zGame({ [pair![0]!]: { smoke: 1 }, [pair![1]!]: { smoke: 1 } });
    expect(both.los('zN6', 'zL6')).toMatchObject({ clear: true, hindrance: 2 });
  });

  it('Defensive First Fire through it takes the +2 and leaves no Residual FP (SK1 3.3, 3.3.1)', () => {
    // A 4-6-7 and an 8-1 in R3 fire at a squad entering the stone building S8: 4 FP on the 4 column; +3 TEM, -1
    // leadership, -1 FFNAM, +2 Smoke. Residual FP: the 4 column halved to 2, less one column per point of outside DRM
    // (the +2 Hindrance) leaves none.
    const run = (markers: Record<string, Record<string, unknown>>) => {
      const { engine, state } = makeEngine({
        board: 'z',
        scenario: { ...GE_VS_BR, firstSide: 'br' },
        terrain: { zS8: { terrain: 'building-stone' } },
        startPhase: 'MPh',
        dice: [6, 5],
        hexMarkers: markers,
        pieces: [
          { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zR3' },
          { id: 'gL', def: 'ge.L81', side: 'ge', hex: 'zR3' },
          { id: 'b1', def: 'br.457', side: 'br', hex: 'zS9' },
        ],
      });
      let s = act(engine, state, { type: 'move.start', units: ['b1'] }).state;
      s = act(engine, s, { type: 'move.step', to: 'zS8' }).state;
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
      const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zS8', directors: ['gL'] } });
      const attack = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { column: number; drm: number; explain: { label?: string }[] };
      return { attack, residual: t.state.hexMarkers['zS8']?.['residualFp'] };
    };
    const clear = run({});
    expect(clear.attack).toMatchObject({ column: 4, drm: 1 });
    expect(clear.residual).toBe(2);
    const smoked = run({ zR6: { smoke: 1 } });
    expect(smoked.attack).toMatchObject({ column: 4, drm: 3 });
    expect(smoked.attack.explain.map((n) => n.label)).toEqual(['+3 TEM (Stone Building)', '+2 LOS Hindrance', '-1 leadership', '-1 FFNAM']);
    expect(smoked.residual ?? 0).toBe(0);
  });
});
