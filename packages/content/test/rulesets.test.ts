import { describe, expect, it } from 'vitest';
import { ALL_SCENARIOS, ASL_TESTBED_SCENARIO, COMMERCIAL_SCENARIOS, isPlayable, rulesetFor, scenariosOfRuleset, staticsFor } from '../src';
import { aslCoreModules, aslConcealmentModules, piecesModule, scenarioRuleset, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';

/**
 * Every Starter Kit scenario's ruleset id and version hash, as they were before the Full ASL ruleset
 * was added (2026-11-04). Live matches are pinned to these hashes: adding ASL modules must never
 * change them. A deliberate SK ruleset change updates this table in the same commit.
 */
const SK_RULESETS: Record<string, [string, string]> = {
  'sk-s7': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'sk-s8': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'sk-s17': ['asl-sk2', '1c980a3de9543afa15ea723e000f17545359fb043a750cd784afc781baccaf5a'],
  'sk-s18': ['asl-sk2', 'f0269c65169e5d80555a91cfd87015a4f3dda81fb45cfa6c1635dfb9743f994c'],
  'sk-s19': ['asl-sk1', 'c655a950f1070bf14d3be7d780ba767f9f7b06be76643967b43cc71ddedec87e'],
  'sk-s28': ['asl-sk3', '97ca249b33f4e727277644e5e34977fff7d43564c4adb03cd5e32670bae6847c'],
  'sk-s29': ['asl-sk2', '6ac29873eea3e5f54b56f0a1b2630a30646caee9b5954f2b3d00612103bef793'],
  'sk-s30': ['asl-sk3', '923b2d5b5b27b0428d6ce7c98810acca8086630a37c406fdd2ab08e125e60f84'],
  'sk-s31': ['asl-sk2', '7c3bf1e727c67e5ccf7630ee60cb695a56edef18b9a0dccea650366402425673'],
  'sk-s32': ['asl-sk2', '6ac29873eea3e5f54b56f0a1b2630a30646caee9b5954f2b3d00612103bef793'],
  'sk-s33': ['asl-sk3', 'bcf420bbe19126d4449bb56353c4cd708c869f6abbc772d5c33de0ebd5d727e6'],
  'sk-s34': ['asl-sk3', 'fa129f5dd75058677e510bb58b4254a516a3f31f4baf60183a60fea8c3ee023b'],
  'sk-s35': ['asl-sk3', '719b08d32d9f5a1c2ed4d717a3ead4121c17da41bca5f8d831208e0b00e327f2'],
  'sk-s36': ['asl-sk3', '22d1a975cf322566bf50c47720c5ccb488fc360fc8b689a77ce48d2537bb597a'],
  'lma-10': ['asl-sk3', 'fcfd1c788739874f932307ab20e36451631fd2758ec6165338d0c3ea102c429c'],
  'lma-8': ['asl-sk3', 'c06a1157d5150c5f1ad62004e9af640957f4f7c2eb8920eb2bdc19e727256e7d'],
  'lma-6': ['asl-sk2', '0bc0ef15b8910a33817bd1cf5d3ac25121a0cd196689ea1f580fe4367c004358'],
  'lma-2': ['asl-sk2', 'cdc52a4645759c3263744844212e0a16986041ad75383c43d6a126d9e1ab4831'],
  'lma-9': ['asl-sk2', 'b71c67e49c434133fd1ddcc91f1fb1dc98a4a60b7871bcfab4ab66520cbf1f4a'],
  'lma-7': ['asl-sk2', '7637c41d4322860d407ffcc2a5d2622d88afb050b009330cecbba4bb8718026f'],
  'lma-4': ['asl-sk3', '6e2a8513d4d53ce59b12d5b087717818ab8f1fd5226613686dc77a9bb310aa64'],
  'demo-crossroads': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'demo-gun-line': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'demo-armor': ['asl-sk3', '58383cd5fcc360f8dae876f8ea365aa71bb269afef3d3a914354fcd092b864b1'],
  'demo-pacific': ['asl-sk4', 'e7d9b9bf4a8985c85dd0e01fd12f9950dd63361a0f00af303436daff8cbcb8b7'],
  'demo-jungle': ['asl-sk4', 'e7d9b9bf4a8985c85dd0e01fd12f9950dd63361a0f00af303436daff8cbcb8b7'],
  'lma-5': ['asl-sk3', 'b6a173718edaa1793164209e575a9a732539a32ca266ed8640129f462a045f3b'],
  'jay-example-1': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-2': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-3': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-4': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-5': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-6': ['asl-sk1', 'af7a1c416c2b4230f894542767c32bac022cd6408676e917241e25572662d181'],
  'jay-example-7': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-8': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-9': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-10': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-11': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-12': ['asl-sk2', 'cc125c396df1cbf891300997019e7788227129ba17d78d6c9954f285380397a9'],
  'jay-example-13': ['asl-sk2', '88e728d93a4650f91bfb4085a727a1604c0ec27e57de4d0af63c1e08c260fed7'],
  'jay-example-14': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-15': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-16': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-17': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-18': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-19': ['asl-sk3', '58383cd5fcc360f8dae876f8ea365aa71bb269afef3d3a914354fcd092b864b1'],
  'jay-example-20': ['asl-sk3', 'b208bdfc38dc01522ce5cc8d95141987ccda5e54a4ac6da5c1884190147c5692'],
  'jay-example-21': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-22': ['asl-sk3', 'b03661640672e8c977968dca28fa155d314fe3282d7265b1fcbce453ea79c670'],
  'jay-example-23': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-24': ['asl-sk3', '5f9c7c6bcf242483d0e05fe60b38a674d64e8b0fcc974b9fbccb8fbad7ecf9a1'],
  'jay-example-25': ['asl-sk3', '58383cd5fcc360f8dae876f8ea365aa71bb269afef3d3a914354fcd092b864b1'],
};

describe('rulesets', () => {
  it('keeps every Starter Kit scenario on its ruleset id and version hash', () => {
    const commercial = new Set(COMMERCIAL_SCENARIOS.map((s) => s.id));
    const sk = ALL_SCENARIOS.filter((s) => isPlayable(s) && scenarioRuleset(s) === 'starter-kit' && !commercial.has(s.id));
    expect(sk.map((s) => s.id).sort()).toEqual(Object.keys(SK_RULESETS).sort());
    for (const s of sk) {
      const r = rulesetFor(s);
      expect([r.id, r.versionHash], s.id).toEqual(SK_RULESETS[s.id]);
    }
  });

  it('builds the Full ASL ruleset from every SK module plus the ASL modules', () => {
    const r = rulesetFor(ASL_TESTBED_SCENARIO);
    expect(r.id).toBe('asl-full');
    // Every SK module comes along, in order, then the ASL modules, which only add to or override them, then the
    // test bed's special rules (fortified Locations, a hidden squad).
    const ids = [...[piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules].map((m) => m.id), 'ssr.fortified-buildings', 'ssr.hidden-units', 'ssr.fortifications'];
    expect(r.modules.map((m) => m.id)).toEqual(ids);
    expect(Object.values(SK_RULESETS).map(([, h]) => h)).not.toContain(r.versionHash);
  });

  it('lists the test beds only under the Full ASL ruleset', () => {
    expect(scenariosOfRuleset('full-asl').map((s) => s.id)).toEqual(['asl-testbed', 'asl-testbed-fire', 'asl-testbed-mines', 'asl-testbed-pillbox', 'asl-testbed-vehicles', 'asl-testbed-deploy', 'asl-testbed-movement', 'asl-testbed-stacking', 'asl-testbed-british', 'asl-testbed-morale', 'asl-testbed-cc', 'asl-testbed-prisoners', 'asl-testbed-hob', 'asl-testbed-integrity', 'asl-testbed-concealment', 'asl-testbed-search', 'asl-testbed-concealment-vehicles', 'asl-testbed-flame', 'asl-testbed-demolition', 'asl-testbed-smoke', 'asl-testbed-russians', 'asl-testbed-commonwealth', 'asl-testbed-late-war', 'asl-testbed-victory']);
    expect(scenariosOfRuleset('starter-kit').map((s) => s.id)).not.toContain('asl-testbed');
    // It has the full counter set, like an SK3 game.
    expect(staticsFor(ASL_TESTBED_SCENARIO).counters['ru.447']).toBeDefined();
  });
});
