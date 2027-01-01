import type { TranslationOf } from '..';
import type { game as english } from '../en/game';

/** The Japanese text of src/game: ASL's terms of art and abbreviations stay in English. */
export const game = {
  'game.appear.appearsOn': '{hexes}に登場',
  'game.routWait.stillRoutingIn': '{hex}の{who}はまだ敗走中: 他のユニットが敗走する前に、{where}',
  'game.routWait.stillRouting': '{who}はまだ敗走中: 他のユニットが敗走する前に、{where}',
  'game.routWait.goOnInto': '{hexes}へ進み続けなければならない (敗走終了)',
  'game.routWait.endFirst': 'まずその敗走を終えなければならない',
  'game.routWait.goOnAway': '敵から離れ続けなければならない',
  'game.setupReserve.noCarrier':
    '各支援火器を配置するか、それを運べるユニットを予備に残してください。',
  'game.fieldOfFireDialog.title': '射界の選択',
  'game.fieldOfFireDialog.kicker': 'ロールの前に · A9.21',
  'game.fieldOfFireDialog.intro':
    '目標は複数の射界にまたがっています。このフェイズの以降の射撃のために、各兵器が保持する射界を選んでください。',
  'game.fieldOfFireDialog.weaponIn': '{hex}の{weapon}',
  'game.fieldOfFireDialog.arc': '{hexes}を通る射界 (境界のヘクス列を両方含む)',
  'game.fieldOfFireDialog.fire': '射撃',
  'game.fieldOfFireDialog.cancel': '射撃をキャンセル',
  'game.gameOver.concede': '{side}が投了',
  'game.gameOver.noUnitsLeft': '{side}のユニットが残っていない',
  'game.gameOver.nothingLeft': 'マップ上に結果を変えうるものが残っていない',
  'game.gameOver.endedAfterTurn': 'ターン{turn}の後にゲーム終了',
  'game.gameOver.suddenDeath': 'ターン{turn}の{phase}に即時勝利',
  'game.hipEntries.comeOut': '「?」の下に出る',
  'game.hipEntries.comeOutGround': '「?」の下に出る (地上)',
  'game.hipEntries.comeOutLevel': '「?」の下に出る ({level})',
  'game.hipEntries.hint':
    '無料で、行動扱いになりません: ここにいる隠匿ユニットは「?」の下に置かれ、それ以上は何も明かしません。「?」はConcealment Tableの原因で失うまで残ります (ASLRB A12.31、A12.14)',
  'game.hipEntries.windowFirst':
    'まず開いている「?」ウィンドウに答えてください: その選択で該当する隠匿ユニットが現れます (ASLRB A12.32)',
  'game.targetDrm.ownDrm': '{unit}: {modifiers} (これに対してDRM {drm})',
  'game.targetDrm.range': '{lo}〜{hi}',
  'game.smoke.driftingWp': '漂流WP (+1)',
  'game.smoke.dispersedWp': '拡散WP (+1)',
  'game.smoke.wp': 'WP (+2)',
  'game.smoke.driftingFromCounter': 'SMOKE駒からの漂流Smoke (+2)',
  'game.smoke.driftingFromBlaze': '大火からの漂流Smoke (+2)',
  'game.smoke.dispersedSmoke': '拡散Smoke (+2)',
  'game.smoke.smoke': 'Smoke (+3)',
  'game.smoke.smokeGrenade': 'Smoke手榴弾 (+2)',
  'game.smoke.smokeGrenadeOnLevel': 'レベル{level}のSmoke手榴弾 (+2)',
  'game.smoke.wpGrenade': 'WP手榴弾 (+1、4レベル)',
  'game.smoke.wpGrenadeOnLevel': 'レベル{level}のWP手榴弾 (+1、4レベル)',
  'game.vehicleEntries.withoutFiring': '射撃せずに{what} (射撃終了)…',
  'game.vehicleEntries.endsItsFire': '{what} (射撃終了)…',
  'game.vehicleEntries.smokeDispenserMphOnly':
    'Movement Phaseのみ ({rule}): 自分のMPhではAFVの移動中に (1 MP)、敵のMPhではLOS内での移動の後にDefensive First Fireとして。そのプレイヤーターンにAFVが射撃した後は不可',
  'game.vehicleEntries.turnHint': '射撃の代わりに、フェイズ終了時にMPなしで旋回 ({rule})。{after}',
  'game.vehicleEntries.turnAndFire':
    '旋回して射撃するには「{entry}」を選び、射界外の目標をクリックしてください: 射撃の前に旋回します (変更分のTo Hit DRMあり、SK4 3.2.4)。',
  'game.vehicleEntries.turnAndFireFull':
    '旋回して射撃するには「{entry}」を選び、射界外の目標をクリックしてください: 射撃の前に旋回します (変更分にCase AのTo Hit DRM、ASLRB C5.1)。',
  'game.pillboxRout.chipEnd': '敗走終了 +{mf} MF',
  'game.pillboxRout.chipMf': '+{mf} MF',
  'game.pillboxRout.chipBarred': '敗走不可',
  'game.pillboxRout.farEnd': 'トーチカ: 敗走終了地点、入るのに+{mf} MF (ASLRB B30.5、B30.41)',
  'game.pillboxRout.barred': 'トーチカ進入不可: {why}',
  'game.pillboxRout.nearEnd': 'トーチカ: 敗走終了地点: +{mf} MF (ASLRB B30.5、B30.41)',
  'game.pillboxRout.nearEndOneExpenditure':
    'トーチカ: 敗走終了地点: +{mf} MF、ヘクスへの進入と一度の消費で入る: ここではInterdictionなし (ASLRB B30.5、B30.41)',
  'game.pillboxRout.near': 'トーチカ: +{mf} MF (ASLRB B30.5、B30.41)',
  'game.pillboxRout.nearOneExpenditure':
    'トーチカ: +{mf} MF、ヘクスへの進入と一度の消費で入る: ここではInterdictionなし (ASLRB B30.5、B30.41)',
  'game.sprayingFire.label': '{target}と{spray}をSpraying Fire',
  'game.sprayingFire.labelWho': '{target}と{spray}をSpraying Fire: {who}',
  'game.sprayingFire.hint':
    '1回のオリジナルDRで両Locationを攻撃: それぞれ半分のFP (常にArea Fire)、射程・TEM・Hindranceは個別。故障、ROF、射撃マーカーは1回分 (ASLRB A9.5、A7.34)',
  'game.sprayingFire.none':
    '目標に隣接するLocationで、この兵器でSpraying Fireできるものはない (ASLRB A9.5)',
  'game.sprayingFire.log': '({first}と{second}へのSpraying Fire)',
  'game.dmChoice.keep': 'DMを維持',
  'game.dmChoice.keepOverstacked': 'DMを維持 (スタック超過、A10.62)',
  'game.dmChoice.keepHint':
    'DMはRally Phase終了時に除去されます。維持すると、このターンのRout Phaseにまだ敗走できます (次の回復は+4になります)',
  'game.dmChoice.remove': 'DMを除去',
  'game.dmChoice.removeOverstacked': 'DMを除去 (スタック超過: 維持も可、A10.62)',
  'game.dmChoice.removeOverstackedHint':
    '森林または建物でスタック超過している場合、そこでDMを維持できます (ASLRB A10.62): 除去しない限り維持されます。DMがあればこのターンのRout Phaseに敗走できますが、次の回復の試みは+4です。除去すればRally Phase終了時に外れます',
  'game.dmChoice.removeHint':
    '除去しない限りDMは維持されます ({rule}): DMがあればこのターンのRout Phaseに敗走できますが、次の回復の試みは+4です。除去すればRally Phase終了時に外れます',
  'game.logText.coloredDie': '色付きダイス: {value}',
  'game.logText.coloredDieKeepsRof': '色付きダイス: {value}: ROF維持',
  'game.logText.whiteDie': '白ダイス: {value}',
  'game.logText.whiteDieKeepsRof': '白ダイス: {value}: ROF維持',
  'game.logText.keepsRof': 'ROF維持',
  'game.logText.wordsColoredDr': '色付きdr',
  'game.logText.wordsDr': '白dr|dr|3個目のダイス',
  'game.logText.wordsColored': '色付きダイス',
  'game.logText.wordsWhite': '白ダイス',
  'game.logText.wordsKeepsRof': 'ROF維持 (',
  'game.cz58Move.movesAs': '移動の種類…',
  'game.cz58Move.noType': '真似る車両の種類がない',
  'game.cz58Move.movesAsType': '{type}として移動 · {mp} MP',
  'game.cz58Move.movesAsHint':
    'ダミースタックは{type}として走行します: そのMP、地形コスト、射界。敵には消費したMPが見え、種類は見えません (ASLRB A12.11、A12.16)。続いて前方の緑のヘクスをクリックするか、先に旋回してください',
  'game.cz58Move.mpSpent': '消費MP {spent}',
  'game.cz58Move.mfSpent': '消費MF {spent}',
  'game.cz58Move.mpLeft': 'MP {left}/{allowance}',
  'game.cz58Move.mfLeft': 'MF {left}/{allowance}',
  'game.cz58Move.mfEach': 'MF {left}',
  'game.gurkha.hth': '格闘戦 (グルカ)',
  'game.gurkha.hthHint':
    '乱戦が続く間、この白兵戦を格闘戦にします: 両陣営とも赤のキル値、武装しPINしていないグルカの歩兵への攻撃に-1。車両やトーチカ内のユニットによる、またはそれらへの攻撃には適用されません (ASLRB A25.43、J2.31)',
  'game.gurkha.card':
    'グルカ: Commando (ELR 5)、油断状態でなければ隠密。任意で格闘戦CC。統制喪失も、RtPhでの降伏もない (ASLRB A25.43)',
  'game.gurkha.cardGreen':
    'グルカ: 油断状態でなければ隠密。任意で格闘戦CC。統制喪失も、RtPhでの降伏もない (ASLRB A25.43)',
  'game.gurkha.anzacGreen': 'ANZAC: Greenのため隠密ではない (ASLRB A25.44)',
  'game.gurkha.anzac': 'ANZAC: Good Orderの間は隠密 (ASLRB A25.44)',
  'game.gurkha.italian':
    'エリートでないイタリア軍: 常に油断状態。捕獲に+1はなく、捕虜になっても脱走しない (ASLRB A25.63、A25.64)',
  'game.gurkha.vsItalians': '全員イタリア軍のOBと対戦: 混乱時の士気値+1 (ASLRB A25.9)',
  'game.gurkha.vsItaliansMorale':
    '全員イタリア軍のOBと対戦: 混乱時の士気値{morale}、記載の{printed}より1高い (ASLRB A25.9)',
  'game.nationality.ewdInOthers':
    '初期戦ドクトリン: 歩兵が移動すると、{hex}の{afv}と他{others}両のAFVはこのMPhに移動できない。先にAFVを移動すること (ASLRB A25.212)',
  'game.nationality.ewdIn':
    '初期戦ドクトリン: 歩兵が移動すると、{hex}の{afv}はこのMPhに移動できない。先にAFVを移動すること (ASLRB A25.212)',
  'game.nationality.ewdOthers':
    '初期戦ドクトリン: 歩兵が移動すると、{afv}と他{others}両のAFVはこのMPhに移動できない。先にAFVを移動すること (ASLRB A25.212)',
  'game.nationality.ewd':
    '初期戦ドクトリン: 歩兵が移動すると、{afv}はこのMPhに移動できない。先にAFVを移動すること (ASLRB A25.212)',
  'game.nationality.ssVsRussians':
    'ソ連軍と対戦するSS: 混乱のみで統制喪失はなし。降伏しない (ASLRB A25.11)',
  'game.nationality.ssAssaultFire': 'Assault Fire: 1944〜45年のSS (ASLRB A25.11)',
  'game.nationality.lateWarSs': '大戦末期のSS: 下線なし、ELR失敗で置き換え (ASLRB A25.111)',
  'game.nationality.assaultEngineer':
    '突撃工兵: エリート。Smoke Exponentは増やせない (ASLRB A25.01)',
  'game.nationality.volksgrenadier': '国民擲弾兵: Battle HardeningでFanaticになる (ASLRB A25.13)',
  'game.nationality.formation': '{formation}: Depletion Number +1 (ASLRB A25.11、A25.2)',
  'game.nationality.eliteFormation': 'エリート部隊: Depletion Number +1 (ASLRB A25.11、A25.2)',
  'game.victory.controlled': '支配: {side} (A26.1)',
  'game.victory.controlledApart': '支配: {side}。地上レベルは{ground} (A26.11)',
  'game.victory.nobody': 'なし',
  'game.nationality.bySsr': 'SSRにより: {status}',
  'game.nationality.ssrElrUnderscored':
    '下線付きだが、ELRはSSRによる: HS 2個ではなく通常どおり置き換え (ASLRB A19.132)',
  'game.nationality.elrOwn': '固有のELR {own}: 陣営のELRは{side}',
  'game.nationality.elrOwnRefs': '固有のELR {own}: 陣営のELRは{side} (ASLRB {refs})',
  'game.opportunityFire.unit': '機会射撃 (A7.25): {unit}',
  'game.opportunityFire.unitNth': '機会射撃 (A7.25): {unit} ({count}個中{nth}個目)',
  'game.opportunityFire.all': '機会射撃 (A7.25): ここの可能なユニットすべて',
  'game.opportunityFire.group': '機会射撃…',
  'game.opportunityFire.groupHint':
    'PFPhに機会射撃を行うユニットを指定: 今はPrep Fireも移動もせず、AFPhに完全なFPで射撃 (ASLRB A7.25)',
  'game.opportunityFire.subUnitNth': '{unit} ({count}個中{nth}個目)',
  'game.opportunityFire.subAll': 'ここの可能なユニットすべて',
  'game.opportunityFire.hint':
    '兵器とともにBounding Fireマーカーの下に置きます: 今はPrep Fireも移動もしません。AFPhには完全なFPで射撃し、Multiple ROFを保ち、Intensive Fireも使えます (ASLRB A7.25)',
  'game.opportunityFire.hintWeapons':
    '兵器とともにBounding Fireマーカーの下に置きます: 今はPrep Fireも移動もしません。AFPhには完全なFPで射撃し、Multiple ROFを保ち、Intensive Fireも使えます (ASLRB A7.25)。同行する兵器: {weapons}',
  'game.opportunityFire.designated':
    '{units}を機会射撃に指定: Prep Fireも移動もなし、AFPhに完全なFP (ASLRB A7.25)',
  'game.integrity.tipTally': {
    other:
      '{side}のBattlefield Integrity (ASLRB A16): 損害集計 {tally} BPV / Integrity Base {base}。過去のIntegrity Base Loss {count}回。',
  },
  'game.integrity.tipCheck':
    '集計がベースに達すると{side}側はただちにチェックを行い、最終DR ≥ 12でELRが1下がる (A16.2、A16.21)。',
  'game.integrity.tipNext': '次のチェック: {cases} (合計 {net})。',
  'game.integrity.tipLost':
    'Integrityチェックで失ったELR: {groups}。回復の最終DR ≤ 2で1段階戻る (A16.3)。',
  'game.integrity.lostGroup': '{group} {lost} (現在{elr})',
  'game.integrity.lostUnderlined': '下線付き士気値 {lost} (現在{elr})',
  'game.integrity.cellLosses': { other: '{tally}/{base} · 喪失{count}回' },
  'game.integrity.reinforcements':
    '増援が到着しました: このプレイヤーターンに1回、ELRの回復を試みられます (A16.3)。',
  'game.integrity.reinforcementsRaise':
    '増援が到着し、Integrity Baseが{added}上がって{base}になりました (A16.12): このプレイヤーターンに1回、ELRの回復を試みられます (A16.3)。',
  'game.integrity.hardened':
    'あなたのleaderがBattle Hardeningしました: ただちにELRの回復を試みられます (A16.3)。',
  'game.integrity.success':
    '最終DR ≤ 2 (DR {dr}以下) で1段階回復し、ELR {elr} → {next}、Integrity Base LossのDRM +{losses}も消えます。',
  'game.integrity.successNoLoss':
    '失ったELRはありません: 成功 (最終DR ≤ 2、DR {dr}以下) してもIntegrity Base LossのDRM +{losses}が消えるだけです (A16.3)。',
  'game.integrity.regainTitle': 'ELRの回復を試みますか?',
  'game.integrity.drm': 'DRM (負のものだけが適用): {cases}。',
  'game.integrity.drmNone': 'DRM: なし (負のDRMだけが適用)。',
  'game.integrity.once': 'この機会は後に取っておけない (A16.3)。',
  'game.routDesignation.groundMf': '{mf} MF',
  'game.routDesignation.levelMf': 'レベル{level} · {mf} MF',
  'game.routDesignation.badge': '敗走終了 · {parts}',
  'game.routDesignation.toward': '{to}へ敗走 · {mf} MF (A10.51)',
  'game.routDesignation.towardHint':
    '{to}を目的地に指定: このRout Phaseにそこへの到達を試みなければなりません (ASLRB A10.51)',
  'game.routDesignation.towardRefused': '{to}へ敗走 (A10.51)',
  'game.routDesignation.previewVia':
    '{to}へ敗走: {via}経由で{mf} MF。途中にInterdictionなし。クリックで指定 (ASLRB A10.51)。',
  'game.routDesignation.previewViaInterdiction':
    '{to}へ敗走: {via}経由で{mf} MF。{hexes}でInterdictionの可能性あり。クリックで指定 (ASLRB A10.51)。',
  'game.routDesignation.previewInterdiction':
    '{to}へ敗走: {mf} MF。{hexes}でInterdictionの可能性あり。クリックで指定 (ASLRB A10.51)。',
  'game.routDesignation.preview':
    '{to}へ敗走: {mf} MF。途中にInterdictionなし。クリックで指定 (ASLRB A10.51)。',
  'game.deployEntries.deploy': '{squad}を分割',
  'game.deployEntries.deployInto': '{squad}を{hs} 2個に分割',
  'game.deployEntries.deployBy': '{squad}を分割 ({director})',
  'game.deployEntries.deployIntoBy': '{squad}を{hs} 2個に分割 ({director})',
  'game.deployEntries.director': '{leader} ({drm}): NTC ≤ {ntc}',
  'game.deployEntries.directorKeepFirst':
    '{leader} ({drm}): NTC ≤ {ntc} · この駒が設置DCの起爆能力を保持',
  'game.deployEntries.directorKeepSecond':
    '{leader} ({drm}): NTC ≤ {ntc} · 新しいHSが設置DCの起爆能力を保持',
  'game.deployEntries.directedBy': '{director}の指揮',
  'game.deployEntries.hint':
    'NTC: DR {drm} ≤ 士気値 {morale}。成否にかかわらず、Squadと{leader}はこのRPhに他の行動はできません (ASLRB A1.31)',
  'game.deployEntries.hintKeepFirst':
    'NTC: DR {drm} ≤ 士気値 {morale}。成否にかかわらず、Squadと{leader}はこのRPhに他の行動はできません (ASLRB A1.31)。このSquadは設置DCを起爆でき、その能力はこの駒のHSが保持し、もう一方は持ちません (ASLRB A23.7のQ&A)',
  'game.deployEntries.hintKeepSecond':
    'NTC: DR {drm} ≤ 士気値 {morale}。成否にかかわらず、Squadと{leader}はこのRPhに他の行動はできません (ASLRB A1.31)。このSquadは設置DCを起爆でき、その能力は新しいHSが保持し、もう一方は持ちません (ASLRB A23.7のQ&A)',
  'game.deployEntries.noLeader': 'leader不要 (非武装): NTC ≤ {ntc}',
  'game.deployEntries.spotterKeepSecond': '{option}、新しいHSがSpotter指定を保持',
  'game.deployEntries.noLeaderKeepFirst':
    'leader不要 (非武装): NTC ≤ {ntc} · この駒が設置DCの起爆能力を保持',
  'game.deployEntries.noLeaderKeepSecond':
    'leader不要 (非武装): NTC ≤ {ntc} · 新しいHSが設置DCの起爆能力を保持',
  'game.deployEntries.noLeaderHint':
    'NTC: DR ≤ 士気値 {morale}、修正するleaderなし。成否にかかわらず、SquadはこのRPhに他の行動はできません (ASLRB A1.31 EXC、A20.5)',
  'game.deployEntries.noLeaderHintKeepFirst':
    'NTC: DR ≤ 士気値 {morale}、修正するleaderなし。成否にかかわらず、SquadはこのRPhに他の行動はできません (ASLRB A1.31 EXC、A20.5)。このSquadは設置DCを起爆でき、その能力はこの駒のHSが保持し、もう一方は持ちません (ASLRB A23.7のQ&A)',
  'game.deployEntries.noLeaderHintKeepSecond':
    'NTC: DR ≤ 士気値 {morale}、修正するleaderなし。成否にかかわらず、SquadはこのRPhに他の行動はできません (ASLRB A1.31 EXC、A20.5)。このSquadは設置DCを起爆でき、その能力は新しいHSが保持し、もう一方は持ちません (ASLRB A23.7のQ&A)',
  'game.deployEntries.guard': '監視役: 自動、leaderもNTCも不要',
  'game.deployEntries.guardHint':
    '混乱していない監視役のSquadは、いつでもleaderもNTCもなしにHSへ分割できます。捕虜は余裕がある限り最初のHSの上に残ります (ASLRB A20.5、A1.31 EXC)',
  'game.deployEntries.unarmedSquad': '非武装Squad',
  'game.deployEntries.unarmedHs': '非武装HS',
  'game.deployEntries.pickLeader':
    'NTCを指揮するleaderを選ぶか、不要な場合はなしを選んでください (ASLRB A1.31)',
  'game.deployEntries.notNow': '今はしない',
  'game.deployEntries.recombine': '{a} + {b}を再結合',
  'game.deployEntries.recombineInto': '{a} + {b}を{squad}に再結合',
  'game.deployEntries.recombinePermits': '{a} + {b}を再結合 ({leader}が許可)',
  'game.deployEntries.recombineIntoPermits': '{a} + {b}を{squad}に再結合 ({leader}が許可)',
  'game.deployEntries.permits': '{leader}が許可',
  'game.deployEntries.recombineNoLeader': '{a} + {b}を再結合 (leader不要)',
  'game.deployEntries.recombineIntoNoLeader': '{a} + {b}を{squad}に再結合 (leader不要)',
  'game.deployEntries.noLeaderNeeded': 'leader不要',
  'game.deployEntries.recombineNoLeaderHint':
    'このRPhの唯一の行動。非武装のHalf-Squad2個、または監視役2個ならleaderは不要です (ASLRB A1.32 EXC)。損害なし。',
  'game.deployEntries.recombineHint':
    'このRPhの唯一の行動。{leader}はこのRPhに、ここでの他の再結合の許可以外何もできません (ASLRB A1.32)。損害なし。',
  'game.ftTarget.concealed': '5/8"の「?」へ火炎放射器 (AFVがいればそれに)',
  'game.ftTarget.concealedHint':
    '下にいるかもしれない隠蔽AFVを事前指定: Case K +2でTo Kill DR。車両がいれば「?」を失って攻撃を受け、ダミースタックなら除去、それ以外は無傷でFTは消費されます (A22.34のQ&A、ASLRB C7.344)',
  'game.ftTarget.hidden': '隠匿車両へ火炎放射器 (いれば)',
  'game.ftTarget.hiddenHint':
    'FTを使用します。そこに隠匿車両がいなければ攻撃は無駄になります。いずれにせよCase K +2でTo Kill DRを行い、隠匿車両は影響を受けた場合のみ露見します (A22.34のQ&A、ASLRB C7.344)',
  'game.ftTarget.longRange': '長射程で½',
  'game.ftTarget.ce': '+1 CE',
  'game.ftTarget.openTopped': '+2 オープントップ',
  'game.ftTarget.ownHexRear': '同じヘクスからは後部への命中、ASLRB D3.2',
  'game.ftTarget.afvHint':
    'AFVを事前指定: TK {tk}。HEおよび炎の表でTo Kill DR、装甲は無視。DRM: 隠蔽+2、Hindranceごと、移動中+2 (ASLRB C7.344、C.8)。最終TK#以下で撃破 (C7.5)、それ以外はCEのcrewが付随攻撃を受ける (A22.34)',
  'game.ftTarget.afvHintFinal':
    'AFVを事前指定: {final} (TK {tk}、後部には+1。ASLRB C7.344、C7.21)。HEおよび炎の表でTo Kill DR、装甲は無視。DRM: 隠蔽+2、Hindranceごと、移動中+2 (ASLRB C7.344、C.8)。最終TK#以下で撃破 (C7.5)、それ以外はCEのcrewが付随攻撃を受ける (A22.34)',
  'game.ftTarget.afvHintFinalMods':
    'AFVを事前指定: {final} (TK {tk}、{mods}、後部には+1。ASLRB C7.344、C7.21)。HEおよび炎の表でTo Kill DR、装甲は無視。DRM: 隠蔽+2、Hindranceごと、移動中+2 (ASLRB C7.344、C.8)。最終TK#以下で撃破 (C7.5)、それ以外はCEのcrewが付随攻撃を受ける (A22.34)',
  'game.overstacking.hexLevel': '{hex} レベル{level}',
  'game.overstacking.badge': 'スタック超過 +{n}',
  'game.overstacking.badgeLevel': 'スタック超過 +{n} レベル{level}',
  'game.overstacking.squadEquivalents': { other: 'Squad換算{count}個' },
  'game.overstacking.vehicles': { other: '車両{count}両' },
  'game.overstacking.hintPersonnel':
    '{where}は{personnel}のスタック超過: そこからの攻撃すべてに+{n} (A5.12)、そのPersonnelへの攻撃に-{drm} (A5.131。MPhでは移動中のユニットのみ、A5.13)',
  'game.overstacking.hintVehicles':
    '{where}は{vehicles}のスタック超過: そこからの攻撃すべてに+{n} (A5.12)。僅差で外れたVehicle Target Typeの射撃は、そこの別の車両に命中することがある (A5.132)',
  'game.overstacking.hintBoth':
    '{where}は{personnel}と{vehicles}のスタック超過: そこからの攻撃すべてに+{n} (A5.12)、そのPersonnelへの攻撃に-{drm} (A5.131。MPhでは移動中のユニットのみ、A5.13)。僅差で外れたVehicle Target Typeの射撃は、そこの別の車両に命中することがある (A5.132)',
  'game.overstacking.stepMp': '{cost} MP (スタック超過で+{mf}、A5.11)',
  'game.overstacking.stepMf': '{cost} MF (スタック超過で+{mf}、A5.11)',
  'game.overstacking.overstacks':
    '{hex}が{n}だけスタック超過: その攻撃に+{n}、それへの攻撃に-{n} (A5.12、A5.131)',
  'game.overstacking.enterMp': '{hex}はPersonnelでスタック超過: 進入に+{mf} MP (A5.11)',
  'game.overstacking.enterMf': '{hex}はPersonnelでスタック超過: 進入に+{mf} MF (A5.11)',
  'game.overstacking.advance': '{cost} MF (スタック超過で+{extra}、A5.11)',
  'game.overstacking.advanceCx': { other: '{cost} MF: {who}はCXになる (A4.72)' },
  'game.overstacking.advanceCxExtra': {
    other: '{cost} MF (スタック超過で+{extra}、A5.11): {who}はCXになる (A4.72)',
  },
  'game.overstacking.strayHit':
    '{target}に{by}差で外れた (ヘクス内の車両{vehicles}両未満): スタック超過dr {dr} < {vehicles}で{hit}に命中 (A5.132)',
  'game.overstacking.strayMiss':
    '{target}に{by}差で外れた (ヘクス内の車両{vehicles}両未満): スタック超過dr {dr}、他の車両に命中せず (A5.132)',
  'game.charge.target': '突撃目標',
  'game.charge.targetLevel': '突撃目標 · レベル{level}',
  'game.charge.hover':
    'この目標に突撃 (A15.43): {hex}。クリックで突撃。その目標へ向かう移動だけが明るく表示されます。',
  'game.charge.hoverLevel':
    'この目標に突撃 (A15.43): {hex} レベル{level}。クリックで突撃。その目標へ向かう移動だけが明るく表示されます。',
  'game.charge.keep': '{kept}を保持',
  'game.charge.keepNone': 'SWを保持しない',
  'game.charge.keepHint':
    '{who}は{kept}を持って突撃: IPCを超える1 PPのSWは持てない (ASLRB A15.431)',
  'game.charge.keepHintAbandons':
    '{who}は{kept}を持って突撃し、{abandoned}をLocationに放棄: IPCを超える1 PPのSWは持てない (ASLRB A15.431)',
  'game.charge.keepNoneHint': '{who}はSWなしで突撃: IPCを超える1 PPのSWは持てない (ASLRB A15.431)',
  'game.charge.keepNoneHintAbandons':
    '{who}はSWなしで突撃し、{abandoned}をLocationに放棄: IPCを超える1 PPのSWは持てない (ASLRB A15.431)',
  'game.charge.keepMark': 'どのSWを保持する? · ホイール',
  'game.charge.harden': '突撃せずにBattle Hardening (A15.45、A15.44)',
  'game.charge.hardenHint': {
    other:
      'LOS内の既知の敵ユニットへの経路がない: {units}はBerserkが解け、代わりにBattle Hardeningする (ASLRB A15.45、A15.44)',
  },
  'game.counterNotes.elite': 'エリート',
  'game.counterNotes.firstLine': '第一線',
  'game.counterNotes.secondLine': '第二線',
  'game.counterNotes.green': '未熟',
  'game.counterNotes.conscript': '徴集兵',
  'game.counterNotes.ammoHe': '限定HE',
  'game.counterNotes.ammoAp': '限定AP',
  'game.counterNotes.ammoHeat': 'HEAT',
  'game.counterNotes.ammoApcr': 'APCR',
  'game.counterNotes.ammoApds': 'APDS',
  'game.counterNotes.ammoSmoke': 'Smoke',
  'game.counterNotes.ammoWp': 'WP',
  'game.counterNotes.jan': '1月',
  'game.counterNotes.feb': '2月',
  'game.counterNotes.mar': '3月',
  'game.counterNotes.apr': '4月',
  'game.counterNotes.may': '5月',
  'game.counterNotes.jun': '6月',
  'game.counterNotes.jul': '7月',
  'game.counterNotes.aug': '8月',
  'game.counterNotes.sep': '9月',
  'game.counterNotes.oct': '10月',
  'game.counterNotes.nov': '11月',
  'game.counterNotes.dec': '12月',
  'game.counterNotes.depletionFrom': '{year}年から{n}',
  'game.counterNotes.depletionFromMonth': '{year}年{month}から{n}',
  'game.counterNotes.specialAmmo': '{ammo}、Depletion {steps}',
  'game.counterNotes.specialAmmoPto': '{ammo}、Depletion {steps} (太平洋のみ)',
  'game.counterNotes.specialAmmoEto': '{ammo}、Depletion {steps} (欧州)',
  'game.counterNotes.latwToHit': '射程0〜{max}でTH {th}',
  'game.counterNotes.repairOne': 'dr 1で修理',
  'game.counterNotes.repair': 'dr ≤ {repair}で修理',
  'game.counterNotes.lightMortar': '{caliber}mm軽迫撃砲',
  'game.counterNotes.rclSw':
    '{caliber}mm無反動砲: To Hit表で射撃。SquadまたはHalf-Squadによる非適格使用、SMC単独では不可 (ASLRB C12.1、C12.2)',
  'game.counterNotes.rclBackblast':
    'Backblast: 建物、瓦礫、トーチカ、洞窟、車両からは射撃不可。塹壕からも不可 (アメリカ軍の57mmを除く)。同じLocationと後方ヘクスの味方ユニットはTIになる (ASLRB C12.23、C12.3)',
  'game.counterNotes.lightMortarBarrel': '{caliber}mm ({barrel}) 軽迫撃砲',
  'game.counterNotes.rangeSpan': '射程{min}〜{max}',
  'game.counterNotes.range': '射程{range}',
  'game.counterNotes.pp': '{pp} PP',
  'game.counterNotes.fp': '{fp} FP',
  'game.counterNotes.rof': 'ROF {rof}',
  'game.counterNotes.kneeMortarHe': '1〜2ヘクスでHE: ROF 1、Air Burstなし',
  'game.counterNotes.kneeMortarWp': '1〜5ヘクスでWPのみ: ROF 1、拡散、Air Burstなし',
  'game.counterNotes.kneeMortarSmoke': '3〜10ヘクスでSmokeのみ',
  'game.counterNotes.breakdown': '故障 B{b}',
  'game.counterNotes.breakdownLowAmmo': '故障 B{b} (丸囲み: 弾薬不足)',
  'game.counterNotes.removedOnRepair6': '修理drが6で除去',
  'game.counterNotes.latwTable': '{type} To Hit表 {table}',
  'game.counterNotes.latwInfantry': '建物内の歩兵への命中は{fp} FP列',
  'game.counterNotes.latwX': 'X{x}: オリジナルTH DR ≥ {x}で除去',
  'game.counterNotes.heatToKill': 'HEAT To Kill {tk}',
  'game.counterNotes.noBackblast': 'Backblastなし: 建物内からペナルティなしで射撃できる',
  'game.counterNotes.backblast': '建物内からのBackblast: To Hit +2、またはヘクスへの1 FP攻撃',
  'game.counterNotes.swX': 'X{x}: 故障すると除去',
  'game.counterNotes.gun': '{caliber}mm {type} Gun',
  'game.counterNotes.gunBarrel': '{caliber}mm ({barrel}) {type} Gun',
  'game.counterNotes.gunIfe': 'IFE {ife} FP (MGと同様にIFTで射撃)',
  'game.counterNotes.noHe': 'HEなし (APのみ)',
  'game.counterNotes.noAp': 'APなし',
  'game.counterNotes.noIntensive': 'Intensive Fire不可',
  'game.counterNotes.manhandling': 'Manhandling M{m}',
  'game.counterNotes.mount360': '360°砲架',
  'game.counterNotes.nonTurreted': '砲塔なし',
  'game.counterNotes.qsu': 'Quick Set Up',
  'game.counterNotes.limbered': '移動不可 (牽引状態)',
  'game.counterNotes.gunSmall': '小型目標',
  'game.counterNotes.gunLarge': '大型目標',
  'game.counterNotes.gunshield': '防盾',
  'game.counterNotes.unknown': '隠蔽状態の敵スタック: その駒は確認できない ({rule})',
  'game.counterNotes.morale': '士気値 {morale}',
  'game.counterNotes.leadership': '指揮DRM {drm}',
  'game.counterNotes.selfRallies': '自己回復可',
  'game.counterNotes.brokenMorale': '混乱時の士気値 {morale}',
  'game.counterNotes.elrReplacement': 'ELRによる置き換え先 {unit}',
  'game.counterNotes.moraleBroken': '士気値 {morale} (混乱時{broken})',
  'game.counterNotes.assaultFire': 'Assault Fire (FP下線付き)',
  'game.counterNotes.smokeExponent': 'Smoke Exponent {smoke}',
  'game.counterNotes.selfRalliesBoxed': '自己回復可 (士気値が四角囲み)',
  'game.counterNotes.elrExempt': 'ELRによる置き換えなし (士気値に下線)',
  'game.counterNotes.reducesTo': '戦力低下で{unit}',
  'game.counterNotes.turretFast': '高速砲塔',
  'game.counterNotes.turretSlow': '低速砲塔',
  'game.counterNotes.turretRestricted': '制限付き低速砲塔',
  'game.counterNotes.turretOneMan': '一人用砲塔',
  'game.counterNotes.turretNone': '砲塔なし (MAは車体搭載)',
  'game.counterNotes.sizeVeryLarge': '超大型目標 (To Hit -2)',
  'game.counterNotes.sizeLarge': '大型目標 (To Hit -1)',
  'game.counterNotes.sizeSmall': '小型目標 (To Hit +1)',
  'game.counterNotes.sizeVerySmall': '超小型目標 (To Hit +2)',
  'game.counterNotes.groundPressureLow': '低接地圧',
  'game.counterNotes.groundPressureHigh': '高接地圧',
  'game.counterNotes.tracked': '全装軌AFV',
  'game.counterNotes.armoredCar': '装甲車',
  'game.counterNotes.mp': '{mp} MP',
  'game.counterNotes.mpRed': '{mp} MP (赤: 発進ごとに機械的信頼性DR)',
  'game.counterNotes.mpRedStall': '{mp} MP (赤: 発進ごとに機械的信頼性DR、11でエンスト)',
  'game.counterNotes.armor': '装甲 正面{front} / 側面{side} / 後部{rear}',
  'game.counterNotes.armorTurret':
    '装甲 正面{front} / 側面{side} / 後部{rear} (砲塔 {turretFront} / {turretSide} / {turretRear})',
  'game.counterNotes.mainArmament': '主兵装 {gun}',
  'game.counterNotes.mainArmamentRof': '主兵装 {gun}、ROF {rof}',
  'game.counterNotes.ife': 'IFE {ife} FP',
  'game.counterNotes.bmg': 'BMG {fp}',
  'game.counterNotes.bmgFixed': 'BMG {fp} (固定式)',
  'game.counterNotes.cmg': 'CMG {fp}',
  'game.counterNotes.aamg': 'AAMG {fp}',
  'game.counterNotes.rmg': 'RMG {fp}',
  'game.counterNotes.rmgClock': 'RMG {fp} (MAから{clock}時方向)',
  'game.counterNotes.machineGuns': '機関銃 {mgs}',
  'game.counterNotes.smokeDispenser': '{dispenser}発煙装置',
  'game.counterNotes.openTopped': 'オープントップ',
  'game.counterNotes.crewMorale': 'crewの士気値 {morale}',
  'game.counterNotes.ce': 'CE +{drm} DRM',
  'game.ccWithdrawal.forced': '乱戦中に混乱: 離脱を試みなければならない (ASLRB A11.16)',
  'game.ccWithdrawal.keeps': '{sw}を保持',
  'game.ccWithdrawal.keepsNone': 'SWを保持しない',
  'game.ccWithdrawal.infiltration':
    'オリジナル{dr}: 浸透 (A11.22)。{side}は他の攻撃より先に、{units}をただちに離脱させられます: ユニットを離脱ゾーンにドラッグし、マップ上でそのLocationをクリックしてください。または留まってください。',
  'game.ccWithdrawal.endOfCc': '白兵戦の終了: {parts}。',
  'game.ccWithdrawal.must':
    '{units}は今すぐ離脱しなければならない (A11.2): 離脱ゾーンでユニットをクリックし、続いてマップ上のLocationをクリック',
  'game.ccWithdrawal.mustBroken':
    '{units}は今すぐ離脱しなければならない (A11.16): 離脱ゾーンでユニットをクリックし、続いてマップ上のLocationをクリック',
  'game.ccWithdrawal.ambusher': 'Ambushした側は乱戦前に離脱できる (A11.41): {units}',
  'game.ccWithdrawal.street': '市街戦のユニットは元いたLocationへ戻れる (A11.8): {units}',
  'game.ccWithdrawal.cx': 'CX',
  'game.ccWithdrawal.level': 'レベル{level}',
  'game.ccWithdrawal.levelCx': 'レベル{level} CX',
  'game.ccWithdrawal.markWithdraw': '離脱',
  'game.ccWithdrawal.markWithdrawParts': '離脱 · {parts}',
  'game.ccWithdrawal.markReturn': '帰還',
  'game.ccWithdrawal.markReturnParts': '帰還 · {parts}',
  'game.ccWithdrawal.hoverWithdraw': '{who}をここ、{to}へ離脱: {why}。クリックで離脱。',
  'game.ccWithdrawal.hoverWithdrawCx':
    '{who}をここ、{to}へ離脱 (CXになる、A4.72): {why}。クリックで離脱。',
  'game.ccWithdrawal.hoverReturn':
    '{who}をここ、{to}へ戻す: 元いたLocationへ (ASLRB A11.8)。クリックで帰還。',
  'game.ccWithdrawal.hoverReturnCx':
    '{who}をここ、{to}へ戻す (CXになる、A4.72): 元いたLocationへ (ASLRB A11.8)。クリックで帰還。',
  'game.ccWithdrawal.whyInfiltration': '浸透 (ASLRB A11.22)',
  'game.ccWithdrawal.whyAmbush': 'Ambush後の離脱 (ASLRB A11.41)',
  'game.ccWithdrawal.whyMelee': '乱戦からの離脱 (ASLRB A11.2、A11.21)',
  'game.twins.with': '{sw}を持つ{unit}',
  'game.twins.noSw': '{unit}、SWなし',
  'game.twins.withNth': '{sw}を持つ{unit} ({nth})',
  'game.twins.nthOnly': '{unit} ({nth})',
  'game.twins.first': '1番目',
  'game.twins.second': '2番目',
  'game.twins.third': '3番目',
  'game.twins.nth': '{n}番目',
  'game.commissar.makeAgain': '{was}に戻す',
  'game.commissar.makeAgainHint':
    'leader {was}のまま: {now} Commissarへの交換を取り消します (ASLRB A25.22)',
  'game.commissar.make': '{now} Commissarにする',
  'game.commissar.makeHint':
    '初期配置を確定すると{was}は{now} Commissarになります: 最初にチェックを受け、同行する歩兵の士気値+1、そこでは他のleaderのDRMなし、DMなしで回復させ、失敗すれば置き換え (ASLRB A25.22〜A25.222)',
  'game.commissar.selfRally': '{name}の自己回復 (必須)',
  'game.commissar.selfRallyHint':
    '混乱したCommissarは、他のleaderがいても常に自己回復を試みなければなりません: 行わなければRPh終了時にロールされます (ASLRB A25.221)。自身のロールにはDM無視も置き換えもありません',
  'game.commissar.rallyAll': '全員回復 (Commissar {name})',
  'game.commissar.rallyAllHint': {
    other:
      '必須: 行わなければRPh終了時にロールされます。ここに混乱ユニット{count}個、それぞれ個別のDR、DMなし。失敗したユニットは一段下のユニットに置き換え、それがなければ戦力低下か除去 (ASLRB A25.222)',
  },
  'game.commissar.dutySelfRally':
    '{name} (Commissar) は自己回復しなければならない: 行わなければRPh終了時にロール (ASLRB A25.221)',
  'game.commissar.dutyRallyAll': {
    other:
      '{name} (Commissar) は自分のLocationの混乱ユニット{count}個を回復させなければならない (「全員回復」): 行わなければRPh終了時にロール、DMなし (ASLRB A25.222)',
  },
  'game.commissar.card':
    'Commissar: 最初にチェック。本人はLeader Lossチェックを受けず、失われるとここの全員がチェック。同行する歩兵の士気値+1。ここでは他のleaderの士気DRMなし。彼らを回復させなければならない (ASLRB A25.221、A25.222)',
  'game.commissar.cardMorale': '士気値 {morale} (Commissarによる+1: このLocationに{name})',
  'game.grenades.smoke': 'Smoke…',
  'game.grenades.wp': 'WP…',
  'game.grenades.smokeBy': 'Smoke… · {unit} dr ≤ {need}',
  'game.grenades.wpBy': 'WP… · {unit} dr ≤ {need}',
  'game.grenades.allPlanned':
    '投擲できるユニットはすべて投擲を予定済み: マップ上の「投擲」でロールします',
  'game.grenades.triedEvery': 'このMPhには全ユニットがSmokeを試み済み',
  'game.grenades.triedThis': 'このMPhにはこのユニットがSmokeを試み済み',
  'game.grenades.adding': '予定済みの{count}回に投擲を追加: {hint}',
  'game.grenades.throwsSmoke': '{unit}が投擲 (Smoke Exponent {exponent})',
  'game.grenades.throwsWp': '{unit}が投擲 (WP Exponent {exponent})',
  'game.grenades.grenades': '手榴弾',
  'game.grenades.skHint':
    '{who}: このヘクスへは1 MF、隣接ヘクスへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。続いて琥珀色のヘクスをクリック',
  'game.grenades.skHintMore':
    '{who}: このヘクスへは1 MF、隣接ヘクスへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。続いて琥珀色のヘクスをクリック。他のユニットも同じMFで投擲できます (ASLRB A4.2)',
  'game.grenades.smokeHint':
    '{who}: スタック自身のLocationへは1 MF、このヘクスまたは隣接ヘクスの他のLocationへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。2レベルの高さの+2 SMOKE駒 (ASLRB A24.1、A24.4)。続いて琥珀色のヘクスをクリック',
  'game.grenades.smokeHintMore':
    '{who}: スタック自身のLocationへは1 MF、このヘクスまたは隣接ヘクスの他のLocationへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。2レベルの高さの+2 SMOKE駒 (ASLRB A24.1、A24.4)。続いて琥珀色のヘクスをクリック。他のユニットも同じMFで投擲できます (ASLRB A4.2)',
  'game.grenades.wpHint':
    '{who}: スタック自身のLocationへは1 MF、このヘクスまたは隣接ヘクスの他のLocationへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。4レベルの高さの+1 WP駒。そのLocationのユニットは敵味方を問わず、TEMを負のDRMとしてNMC (ASLRB A24.3、A24.31)。続いて琥珀色のヘクスをクリック',
  'game.grenades.wpHintMore':
    '{who}: スタック自身のLocationへは1 MF、このヘクスまたは隣接ヘクスの他のLocationへは2 MFを、移動中のスタック全体が消費し、その後射撃を受けることがあります。4レベルの高さの+1 WP駒。そのLocationのユニットは敵味方を問わず、TEMを負のDRMとしてNMC (ASLRB A24.3、A24.31)。続いて琥珀色のヘクスをクリック。他のユニットも同じMFで投擲できます (ASLRB A4.2)',
  'game.grenades.throwSmoke': '{unit} → {loc} Smoke dr ≤ {need}',
  'game.grenades.throwWp': '{unit} → {loc} WP dr ≤ {need}',
  'game.lastSeen.when': 'ターン{turn}、{side}の{phase}',
  'game.lastSeen.uninspected': 'あなたのGood Orderの地上ユニットのLOS外: 確認できない (A12.16)',
  'game.cz58Entries.stackHere':
    '⅝"ダミースタックのLocationには、他の「?」も下のユニットも置けない: このヘクスにはすでに「?」スタックがある (ASLRB A12.11)',
  'game.cz58Entries.notEnough':
    '「?」が足りない: OBの数は{total}で、ダミースタックには2個必要 (A12.1 脚注18)',
  'game.cz58Entries.addVehicle':
    '⅝"ダミースタック (「?」2個) を車両として追加 (「?」残り {left}/{total})',
  'game.cz58Entries.addGun':
    '⅝"ダミースタック (「?」2個) をEmplacementのGunとして追加 (「?」残り {left}/{total})',
  'game.cz58Entries.addVehicleHint':
    '下に何もない5/8"の「?」2個で、車両を装います: 敵からは隠蔽された車両と同じに見えます: 射界を持つ5/8"の「?」 (ASLRB A12.11、A12.2)。装った内容が公開されることはありません',
  'game.cz58Entries.addGunHint':
    '下に何もない5/8"の「?」2個で、EmplacementのGunを装います: 敵からはEmplacementのTEMのない隠蔽されたEmplacementのGunと同じに見えます: 射界を持つ5/8"の「?」 (ASLRB A12.11、A12.2)。装った内容が公開されることはありません',
  'game.cz58Entries.face': '⅝"ダミースタック: 向きを選ぶ…',
  'game.cz58Entries.faceHint':
    '射界: {arc} · マップ上でヘクススパインを選んでください (ASLRB A2.9、A12.3、C3.2のQ&A)',
  'game.cz58Entries.claimVehicle': '⅝"ダミースタック: 代わりに車両を装う',
  'game.cz58Entries.claimGun': '⅝"ダミースタック: 代わりにEmplacementのGunを装う',
  'game.cz58Entries.claimVehicleHint':
    '現在はEmplacementのGun(Emplaced Gun)を装っています。敵からは隠蔽された車両と同じく、射界付きの5/8"「?」に見えます (ASLRB A12.11, A12.2)。この偽装を知るのはあなただけです',
  'game.cz58Entries.claimGunHint':
    '現在は車両を装っています。敵からは隠蔽されたEmplacementのGunと同じく(Emplacement TEMなし)、射界付きの5/8"「?」に見えます (ASLRB A12.11, A12.2)。この偽装を知るのはあなただけです',
  'game.cz58Entries.more': 'ダミースタックに⅝"「?」を追加 (残り「?」{left}/{total})',
  'game.cz58Entries.noneLeft': '「?」が残っていません: OBの数は{total}です',
  'game.cz58Entries.moreHint':
    'スタックが高くなります: 敵に見えるのは高さだけで、中身は決して見えません (ASLRB A12.11)',
  'game.cz58Entries.less': '⅝"「?」を1つ戻す',
  'game.cz58Entries.lessBoth': '「?」は単独では置けません: 両方とも戻ります (A12.1 脚注18)',
  'game.cz58Entries.lessOne': '「?」を1つトレイに戻す',
  'game.cz58Entries.makeSmall': 'この「?」を½"にする',
  'game.cz58Entries.makeBig': 'この「?」を⅝"にする',
  'game.cz58Entries.bigByItself':
    'この「?」はそれ自体が⅝"です: スタックにはGunか車両がいて、その射界を示します (ASLRB A12.2)',
  'game.cz58Entries.backToSmall': '½"「?」に戻す',
  'game.cz58Entries.makeBigHint':
    'OBの「?」は代わりに⅝"の駒にできます (ASLRB A12.2): 敵からはGunや車両の上と同じく射界付きの⅝"「?」に見えます。マップ上で向きを決めてください',
  'game.cz58Entries.bigFace': '⅝"「?」: 向ける方向…',
  'game.cz58Entries.bigFaceHint':
    '射界: {arc} · マップ上でヘクススパインを選んでください。⅝"「?」は中身に関係なく射界を示します (ASLRB A12.2; Q&A A2.9, A12.3 & C3.2)',
  'game.cz58Entries.ne': '北東',
  'game.cz58Entries.e': '東',
  'game.cz58Entries.se': '南東',
  'game.cz58Entries.sw': '南西',
  'game.cz58Entries.w': '西',
  'game.cz58Entries.nw': '北西',
  'game.cz58Entries.bigArc': '⅝"、射界 {arc}',
  'game.cz58Entries.ownVehicle':
    '車両を装う⅝"ダミースタック、射界 {arc} (偽装を知るのはあなただけです)',
  'game.cz58Entries.ownGun':
    'EmplacementのGunを装う⅝"ダミースタック、射界 {arc} (偽装を知るのはあなただけです)',
  'game.cz58Entries.concealNone': '隠蔽 (残りなし)',
  'game.cz58Entries.conceal': '隠蔽 (残り「?」{left}/{total})',
  'game.cz58Entries.noneToPlace':
    '配置できる「?」はありません: この陣営のOBにはありません (ASLRB A12.12)',
  'game.cz58Entries.skNoneToPlace': '「?」駒はありません: この陣営のOBにはありません',
  'game.cz58Entries.noneLeftRule': '「?」が残っていません: OBの数は{total}です (ASLRB A12.12)',
  'game.cz58Entries.skNoneLeft': '「?」駒が残っていません: OBの数は{total}です',
  'game.cz58Entries.skNotTerrain':
    '隠蔽地形ではありません (SK4 8.3): OBの「?」駒はジャングル、ヤシ林、クナイ、竹林、小屋、建物にのみ配置できます',
  'game.cz58Entries.skCovers':
    '1つの隠蔽駒がこのスタック全体を覆います。どの敵からも見えないユニットは、両陣営の初期配置後にいずれにせよ隠蔽されます',
  'game.cz58Entries.notTerrain':
    '地形表で赤字の地形ではありません: OBの「?」は配置できません (ASLRB A12.12)。車両の場合は森林道路・果樹園道路ヘクスも該当します (A12.2)',
  'game.cz58Entries.coversVehicle':
    '1つのOBの「?」がこのスタック全体を覆います: 車両のVCAを示す⅝"「?」で、BU/CEの状態とTCAは秘密のままです (ASLRB A12.12, A12.2)',
  'game.cz58Entries.covers': '1つのOBの「?」がこのスタック全体を覆います (ASLRB A12.12)',
  'game.searchEntries.search': '捜索… · 1 MF',
  'game.searchEntries.searchHint':
    'drm {drm} ({parts})。Final drは、{n}個の到達可能ヘクスのうち捜索しないものとして選ぶ数です。{own}自体は常に捜索されます。移動はここで終わり、スタックはプレイヤーターン終了までTIになります (ASLRB A12.152)',
  'game.searchEntries.searchHintNoDrm':
    'drmなし。Final drは、{n}個の到達可能ヘクスのうち捜索しないものとして選ぶ数です。{own}自体は常に捜索されます。移動はここで終わり、スタックはプレイヤーターン終了までTIになります (ASLRB A12.152)',
  'game.searchEntries.confirm': { other: '✓ {count}ヘクスを捜索' },
  'game.searchEntries.leaveOutTitle':
    '捜索dr {dr} · 除外 {leaveOut} · 選択済み {chosen}/{leaveOut}',
  'game.searchEntries.mopUpHintOpen':
    '未支配: {ranges} (いずれも2ヘクス以内)。ユニットはTIになります(このプレイヤーターンは射撃・移動・前進不可)。建物内の隠匿ユニットは「?」の下に置かれ、ダミーは除去されます。「?」が残らなければ制圧: 全Locationを支配し、混乱ユニットは降伏します (ASLRB A12.153)',
  'game.searchEntries.mopUpHintControlled':
    '地上のLocationはすべて支配済みです。ユニットはTIになります(このプレイヤーターンは射撃・移動・前進不可)。建物内の隠匿ユニットは「?」の下に置かれ、ダミーは除去されます。「?」が残らなければ制圧: 全Locationを支配し、混乱ユニットは降伏します (ASLRB A12.153)',
  'game.searchEntries.mopUpWith': '掃討に加える…',
  'game.searchEntries.mopUpWithHint':
    '{why}。支配していない地上のLocationがすべていずれかのMMCから2ヘクス以内になるまで、マップ上で建物内の他のMMCを追加してください。{base}',
  'game.searchEntries.mopUp': '{building}を掃討 · TI',
  'game.searchEntries.noUnit': 'ユニット未選択',
  'game.searchEntries.guard':
    'このユニットを降伏した{unit}の監視役にする (ASLRB A12.153「その建物内の攻撃側が選んだユニット」, A20.5)',
  'game.searchEntries.guardFirst':
    '監視の余裕が最大です。このユニットを降伏した{unit}の監視役にする (ASLRB A12.153「その建物内の攻撃側が選んだユニット」, A20.5)',
  'game.searchEntries.guardUnknown':
    'このユニットを降伏したユニットの監視役にする (ASLRB A12.153「その建物内の攻撃側が選んだユニット」, A20.5)',
  'game.searchEntries.guardFirstUnknown':
    '監視の余裕が最大です。このユニットを降伏したユニットの監視役にする (ASLRB A12.153「その建物内の攻撃側が選んだユニット」, A20.5)',
  'game.searchEntries.nothingFound': '発見なし',
  'game.searchEntries.shown': '{units} 発見',
  'game.searchEntries.dummiesRemoved': 'ダミー除去',
  'game.searchEntries.minefield': '地雷原',
  'game.searchEntries.dummyMinefield': 'ダミー地雷原',
  'game.searchEntries.fortified': '要塞化',
  'game.searchEntries.secured': '制圧',
  'game.searchEntries.notSecured': '未制圧: 「?」が残っています',
  'game.searchEntries.hiddenPlaced': '隠匿ユニットを「?」の下に配置',
  'game.locationTasks.blaze': '大火は消火できません (ASLRB B25.7)',
  'game.locationTasks.flameBeforeMove':
    '炎への消火はどのスタックが移動するよりも前に行います (ASLRB B24.72)',
  'game.locationTasks.flameNeedsMmc':
    'このプレイヤーターンに移動も射撃もしていない、pinnedでないGood OrderのMMCがここに必要です (ASLRB B24.72)',
  'game.locationTasks.fightFire': '消火する…{where}',
  'game.locationTasks.fightFireHint':
    '参加するユニットごとに除去DRを1回: ≤ 2で炎は消え、3–6でこのプレイヤーターンの間は抑えられます。ユニットはTIになります (ASLRB B24.72)',
  'game.locationTasks.minesBeforeMove':
    '地雷原の除去はどのスタックが移動するよりも前に宣言します(または全MFで進入: 移動中にヘクスをクリック) (ASLRB B24.74)',
  'game.locationTasks.minesOwnMph': '地雷原の除去は自分のMPhに行います (ASLRB B24.74)',
  'game.locationTasks.rubbleOwnMph': '瓦礫の除去は自分のMPhに行います (ASLRB B24.71)',
  'game.locationTasks.clearanceBeforeMove':
    '除去はどのスタックが移動するよりも前に宣言します (ASLRB B24.73, B24.76)',
  'game.locationTasks.notYourPhase': 'あなたの除去フェイズではありません',
  'game.locationTasks.clearanceNeedsMmc':
    'このプレイヤーターンに移動も射撃もしていない、pinnedでないGood OrderのMMCがここに必要です (ASLRB B24.7)',
  'game.locationTasks.clearWire': '鉄条網を除去…',
  'game.locationTasks.clearRubble': '瓦礫を除去 (Trail Break)…',
  'game.locationTasks.clearMines': '地雷原を除去 (Trail Break)…',
  'game.locationTasks.clearSetDc': '設置DCを除去{where}…',
  'game.locationTasks.removeRoadblock': '路上障害物を撤去 ({hexsides})…',
  'game.locationTasks.setDcHint':
    '{loc}の設置DCの除去: このプレイヤーターンに移動も射撃もしていない、pinnedでないGood Orderの歩兵がここに必要です。CCPh終了時にFinal DR ≤ 2で除去されます(参加するヒーロー1人につき-1)。チェックしたユニットはすべてこのプレイヤーターンの間TIになります (A4.8)。どちらの陣営も、知っている設置DCを除去できます (ASLRB B24.75, A23.72)',
  'game.locationTasks.minesHint':
    'MFを使わないのでFirst Fireは受けません。TI。CCPh終了時にFinal DR ≤ 2で、選んだ2つのヘクスサイドにまたがるTrail Breakが置かれます。オリジナル12(未熟なら11–12)で除去部隊は戦力低下します (ASLRB B24.74)',
  'game.locationTasks.rubbleHint':
    'Hazardous Movementとしてヘクス内で全MFを消費します(彼らへの攻撃に-2、FFMO/FFNAMなし)。CCPh終了時にFinal DR ≤ 2で、選んだ2つのヘクスサイドにまたがるTrail Breakが置かれます (ASLRB B24.71)',
  'game.locationTasks.clearanceHint':
    'CCPh終了時にFinal DR ≤ 2。チェックしたユニットはすべてこのプレイヤーターンの間TIになります (A4.8) (ASLRB {rule})',
  'game.locationTasks.roadblockHint':
    'CCPh終了時にFinal DR ≤ 2。チェックしたユニットはすべてこのプレイヤーターンの間TIになります (A4.8)。Hazardous Movement: 彼らへの攻撃に-2、FFMO/FFNAMなし (A4.62) (ASLRB {rule})',
  'game.endPhaseGuard.commissarSelfRally': {
    other:
      '混乱したCommissar{count}人は自己回復を行わなければなりません (ASLRB A25.221)。これは任意ではありません: Rally Phaseを終えると今すぐロールします。',
  },
  'game.endPhaseGuard.commissarRallyAll': {
    other:
      'Commissarは自分のLocationの混乱ユニット{count}個を回復させなければなりません(「全員回復」, ASLRB A25.222)。これは任意ではありません: Rally Phaseを終えると今すぐDMなしでロールします。失敗したユニットは置き換え、戦力低下、または除去されます。',
  },
  'game.endPhaseGuard.notRallied': {
    other:
      '混乱ユニット{count}個がこのターンにまだ回復を試みていません。回復の試みは任意です ({rule}) が、混乱したままのユニットは射撃・移動・前進ができず、敵から離れるように敗走しなければなりません。',
  },
  'game.endPhaseGuard.keepDm': {
    other:
      '混乱ユニット{count}個がDM駒を保持しています。森と建物の外では混乱ユニットはDMを保持できる ({rule}) ので、このターンのRout Phaseに敗走できますが、次の回復の試みは+4になります。外すには、いずれかのユニットのヘクスを右クリックして「DMを除去」を選んでください(スタック内のユニット自身のメニューにもあります)。',
  },
  'game.endPhaseGuard.endRphRoll': 'Rally Phaseを終えてロールしますか?',
  'game.endPhaseGuard.endRph': 'それでもRally Phaseを終えますか?',
  'game.endPhaseGuard.commissarTitle': 'Commissarが回復させなければなりません',
  'game.endPhaseGuard.rallyDmTitle': '回復できる混乱ユニットがあり、DMを保持しているものもあります',
  'game.endPhaseGuard.rallyTitle': '回復できる混乱ユニットがあります',
  'game.endPhaseGuard.dmTitle': { other: '混乱ユニットがDMを保持しています' },
  'game.endPhaseGuard.offBoardMph': {
    other:
      '増援{count}個がまだマップ外にいます。Advance Phaseにも進入できますが1ヘクスのみで、このターン終了までに進入しなかったユニットは除去されます ({rule})。',
  },
  'game.endPhaseGuard.offBoardLater': {
    other:
      '増援{count}個がまだマップ外にいます。シナリオではこのターンか後のターンに進入できるので、マップ外で待機できます。',
  },
  'game.endPhaseGuard.notMoved': { other: 'マップ上のユニット{count}個がまだ移動していません。' },
  'game.endPhaseGuard.motion': {
    other:
      'Motion状態の車両{count}両は、停止するだけでもこのフェイズにMPを消費しなければなりません ({rule})。',
  },
  'game.endPhaseGuard.endMph': 'それでもMovement Phaseを終えますか?',
  'game.endPhaseGuard.notEnteredTitle': '増援が進入していません',
  'game.endPhaseGuard.notMovedTitle': '移動していないユニットがあります',
  'game.endPhaseGuard.oppTitle': '機会射撃ユニットが射撃していません',
  'game.endPhaseGuard.oppNotFired': {
    other:
      '機会射撃に指定されたユニットまたは兵器{count}個が射撃していません。その機会は失われます: AFPh終了時にすべてのBounding Fire駒が外されます (ASLRB A3.5, A7.25)。',
  },
  'game.endPhaseGuard.endAfph': 'それでもAdvancing Fire Phaseを終えますか?',
  'game.endPhaseGuard.eliminatedTitle': '増援が除去されます',
  'game.endPhaseGuard.offBoardAph': {
    other:
      '増援{count}個がまだマップ外にいます。進入できるのはこれが最後のフェイズです: 進入ターンのAdvance Phase終了までに進入しなかったユニットは除去されます ({rule})。',
  },
  'game.endPhaseGuard.endAphLose': 'Advance Phaseを終えて、それらを失いますか?',
  'game.endPhaseGuard.noAdvanceTitle': '前進したユニットがありません',
  'game.endPhaseGuard.couldAdvance': {
    other:
      'ユニット{count}個がまだ1ヘクス前進でき ({rule})、このフェイズに前進したものはありません。前進は任意ですが、このターンに白兵戦に入る唯一の方法です。',
  },
  'game.endPhaseGuard.endAphNoAdvance': '前進せずにAdvance Phaseを終えますか?',
  'game.session.restoreFailed': '保存したゲームを復元できませんでした: {error}',
  'game.session.replayFailed': '記録されたゲームは現在のルールでは再生できません: {error}',
  'game.session.noDecision': '保留中の決定はありません',
  'game.session.engineError': 'エンジンエラー: {error}',
  'game.session.watching': 'この対局を観戦中です',
  'game.session.over': 'ゲームは終了しました',
  'game.session.waiting': '相手プレイヤーを待っています',
  'game.session.loading': '局面を読み込み中です',
  'game.session.noView': 'この対局にはあなた用の表示がありません。',
  'game.logEntries.noModifiers': '修正なし',
  'game.logEntries.rowAfter': 'その後',
  'game.logEntries.rowCheck': 'チェック',
  'game.logEntries.rowMove': '移動',
  'game.logEntries.rowThen': '続いて',
  'game.logEntries.rowCc': 'CC',
  'game.logEntries.rowEnd': '終了',
  'game.logEntries.rowNotes': '注記',
  'game.logEntries.collapse': '折りたたむ',
  'game.logEntries.turn': 'ターン {turn}',
  'game.logEntries.showModifiersLos': 'すべての修正とマップ上のLOSを表示',
  'game.logEntries.showModifiers': 'すべての修正を表示',
  'game.logEntries.hideLos': 'LOSを隠す',
  'game.logEntries.showShotLos': 'この射撃のLOSをマップに表示',
  'game.logEntries.showInterdictionLos': 'InterdictionのLOSをマップに表示',
  'game.fireSelection.leaderFinal': 'Final Fire駒の付いたleaderはSWを使えません ({rule})',
  'game.fireSelection.destroyHintAsl':
    '敵に使われないよう破壊します: SWの使用とみなされるので、ヒーローはこのフェイズに自分のFPを失います (ASLRB A9.73, A15.23)',
  'game.fireSelection.offboardNoFire':
    'マップ外のユニットは射撃できません: マップに進入するまで、MPhに移動する以外は何もできません ({rule})',
  'game.fireSelection.notAdjacent':
    'Fire Groupに隣接していません: 各射撃ヘクスは、squad・HS・crewのいる別のヘクスに隣接していなければなりません ({rule})。先に間にスタックを加えてください',
  'game.heatOfBattle.hero': 'ヒーロー {numbers}',
  'game.heatOfBattle.woundedHero': '負傷ヒーロー {numbers}',
  'game.heatOfBattle.hardenFanatic': 'Battle Hardening: Fanatic (A15.3, A10.8)',
  'game.heatOfBattle.harden': 'Battle Hardening: {from} → {to} (A15.3)',
  'game.heatOfBattle.fanaticHint':
    'Fanaticになり(士気+1, ASLRB A10.8)、混乱またはpinnedなら回復します。以後のBattle Hardeningでそれ以上の状態にはなりません (A15.3)',
  'game.heatOfBattle.exchanged':
    '同じサイズの、混乱もpinnedもしていない{to}と交換され、射撃・移動の状態は保持されます (A15.3)',
  'game.heatOfBattle.exchangedLeader':
    '混乱もpinnedもしていない{to}と交換され、射撃・移動の状態は保持されます (A15.3)',
  'game.heatOfBattle.refuse': 'Battle Hardeningを拒否 (A15.3)',
  'game.heatOfBattle.refuseHint':
    'Battle Hardeningは拒否できます: ユニットはそのままです (ASLRB A15.3)',
  'game.heatOfBattle.hardenMark': 'Battle Hardening? · ホイール',
  'game.heatOfBattle.directed': 'ヒーローの{leader}が指揮: {drm} (A7.531)',
  'game.heatOfBattle.directedHint':
    '彼の指揮DRMが自分のLocationのFire Groupを指揮します。この場合ヒーローの-1は適用されません (ASLRB A15.21, A7.531)',
  'game.heatOfBattle.heroic': 'ヒーローの{leader}: -1 (A15.24)',
  'game.heatOfBattle.heroicHint':
    '彼は攻撃に固有FPで参加し、Fire Groupがどこにあってもヒーローとして-1を与えます。この場合指揮DRMはありません (ASLRB A15.21, A15.24)',
  'game.heatOfBattle.carried': '{carrier}に運ばれる (5 PP, A17.2)',
  'game.heatOfBattle.carriedWho': '{wounded}: {carrier}に運ばれる (5 PP, A17.2)',
  'game.heatOfBattle.carriedHint':
    '{carrier}が彼を5 PPとして運びます: 両者はそのMFで1つのスタックとして移動し、運搬量は5 PP増えます(IPCを超えるPP 1につきMF -1)。彼のleaderの2 MFボーナスは引き続き適用されます (ASLRB A17.2, A4.42)',
  'game.heatOfBattle.berserkLine': 'Berserk: 士気10、8 MF。MPh開始時に突撃します (A15.4)',
  'game.heatOfBattle.heroLine': 'ヒーロー: 参加する攻撃すべてに-1 (A15.24)',
  'game.heatOfBattle.heroicLine':
    'ヒーロー: 参加する攻撃すべてに-1 (A15.24)。指揮DRMで指揮するかヒーローのDRMで射撃するかのどちらかで、両方はできません (A15.21)',
  'game.heatOfBattle.carriedLine': '{carrier}に運ばれている (A17.2)',
  'game.heatOfBattle.carryingLine': '負傷した{wounded}を運搬中: 5 PP (A17.2)',
  'game.heatOfBattle.leadership': '指揮 {leader} (A15.21)',
  'game.heatOfBattle.chipHeroicHint':
    'この攻撃には指揮DRMの代わりにヒーローの-1が適用されます (ASLRB A15.21, A15.24)。クリックすると指揮DRMに切り替えます',
  'game.heatOfBattle.chipLeadershipHint':
    'この攻撃には彼の指揮DRMが適用されます。クリックするとヒーローの-1に切り替えます: ヒーローのleaderは両方を合わせられません (ASLRB A15.21, A15.24)',
  'game.prisoners.takes': '{guard}: {units}を捕虜にする。監視容量 {used}/{capacity} US# (A20.51)',
  'game.prisoners.noRoom':
    '{guard}: どれを収容する余裕もありません。監視容量 {used}/{capacity} US# (A20.51)',
  'game.prisoners.clickAccept': '{text}。クリックで降伏を受け入れます (A20.21)。',
  'game.prisoners.enemy': '敵',
  'game.prisoners.refuse': '拒否: 助命拒否 (A20.3)',
  'game.prisoners.refuseHint':
    'スタックは除去され、{enemy}のユニットは今後統制喪失であっても、RtPhの方法であなたに降伏することは決してありません (A20.3)',
  'game.prisoners.free': '非武装として解放: {unit}',
  'game.prisoners.freeHint':
    '収容できる監視役がいません: そのLocationで非武装ユニットとして解放されます (A20.21, A20.51)',
  'game.prisoners.guard': '監視役: {guard} · 余裕 {room} US#',
  'game.prisoners.guardAsNow': '監視役: {guard} (現状) · 余裕 {room} US#',
  'game.prisoners.guardHint':
    '{guard}が{units}を監視します: 監視できるユニットの中から捕獲側が選びます (ASLRB A20.5)',
  'game.prisoners.rearm': '{as}として再武装',
  'game.prisoners.rearmAsNow': '{as}として再武装 (現状)',
  'game.prisoners.rearmHint':
    '同じサイズと国籍のGreenまたはConscriptのsquad/HS。所有者が選びます (ASLRB A20.551)',
  'game.prisoners.transfer': '{prisoners}を{to}に移す',
  'game.prisoners.transferHint':
    'SWと同様に、Location内の別のユニットの上に置きます (A20.5, A4.431)。どちらのユニットもRPh/APhの行動を消費しません',
  'game.prisoners.abandon': '{prisoners}を放棄',
  'game.prisoners.abandonHint':
    '敵ユニットが同じLocationにいる間は捕虜のままで、助命拒否と虐殺の規定でも引き続き保護されます (A20.5, A20.53)',
  'game.prisoners.combine': '捕虜のHS 2つを非武装squadに統合',
  'game.prisoners.automatic': '自動 (A20.51)',
  'game.prisoners.split': '{squad}を2つのHSに分割',
  'game.prisoners.deploy': '{guard}を分割 (監視役: 自動)',
  'game.prisoners.deployHint':
    '混乱していない監視役squadはいつでもNTCなしでHSに分割できます (A20.5)。捕虜は余裕がある限り最初のHSの上に残ります',
  'game.prisoners.massacre': '{unit}による捕虜の虐殺 (A20.4): {prisoners}',
  'game.prisoners.massacreHint':
    '{unit}がSWの使用として彼らを除去します。{enemy}のELR +1、あなたに対して助命拒否 (A20.4, A20.3)',
  'game.prisoners.massacreTitle': '捕虜を虐殺しますか?',
  'game.prisoners.massacreEliminates':
    '{unit}がこのフェイズのSWの使用として{prisoners}を除去します (ASLRB A20.4)。',
  'game.prisoners.massacreElr': '{enemy}の全ユニットのELRがシナリオ終了まで1上がります(最大6)。',
  'game.prisoners.massacreNoQuarter':
    '助命拒否: {enemy}のユニットは統制喪失であっても、RtPhの方法であなたに降伏することは決してありません (A20.3)。',
  'game.prisoners.guarded': '{side}の捕虜、{guard}が監視中 (A20.5)',
  'game.prisoners.abandoned': '{side}の捕虜、放棄 (A20.53)',
  'game.prisoners.unarmed':
    '非武装: CCでのみ(1)。未熟。混乱することはなく、MC失敗は戦力低下になります (A20.5, A20.54, A19.3)',
  'game.prisoners.was': '元は{unit}',
  'game.prisoners.escaping': 'このCCPhに脱走中 (A20.55)',
  'game.prisoners.guardLine': '{prisoners}の監視役: {us}/{capacity} US# (A20.51)',
  'game.prisoners.guardLineOver':
    '{prisoners}の監視役: {us}/{capacity} US# (A20.51)。自身のUS#を超過: CCのみ、SW不可 (A20.52)',
  'game.prisoners.noQuarter':
    '{side}: 助命拒否 (ASLRB A20.3): {enemy}のユニットはRtPhの方法で彼らに降伏することは決してありません',
  'game.prisoners.noQuarterMassacre':
    '{side}: 助命拒否 (ASLRB A20.3): {enemy}のユニットはRtPhの方法で彼らに降伏することは決してありません。虐殺の後、{enemy}のELR +1 (A20.4)',
  'game.prisoners.chooseGuardMark': '監視役を選ぶ · ホイール',
  'game.prisoners.rearmMark': '再武装 · ホイール',
  'game.molotov.need': 'MOLチェック dr ≤ {need}',
  'game.molotov.needNotes': 'MOLチェック dr ≤ {need} ({notes})',
  'game.molotov.roleWithOwnFp': '自分のFPも一緒に射撃',
  'game.molotov.roleOwnFpLeftOut': 'MOLのみ、自分のFPは除外 (ASLRB A7.353)',
  'game.molotov.roleAlone': 'MOLのみ (ASLRB A22.611)',
  'game.molotov.throws':
    '{name}が投擲: {need}。成功すれば、すべての修正の後に+4 FP (ASLRB A22.611)。{role}。色付きdr 1で目標Locationに炎が発生し、色付きダイス 6で投擲者は混乱し、彼のFPとMOLは無効になり、自分のLocationに炎が発生します (ASLRB A22.6111)',
  'game.molotov.throwsAfv':
    '{name}が投擲: {need}。成功すれば、攻撃のDRがMOLのTo Kill DRになります (ASLRB A22.612)。{role}。色付きdr 1で目標Locationに炎が発生し、色付きダイス 6で投擲者は混乱し、彼のFPとMOLは無効になり、自分のLocationに炎が発生します (ASLRB A22.6111)',
  'game.molotov.front': '正面',
  'game.molotov.side': '側面',
  'game.molotov.rear': '後面',
  'game.molotov.tkSameHex': 'Final TK# {tk} ({why})',
  'game.molotov.tkFacing': 'このヘクスからの{facing}目標面に対しFinal TK# {tk}',
  'game.molotov.tkFacings':
    'このヘクスからの{hullFacing}(車体)または{turretFacing}(砲塔)目標面に対しFinal TK# {tk}',
  'game.molotov.tkHullTurret':
    '車体命中でFinal TK# {hull}({hullFacing}目標面)、砲塔命中で{turret}({turretFacing})。車体か砲塔かはDRで決まります (ASLRB C3.9)',
  'game.molotov.ownHexRear': '同じヘクスからは後面への命中、ASLRB A22.612',
  'game.molotov.noThrower':
    'Fire Groupの中にMOLを投げられるユニットがいません: MOLはPersonnelユニットの固有SWです (ASLRB A22.61)',
  'game.molotov.unitWhy': '{unit}: {why}',
  'game.molotov.chooseThrower':
    'マップ上で投擲者を選んでください: {throwers} (ASLRB A22.611)。色付きdr 1で目標Locationに炎が発生し、色付きダイス 6で投擲者は混乱し、彼のFPとMOLは無効になり、自分のLocationに炎が発生します (ASLRB A22.6111)',
  'game.molotov.throwerNeed': '{unit} dr ≤ {need}',
  'game.molotov.fire': 'MOLで射撃',
  'game.molotov.onlyAfvs':
    'そこに見えるのはAFVだけです: MOLはAFVを事前指定して攻撃します。{entries} (ASLRB A22.612)。「MOLで射撃」のIFT攻撃は非装甲ユニットが対象です (A22.611)',
  'game.molotov.molAt': '{vehicle}にMOL',
  'game.molotov.molAtConcealed': '5/8"「?」にMOL (AFVがいれば)',
  'game.molotov.concealedHint':
    '下にいるかもしれない隠蔽AFVを事前指定します: 攻撃のDRがTK {tk}に対するMOLのTo Kill DRになります(オープントップ+2またはCE +1、移動中-2、後面目標面に+1、高所から+1; ASLRB A22.612, C7.21, C7.22)。そこにいる車両は「?」を失い、ダミースタックは除去されます。',
  'game.molotov.afvHint': 'TK {tk}に対するMOLのTo Kill (ASLRB A22.612)。',
  'game.molotov.afvHintFinal':
    '{final}: TK {tk}。攻撃のDRがこれ未満なら炎上Wreck、同値なら除去 (ASLRB A22.612, C7.5)。それ以外なら、Vulnerableなcrewは同じDRで小火器FP + 4を、Locationの残りは小火器FPを受けます。',
  'game.molotov.afvHintFinalMods':
    '{final}: TK {tk}, {mods}。攻撃のDRがこれ未満なら炎上Wreck、同値なら除去 (ASLRB A22.612, C7.5)。それ以外なら、Vulnerableなcrewは同じDRで小火器FP + 4を、Locationの残りは小火器FPを受けます。',
  'game.molotov.tagNoMol': '{unit} · MOLなし',
  'game.molotov.tagNeed': '{unit} · dr ≤ {need}',
  'game.molotov.cardPrisoner': 'MOL (固有SW): 捕虜は持っていません (ASLRB A20.5)',
  'game.molotov.cardUnarmed': 'MOL (固有SW): 非武装ユニットは持っていません (ASLRB A20.551)',
  'game.molotov.cardBroken':
    'MOL (固有SW): 混乱中はなし。使えるのはGood Orderのユニットだけです (ASLRB A22.61)',
  'game.molotov.cardMelee': 'MOL (固有SW): 白兵戦ではなし (ASLRB A22.61)',
  'game.molotov.cardPinned': 'MOL (固有SW): pinned中はなし (ASLRB A7.8)',
  'game.molotov.cardNeed': 'dr ≤ {need}',
  'game.molotov.cardCannotPass': '成功不可',
  'game.molotov.card':
    'MOL (固有SW): MOLチェック 非AFVに{inf}、AFVに{afv} (PBF/TPBF攻撃で{fp} FP, ASLRB A22.6, A22.611)',
  'game.molotov.cardUsed':
    'MOL (固有SW): MOLチェック 非AFVに{inf}、AFVに{afv} (PBF/TPBF攻撃で{fp} FP, ASLRB A22.6, A22.611)。このフェイズにMOLチェック済み: 他のSWは不可 (ASLRB A22.611)',
  'game.molotov.cardDff':
    'MOL (固有SW): MOLチェック 非AFVに{inf}、AFVに{afv} (PBF/TPBF攻撃で{fp} FP, ASLRB A22.6, A22.611)。Defensive First Fireでチェック済み: Final FireではMOL不可 (ASLRB A22.611)',
  'game.molotov.cardUsedDff':
    'MOL (固有SW): MOLチェック 非AFVに{inf}、AFVに{afv} (PBF/TPBF攻撃で{fp} FP, ASLRB A22.6, A22.611)。このフェイズにMOLチェック済み: 他のSWは不可 (ASLRB A22.611)。Defensive First Fireでチェック済み: Final FireではMOL不可 (ASLRB A22.611)',
  'game.molotov.detailMol': 'MOL TK {tk}',
  'game.molotov.detailMolMods': 'MOL TK {tk} {mods}',
  'game.molotov.detailFt': '火炎放射器 TK {tk}',
  'game.molotov.detailFtMods': '火炎放射器 TK {tk} {mods}',
  'game.molotov.detailMolFinal':
    '{weapon} = Final TK {final} · {final}以下で撃破: 未満は炎上Wreck、同値は除去 (ASLRB A22.612, C7.5)',
  'game.molotov.detailMolFinalDrm':
    '{weapon} = Final TK {final} · DRM {drm} · {final}以下で撃破: 未満は炎上Wreck、同値は除去 (ASLRB A22.612, C7.5)',
  'game.molotov.detailFtFinal': '{weapon} = Final TK {final} · {final}以下で撃破 (ASLRB C7.5)',
  'game.molotov.detailFtFinalDrm':
    '{weapon} = Final TK {final} · DRM {drm} · {final}以下で撃破 (ASLRB C7.5)',
  'game.molotov.kindle': 'チェック dr ≤ {check}、次に DR ≥ {kindle} · {chance}',
  'game.czWindowsModel.ownerStrip':
    '敵の「?」が、あなたの隠蔽または隠匿ユニットから見える場所で行動しました',
  'game.czWindowsModel.ownerDeny': '敵は今「?」を得られます',
  'game.czWindowsModel.ownerChecks':
    'あなたの「?」スタックが、敵のどのGood OrderユニットのLOSからも外れた位置から攻撃されました',
  'game.czWindowsModel.ownerPaatc':
    '敵の車両が、あなたの「?」または隠匿ユニットのLocationに進入しました',
  'game.czWindowsModel.ownerWa': '敵があなたの「?」スタックに対してWall Advantageを主張しました',
  'game.czWindowsModel.ownerInterdict':
    '敵ユニットが、あなたの「?」スタック、またはユニットを隠せる場所のLOS内で敗走しています',
  'game.czWindowsModel.ownerSearchCasualty': '敵が捜索または掃討を行いました: 捜索損害drを振れます',
  'game.czWindowsModel.ownerForceOut':
    'あなたの隠蔽・隠匿ユニットから、隠蔽地形外にいる敵の隠匿Gunや隠蔽車両、または道路沿いの隠匿車両が見える可能性があります',
  'game.czWindowsModel.ownerSniperForfeit':
    'あなたのスナイパーdrが有効です: 攻撃するか、放棄してスナイパー駒を再配置してください',
  'game.czWindowsModel.ownerSniperReveal':
    '敵スナイパーが等距離のヘクスからTEMで選びます: そこにある隠匿された陣地を公開できます',
  'game.czWindowsModel.ownerSniperCheck':
    '敵スナイパーの攻撃が解決されました: ここにいる適格なユニットはスナイパーチェックを行えます(TIになります)',
  'game.czWindowsModel.waitingStrip':
    'これを見ている「?」または隠匿ユニットを敵が明かす可能性があります',
  'game.czWindowsModel.waitingDeny':
    '敵はあなたの「?」獲得を阻止するために隠匿ユニットを明かす可能性があります',
  'game.czWindowsModel.waitingChecks': '敵が攻撃された「?」スタックのチェックを宣言します',
  'game.czWindowsModel.waitingPaatc':
    '敵はここでユニットを公開するか、PAATCを受ける可能性があります',
  'game.czWindowsModel.waitingWa':
    '敵の「?」スタック: ユニットを見せるか、Wall Advantageを放棄します',
  'game.czWindowsModel.waitingInterdict':
    '敵の「?」スタックや隠匿ユニットが正体を明かしてInterdictionを行うか、敗走経路の変更を強いる可能性があります',
  'game.czWindowsModel.waitingSearchCasualty': '敵が捜索損害drを振る可能性があります',
  'game.czWindowsModel.waitingForceOut':
    '敵が「?」または隠匿ユニットの正体を明かし、あなたの隠匿・隠蔽ユニットを暴く可能性があります',
  'game.czWindowsModel.waitingSniperForfeit':
    '敵スナイパーのdrが有効です: 敵は攻撃するか、放棄してスナイパー駒を再配置します',
  'game.czWindowsModel.waitingSniperReveal':
    'あなたのスナイパーが等距離のヘクスのTEMを比較します: 敵はそこにある隠匿された陣地を公開する可能性があります',
  'game.czWindowsModel.waitingSniperCheck':
    'あなたのスナイパーの攻撃が解決されました: 敵はあなたのスナイパーに対してスナイパーチェックを行う可能性があります',
  'game.czWindowsModel.spectatorSniperForfeit':
    '{owner}のスナイパーdrが有効です: {owner}陣営は攻撃するか、放棄してスナイパー駒を再配置します',
  'game.czWindowsModel.spectatorSniperReveal':
    '{enemy}のスナイパーが等距離のヘクスのTEMを比較します: {owner}陣営はそこにある隠匿された陣地を公開できます',
  'game.czWindowsModel.spectatorSniperCheck':
    '{enemy}のスナイパーの攻撃が解決されました: {owner}陣営はそれに対してスナイパーチェックを行えます',
  'game.czWindowsModel.spectatorChoice': '{owner}陣営の「?」に関する選択',
  'game.czWindowsModel.waitingChoice': '「?」に関する選択の固定待機',
  'game.czWindowsModel.ownerChoice': 'あなたの「?」に関する選択',
  'game.czWindowsModel.barSideSniper': '{side}陣営のスナイパーに関する選択の固定待機',
  'game.czWindowsModel.barSide': '{side}陣営の「?」に関する選択の固定待機',
  'game.czWindowsModel.barMineSniper': 'あなたのスナイパーに関する選択の固定待機',
  'game.czWindowsModel.barOtherSniper': '相手陣営のスナイパーに関する選択の固定待機',
  'game.czWindowsModel.yes': 'はい',
  'game.czWindowsModel.no': 'いいえ',
  'game.czWindowsModel.checksTag': { other: 'チェック{count}回' },
  'game.czWindowsModel.checksHint': {
    other:
      '士気レベル7のチェックを{count}回ロールします。ダミースタックは最初の失敗またはPinで除去されます (A12.14)。本物のスタックはそのユニットについてロールします',
  },
  'game.czWindowsModel.stripYes':
    '一時的に正体を明かす: あなたのユニットが示され、「?」は保持され、敵の「?」は外れます (A12.14)',
  'game.czWindowsModel.stripNo': 'あなたの「?」を保持: 敵も自分の「?」を保持します',
  'game.czWindowsModel.paatcYes':
    'PAATCを受ける代わりに、ここのスタックと隠匿ユニットを公開します (A12.41)。受けるものがいない場所では何も起きません',
  'game.czWindowsModel.paatcNo':
    '合同のPAATCを受けます(ダミースタックは士気レベル7)。成功した隠匿ユニットは隠匿されたままです (A12.41, A12.3)。受けるものがいない場所ではロールしません',
  'game.czWindowsModel.waYes': 'ダミーでないユニットを一時的に見せてWall Advantageを保持 (B9.324)',
  'game.czWindowsModel.waNo': 'Wall Advantageを放棄 (B9.324)',
  'game.czWindowsModel.forceOutYes':
    '一時的に正体を明かす: 隠蔽地形外にいる敵の隠匿Gun、隠蔽地形外またはMotion中の隠蔽車両や壕外のGun、または森林道路・果樹園道路沿いの隠匿車両が見えるあなたのユニットが示され(「?」は保持、隠匿ユニットは「?」の下へ)、敵は暴かれます (A12.14, A12.34, A12.2, A12.3)',
  'game.czWindowsModel.forceOutNo': '「?」と隠匿ユニットをそのままにする',
  'game.czWindowsModel.attackTag': '攻撃',
  'game.czWindowsModel.attackHint': '有効なdrを使う: スナイパーが攻撃します (A14.2, A14.3)',
  'game.czWindowsModel.forfeitTag': '放棄 · スナイパー移動',
  'game.czWindowsModel.forfeitHint':
    'この攻撃を放棄し、同じ配置条件の範囲でスナイパー駒を再配置します (A14.2)',
  'game.czWindowsModel.searchCasualtyYes':
    '捜索損害drを振る: Final dr ≤ 1で捜索ユニット1つが戦力低下します (A12.154)。資格がない場所ではロールしません',
  'game.czWindowsModel.searchCasualtyNo': '損害drを振らない',
  'game.czWindowsModel.stayHiddenTag': '隠匿を維持',
  'game.czWindowsModel.denyTag': '阻止',
  'game.czWindowsModel.stayHiddenHint': 'やはり隠匿を維持する',
  'game.czWindowsModel.denyHint':
    'HIPを放棄して「?」の下に入り、敵の「?」獲得を阻止します (A12.32)',
  'game.czWindowsModel.denyNoneTag': '全員隠匿を維持',
  'game.czWindowsModel.denyNoneHint':
    'すべての隠匿ユニットが隠匿されたままです。敵は「?」を得る可能性があります (A12.32)',
  'game.czWindowsModel.fortifiedBuilding': '要塞化建物Location',
  'game.czWindowsModel.keepHiddenTag': '隠匿を維持',
  'game.czWindowsModel.revealTag': '公開',
  'game.czWindowsModel.keepHiddenHint': 'やはり{what}を隠匿したままにする',
  'game.czWindowsModel.revealHint':
    '{what}を公開: そのTEMがスナイパーの比較に含まれます (A14.21, A12.33)',
  'game.czWindowsModel.revealNoneTag': 'すべて隠匿を維持',
  'game.czWindowsModel.revealNoneHint':
    '何も公開しない: 比較には敵に見えているものが使われます (A14.21)',
  'game.czWindowsModel.leaveOutTag': '除外',
  'game.czWindowsModel.joinCheckTag': 'チェックに参加',
  'game.czWindowsModel.leaveOutHint': '{unit}はやはりスナイパーチェックを行いません',
  'game.czWindowsModel.joinCheckHint':
    '{unit}はスナイパーチェックに参加してTIになります (A14.4, A4.8)。Good Orderの敵のLOS内では「?」を失います (A12.141)',
  'game.czWindowsModel.checkGoTag': 'スナイパーチェック · DRM {drm}',
  'game.czWindowsModel.checkGoHint':
    '合同DR 1回: Final DR ≤ 2で敵スナイパーを除去、3でpinします。参加したユニットはすべてTIになります (A14.4)',
  'game.czWindowsModel.checkGoHintWhy':
    '合同DR 1回 ({why}): Final DR ≤ 2で敵スナイパーを除去、3でpinします。参加したユニットはすべてTIになります (A14.4)',
  'game.czWindowsModel.noCheckTag': 'チェックなし',
  'game.czWindowsModel.noCheckHint':
    'スナイパーチェックを行わない: TIになるユニットはありません (A14.4)',
  'game.czWindowsModel.keepTag': '「?」を保持',
  'game.czWindowsModel.unmaskTag': '正体を明かす',
  'game.czWindowsModel.keepHint': 'この「?」を保持',
  'game.czWindowsModel.interdictStackHint':
    'この「?」を放棄してInterdictionを行うか、敗走経路の変更を強います (A10.533)',
  'game.czWindowsModel.interdictUnitHint':
    'HIPを放棄して判明状態になり、Interdictionを行うか敗走経路の変更を強います (A12.32, A10.533)',
  'game.czWindowsModel.keepAllTag': 'すべて保持',
  'game.czWindowsModel.keepAllHint':
    'すべての「?」を保持し、隠匿ユニットも隠匿のままにする: これらによるInterdictionや経路変更はありません (A10.533)',
  'game.czWindowsModel.orderStrip': '正体を明かして「?」を剥がす',
  'game.czWindowsModel.stackStripOn':
    'オン: このスタックから16ヘクス以内に見える敵の「?」が行動すると、ここの本物のユニットが一時的に示され(「?」は保持)、敵の「?」が外れます (A12.14)',
  'game.czWindowsModel.stackStripOff':
    'オフ: このスタックから16ヘクス以内に見える敵の「?」が行動すると、ここの本物のユニットが一時的に示され(「?」は保持)、敵の「?」が外れます (A12.14)',
  'game.czWindowsModel.rollsAs': { other: 'ユニット{count}個としてロール' },
  'game.czWindowsModel.rollsAsHint': {
    other:
      '敵のどのLOSからも外れた位置から攻撃されると、このダミースタックは士気レベル7のチェックを{count}回宣言します (A12.14)。クリックで{next}に',
  },
  'game.czWindowsModel.orderPaatc': 'PAATCの代わりに公開',
  'game.czWindowsModel.stackPaatcOn':
    'オン: ここに進入した敵車両はスタックが公開されているのを見ます (A12.41)',
  'game.czWindowsModel.stackPaatcOff':
    'オフ: ここに敵車両が進入すると、スタックは合同のPAATCを受けます(ダミースタックは士気レベル7) (A12.41)',
  'game.czWindowsModel.orderWa': '見せてWAを保持',
  'game.czWindowsModel.stackWaOn':
    'オン: このスタックにWall Advantageを主張する敵には、ダミーでないユニットが示され、主張は退けられます (B9.324)',
  'game.czWindowsModel.stackWaOff':
    'オフ: このスタックにWall Advantageを主張する敵はそれを得ます (B9.324)',
  'game.czWindowsModel.orderForceOut': '正体を明かして暴く',
  'game.czWindowsModel.stackForceOutOn':
    'オン: 各RPh開始時、隠蔽地形外にいる敵の隠匿Gun、または隠蔽地形外かMotion中の隠蔽車両が見えるここの本物のユニットは、一時的に示され(「?」は保持)、それを暴きます (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.stackForceOutOff':
    'オフ: 各RPh開始時、隠蔽地形外にいる敵の隠匿Gun、または隠蔽地形外かMotion中の隠蔽車両が見えるここの本物のユニットは、正体を隠したままです (A12.14, A12.34, A12.2)',
  'game.czWindowsModel.orderInterdict': '正体を明かしてInterdiction',
  'game.czWindowsModel.stackInterdictOn':
    'オン: 敵の敗走ステップで、またLOS内の敵の各敗走が終わるたびに、このスタックは「?」を放棄してInterdictionを行い、敗走経路の変更を強います (A10.533)',
  'game.czWindowsModel.stackInterdictOff':
    'オフ: 敵の敗走ステップで、またLOS内の敵の各敗走が終わるたびに、このスタックは「?」を保持します (A10.533)',
  'game.czWindowsModel.hiddenStripOn':
    'オン: この隠匿ユニットは、見えている敵の「?」が行動すると「?」の下に入り、一時的に示されます (A12.14; Q&A A12.31 & A12.32)',
  'game.czWindowsModel.hiddenStripOff':
    'オフ: この隠匿ユニットは、見えている敵の「?」が行動しても隠匿されたままです (A12.14; Q&A A12.31 & A12.32)',
  'game.czWindowsModel.hiddenForceOutOn':
    'オン: 各RPh開始時、この隠匿ユニットは「?」の下に入って一時的に示され、見えている隠蔽地形外の敵の隠匿Gun、または隠蔽地形外かMotion中の隠蔽車両を暴きます (A12.14, A12.34)',
  'game.czWindowsModel.hiddenForceOutOff':
    'オフ: 各RPh開始時、この隠匿ユニットは、見えている隠蔽地形外の敵の隠匿Gun、または隠蔽地形外かMotion中の隠蔽車両に対して隠匿されたままです (A12.14, A12.34)',
  'game.czWindowsModel.hiddenInterdictOn':
    'オン: 敵の敗走ステップで、またLOS内の敵の各敗走が終わるたびに、この隠匿ユニットはHIPを放棄して判明状態になり、Interdictionを行い、敗走経路の変更を強います (A12.32, A10.533)',
  'game.czWindowsModel.hiddenInterdictOff':
    'オフ: 敵の敗走ステップで、またLOS内の敵の各敗走が終わるたびに、この隠匿ユニットは隠匿されたままです (A12.32, A10.533)',
  'game.czWindowsModel.orderDeny': '公開して「?」獲得を阻止',
  'game.czWindowsModel.hiddenDenyOn':
    'オン: 敵のプレイヤーターン終了時、この隠匿ユニットはHIPを放棄して「?」の下に入り、敵の「?」獲得を阻止します (A12.32)',
  'game.czWindowsModel.hiddenDenyOff':
    'オフ: 敵のプレイヤーターン終了時、この隠匿ユニットは隠匿されたままです (A12.32)',
  'game.czWindowsModel.hiddenPaatcOn':
    'オン: ここに進入した敵車両はこの隠匿ユニットが公開されているのを見ます (A12.41, A12.3)',
  'game.czWindowsModel.hiddenPaatcOff':
    'オフ: ここに敵車両が進入すると、この隠匿ユニットは合同のPAATCを受けます。成功すれば隠匿されたままです (A12.41, A12.3)',
  'game.czWindowsModel.unitOrder': '{unit}: {order}',
  'game.ordnance.removedOnX': 'X{x}: オリジナルTH DR ≥ {x}で除去',
  'game.ordnance.oneShot': '1発のみ',
  'game.ordnance.malfunctionsOnB': 'B{b}: オリジナルTH DR ≥ {b}で故障',
  'game.compass.n': '北',
  'game.compass.ne': '北東',
  'game.compass.e': '東',
  'game.compass.se': '南東',
  'game.compass.s': '南',
  'game.compass.sw': '南西',
  'game.compass.w': '西',
  'game.compass.nw': '北西',
  'game.ordnance.spine': '頂点 {spine}',
  'game.ordnance.awayFromMap': '{direction}方向 (マップの外向き)',
  'game.ordnance.off': 'マップ外',
  'game.ordnance.directedBy': '{shot} · {leader}が指揮',
  'game.ordnance.directedHint':
    '{hint}。{leader}の指揮DRMがTo Hit DRを修正し、彼はこのフェイズに他の射撃を指揮しません',
  'game.spotters.entry': '{mortar}のSpotterを指定…',
  'game.spotters.entryOne': '{spotter}を{mortar}のSpotterに指定',
  'game.spotters.entrySpotted': '{mortar}のSpotter: {spotter}',
  'game.spotters.hint':
    '迫撃砲のヘクス内または隣接するGood Orderのユニットが観測します: 迫撃砲はSpotterのLOS内の任意の目標をTo Hit +2、ROF 1減で射撃でき、観測はSpotterのSW使用になります (ASLRB C9.3)',
  'game.spotters.none':
    '迫撃砲のヘクス内または隣接するGood OrderのユニットでSpotterになれるものはいません (ASLRB C9.3)',
  'game.spotters.tag': '{unit}が観測',
  'game.spotters.tagHint': '{unit}を{mortar}のSpotterに指定 (ASLRB C9.3)',
  'game.spotters.pickWho': '{mortar}のSpotterは?',
  'game.spotters.spottedBy': '{shot} · {spotter}が観測 (+2)',
  'game.spotters.spottedHint':
    '{hint}。{spotter}のLOSとその障害から判定し、To Hit +2、ROF 1減。{spotter}はこのフェイズにSWを使用します (ASLRB C9.3, C9.31)',
  'game.ordnance.infantry': 'Infantry',
  'game.ordnance.area': 'Area',
  'game.ordnance.ife': 'IFE',
  'game.ordnance.canister': 'Canister',
  'game.ordnance.vehicle': 'Vehicle',
  'game.ordnance.shotLabel': '{type} · {ammo}',
  'game.ordnance.shotLabelDepletion': '{type} · {ammo} (枯渇 {depletion})',
  'game.ordnance.noVehicle': '狙える敵車両が見えません',
  'game.ordnance.latwEffect':
    '{toHit}。建物内の歩兵に命中すると{fp}列で攻撃(クリティカルヒット、オリジナル2なら{critical})。{removal}',
  'game.ordnance.heatTable': 'HEAT · {type} To Hit表',
  'game.ordnance.heatNoBackblast': 'HEAT · To Hit +2 (後方噴射なし)',
  'game.ordnance.heatBackblast': 'HEAT · 後方噴射を受ける',
  'game.ordnance.buildingDrm': '建物から射撃: To Hit DRM +2。{effect}',
  'game.ordnance.buildingBackblast':
    '建物から射撃: このヘクスの全員が色付きdrで1 FPの攻撃を受けます(TEMなし)。{effect}',
  'game.ordnance.latwVehicleEffect':
    '{toHit}。敵車両1両を狙う: 命中すると、命中箇所の装甲値を引いたTo Killをロール(HEAT TK {tk})。オリジナル2でクリティカルヒット',
  'game.ordnance.vehicleHeat': 'Vehicle · HEAT',
  'game.ordnance.vehicleHeatNoBackblast': 'Vehicle · HEAT · To Hit +2 (後方噴射なし)',
  'game.ordnance.vehicleHeatBackblast': 'Vehicle · HEAT · 後方噴射を受ける',
  'game.ordnance.placesWpAll':
    'WPを配置 (+2、Dispersed +1)。Location内の全ユニットが、味方も含めNMCを受けます(BUのCT AFVを除く)',
  'game.ordnance.placesWpHit': 'WPを配置 (+2、Dispersed +1)。命中したユニットはNMCを受けます',
  'game.ordnance.placesSmoke': 'Smokeを配置 (PFPhは+3、DFPhはDispersed +2)',
  'game.ordnance.hitColumn': '命中すると{column}列で攻撃',
  'game.ordnance.hitColumnNoRof': '命中すると{column}列で攻撃。ROFなし',
  'game.ordnance.ittHint': 'Infantry Target Type: TEMはTo Hit DRに適用',
  'game.ordnance.attSmokeHint': 'Area Target Type: 赤のTo Hit数値',
  'game.ordnance.attHint': 'Area Target Type: 赤のTo Hit数値、TEMはIFTに適用',
  'game.ordnance.gunHint': '{type}。{effect}',
  'game.ordnance.gunHintDepletion':
    '{type}。{effect}。枯渇数{depletion}: オリジナルTH DRが{depletion}未満ならGunはこの弾を持っており、{depletion}ならこの射撃のみ、それを超えれば持っていません(その場合は射撃していないことになります)',
  'game.ordnance.mgVehicleHint':
    'All MGのTo Hit行で敵AFV1両を狙います。MGの通常射程({range}ヘクス)内で、FPが半減されないこと ({rule}): 命中すると、命中箇所の装甲値を引いたTo Killをロール(1ヘクスでTK {tk1}、6ヘクスで{tk6})。クリティカルヒットなし',
  'game.ordnance.vehicleHint':
    '敵車両1両を狙う: 命中すると、命中箇所の装甲値を引いたTo Killをロール({ammo} 1ヘクスでTK {tk1}、6で{tk6}、12で{tk12})。オリジナル2でクリティカルヒット',
  'game.ordnance.deliberateImmobilization': 'Vehicle · {ammo} · 意図的Immobilization',
  'game.ordnance.deliberateImmobilizationHint':
    'Case G To Hit +5。6ヘクス以内で、基本TK#({tk})が目標の最も低い車体AFを上回り、かつ目標がハルダウンでもImmobilizedでもない場合のみ: 車体命中でImmobilizedにし、砲塔命中では何も起きません。To Kill DRなし、Acquisition DRMなし (ASLRB C5.7-C5.72)',
  'game.ordnance.mpSplit': '{shot} · 1 MP',
  'game.ordnance.mpSplitHint':
    '車両がここで消費したMPを1つ使い、それによるCase Jがどうであれ、残りは追加射撃用に残します (ASLRB C6.17: 例 5 MPでJ2, J1, J1, J, J)。通常の射撃は最良のCase Jを得る最少のMPを使います',
  'game.ordnance.latwWpEffect':
    '自身のTo Hit表によるArea Target Type ({toHit})。目標のTEMはWPのNMCにのみ適用。オリジナルDR ≥ {depletion}でWP枯渇 (ASLRB C13.46, C8.9)',
  'game.ordnance.wpNoBackblast': 'WP (枯渇 {depletion}) · To Hit +2 (後方噴射なし)',
  'game.ordnance.wpBackblast': 'WP (枯渇 {depletion}) · 後方噴射を受ける',
  'game.ordnance.ifeLabel': 'IFE ({fp} FP)',
  'game.ordnance.ifeHint': '機関銃と同様にIFTで解決: To Hitロールなし、ROFは1低い',
  'game.ordnance.canisterLabel': 'Canister (C{depletion}, {fp} FP)',
  'game.ordnance.canisterHint':
    'To Hitロールなし: 2ヘクスサイド先の頂点に向けて射撃し、そこにあるすべてのLocationをIFTで攻撃します。マップ上で頂点を選んでください',
  'game.sniper.sanNone':
    'スナイパー活性化数: スターターキットにはスナイパーがいないので、ロールの対象はありません',
  'game.sniper.san': 'スナイパー活性化数 {san} (ASLRB A14.1)',
  'game.sniper.sanBelow2':
    'スナイパー活性化数 {san}: 2未満なので、この陣営にスナイパーはいません (ASLRB A14.01, A14.1)',
  'game.sniper.sanRemoved':
    'スナイパー活性化数 {now} (カードでは{printed}): スナイパーが除去されてSANが2未満になったため、駒は取り除かれ、この陣営はこれ以上スナイパー攻撃を行いません (ASLRB A14.1, A14.4)',
  'game.sniper.sanActive':
    'スナイパー活性化数 {san}: 相手陣営が射撃フェイズまたはMPhに振ったTH、MC、TC、IFT、塹壕掘りのオリジナルDRがこれと等しいと、スナイパー攻撃が発生します (ASLRB A14.1)',
  'game.sniper.sanActiveReduced':
    'スナイパー活性化数 {now}。カードでは{printed}、現在は{now} (ASLRB A14.4): 相手陣営が射撃フェイズまたはMPhに振ったTH、MC、TC、IFT、塹壕掘りのオリジナルDRがこれと等しいと、スナイパー攻撃が発生します (ASLRB A14.1)',
  'game.sniper.otherRepositions':
    '{side}は有効なスナイパーdrを放棄し、スナイパー駒を再配置中です。できるだけ多く(最大6)の敵占有ヘクスから6ヘクス以内の、空いているヘクスに置きます (ASLRB A14.2)。',
  'game.sniper.otherPlaces':
    '{side}はスナイパー駒を配置中です。できるだけ多く(最大6)の敵占有ヘクスから6ヘクス以内の、空いているヘクスに置きます。配置されるとマップに表示されます (ASLRB A14.2)。',
  'game.sniper.ruleAny': 'マップ上に敵ユニットがいないので、空いている任意のヘクス',
  'game.sniper.rule': { other: '{count}個の敵占有ヘクスから6ヘクス以内の空いているヘクス' },
  'game.sniper.ruleMost': {
    other: '{count}個の敵占有ヘクスから6ヘクス以内の空いているヘクス(どのヘクスでもこれが最大)',
  },
  'game.sniper.moveConfirm': {
    other: 'スナイパー駒を{hex}に移動: {count}個の敵占有ヘクスから6ヘクス以内 (ASLRB A14.2)',
  },
  'game.sniper.placeConfirm': {
    other: 'スナイパー駒を{hex}に配置: {count}個の敵占有ヘクスから6ヘクス以内 (ASLRB A14.2)',
  },
  'game.sniper.moveNote':
    '有効なスナイパーdrを放棄しました: スナイパー駒を緑のヘクスに移動してください。条件は{rule}です (ASLRB A14.2)。1つ選んで「✓ スナイパー移動」を押してください。',
  'game.sniper.placeNote':
    'スナイパー駒を緑のヘクスに配置してください。条件は{rule}です (ASLRB A14.2)。1つ選んで「✓ スナイパー配置」を押してください。',
  'game.sniper.czStack': '「?」スタック',
  'game.sniper.randomSelection': 'ランダム選択',
  'game.sniper.concealedUnit': '隠蔽ユニット {n}',
  'game.sniper.unseenUnit': '未視認ユニット {n}',
  'game.sniper.inherentCrew': '{vehicle}の固有crew',
  'game.sniper.sideSniper': '{side}のスナイパー',
  'game.sniper.enemySniper': '敵スナイパー',
  'game.sniper.locLevel': '{hex} レベル{level}',
  'game.sniper.locNamed': '{hex} ({name})',
  'game.sniper.locGround': '{hex} 地上レベル',
  'game.sniper.whatHex': '{hexes}のうち攻撃するヘクス(等距離で最もTEMが低いもの) (ASLRB A14.21)',
  'game.sniper.whatLocation': '{hex}で攻撃するLocation (ASLRB A14.2)',
  'game.sniper.whatPick':
    '{location}で、目標とする敵スナイパーまたはCEのcrew、またはランダム選択 (ASLRB A14.2)',
  'game.sniper.whatTied':
    '同順位の目標のうちどれがスナイパーdrを受けるか。他はそれぞれ新たなスナイパーdrを受けます (ASLRB A14.2)',
  'game.sniper.otherChooses': '{side}のスナイパーが{what}を選びます。',
  'game.sniper.attackTag': '攻撃',
  'game.sniper.attacksHex': 'スナイパーが{hex}を攻撃: 等距離で最もTEMが低いヘクス (ASLRB A14.21)',
  'game.sniper.chooseHex':
    '{what}を選んでください: 緑のヘクスか、その「◎ 攻撃」ハンドルをクリックします。',
  'game.sniper.levelTag': 'レベル{level}',
  'game.sniper.groundTag': '地上',
  'game.sniper.attack': '{target}を攻撃 (ASLRB A14.2)',
  'game.sniper.randomTag': 'ランダム選択',
  'game.sniper.randomHint':
    'Location内の適格な目標ごとにdrを振り、最も高いものが攻撃されます。同値ならすべて攻撃されます (ASLRB A.9, A14.2)',
  'game.sniper.tiedTakes':
    '{target}がスナイパーdrを受け、他はそれぞれ新たなdrを受けます (ASLRB A14.2)',
  'game.sniper.choose': '{what}を選んでください。',
  'game.sniper.forfeitOrder': '有効なdrを放棄して再配置',
  'game.sniper.forfeitPinned':
    'Pinned: このスナイパーはこのプレイヤーターンのこれ以降の攻撃と再配置をすべて放棄します (ASLRB A14.31)。pinが解ければこの指示が再び適用されます',
  'game.sniper.forfeitOn':
    'オン。放棄ウィンドウがあなたに問われない場合の常備指示です(「毎回確認する」にすると問われます)。オン: 有効なスナイパーdr (1または2) を放棄して駒を再配置します。オフ: 有効なスナイパーdrで攻撃します (ASLRB A14.2)',
  'game.sniper.forfeitOff':
    'オフ。放棄ウィンドウがあなたに問われない場合の常備指示です(「毎回確認する」にすると問われます)。オン: 有効なスナイパーdr (1または2) を放棄して駒を再配置します。オフ: 有効なスナイパーdrで攻撃します (ASLRB A14.2)',
  'game.sniper.revealOrder': '代替目標のために陣地を公開',
  'game.sniper.revealNone':
    '公開してTEMを加えられる隠匿陣地(塹壕、トーチカ、要塞化建物Location)を持っていません (ASLRB A14.21, A12.33)',
  'game.sniper.revealOn':
    'オン。公開ウィンドウがあなたに問われない場合の常備指示です。オン: このスナイパーが等距離のヘクスを比較するとき、その中にあるあなたの隠匿陣地はすべて公開され、そのTEMが含まれます。オフ: 隠匿陣地は隠匿されたままで、比較には敵に見えているものが使われます (ASLRB A14.21, A12.33)',
  'game.sniper.revealOff':
    'オフ。公開ウィンドウがあなたに問われない場合の常備指示です。オン: このスナイパーが等距離のヘクスを比較するとき、その中にあるあなたの隠匿陣地はすべて公開され、そのTEMが含まれます。オフ: 隠匿陣地は隠匿されたままで、比較には敵に見えているものが使われます (ASLRB A14.21, A12.33)',
  'game.sniper.checkOrder': '適格な全ユニットでスナイパーチェック',
  'game.sniper.checkOn':
    'オン。未回答のスナイパーチェックに対する常備指示です: このスナイパーの有効な攻撃のたびにチェックが問われます。オン: 目標Location内の適格な全ユニットがチェックを行います(それぞれTIになります)。オフ: チェックは行いません (ASLRB A14.4)',
  'game.sniper.checkOff':
    'オフ。未回答のスナイパーチェックに対する常備指示です: このスナイパーの有効な攻撃のたびにチェックが問われます。オン: 目標Location内の適格な全ユニットがチェックを行います(それぞれTIになります)。オフ: チェックは行いません (ASLRB A14.4)',
  'game.demolition.drmMotion': '+2 Motion',
  'game.demolition.drmCx': '+1 CXの投擲者',
  'game.demolition.drmCe': '+1 CE',
  'game.demolition.drmHullFront': '+1 車体正面',
  'game.demolition.drmRearOwnHex': '-1 後面 (同じヘクスから)',
  'game.demolition.drmHullRear': '-1 車体後面',
  'game.demolition.drmImmobile': '-2 移動不能',
  'game.demolition.pillboxIn': '{hex}のトーチカ',
  'game.demolition.hexLevel': '{hex} レベル{level}',
  'game.demolition.ownSpared':
    '2レベル以上上にある彼自身のLocationは攻撃されません (ASLRB A23.6 EXC)',
  'game.demolition.ownAttacked':
    'その後、彼自身のLocation {location}も+3でそこの全ユニットが攻撃されます (ASLRB A23.6)',
  'game.demolition.ownAttackedAfph':
    'その後、彼自身のLocation {location}も+3 +1でそこの全ユニットが攻撃されます (ASLRB A23.6)',
  'game.demolition.throws':
    '{name}が投擲 (X# {x}: 最初の攻撃でオリジナルDR ≥ {x}なら故障して攻撃なし; ASLRB A23.4): {own}。30 FP、指揮も障害もなし (A23.1)。SWの使用で、このプレイヤーターンに1回だけのFT/DC (A22.3)',
  'game.demolition.unitWhy': '{unit}: {why}',
  'game.demolition.throwerX': '{unit} X# {x}',
  'game.demolition.throwerXPosition': '{unit} X# {x}、位置DR {position}',
  'game.demolition.chooseThrower': 'マップ上で投擲者を選んでください: {throwers}。',
  'game.demolition.thenOwn':
    'その後、2レベル以上上でない限り、投擲者自身のLocationも+3でそこの全ユニットが攻撃されます (ASLRB A23.6)',
  'game.demolition.thenOwnAfph':
    'その後、2レベル以上上でない限り、投擲者自身のLocationも+3 +1でそこの全ユニットが攻撃されます (ASLRB A23.6)',
  'game.demolition.throw': 'DCを投擲',
  'game.demolition.plainLead':
    '{location}に30 FP列、+2とそのTEMで、そこの全敵ユニットを攻撃。そこにいるAFVは事前指定しない限り損害を受けません (Q&A A23.6)。',
  'game.demolition.plainLeadAfph':
    '{location}に30 FP列、+2 +1 (AFPh, ASLRB A23.62) とそのTEMで、そこの全敵ユニットを攻撃。そこにいるAFVは事前指定しない限り損害を受けません (Q&A A23.6)。',
  'game.demolition.plainLeadMoving':
    '{location}に30 FP列、+2とそのTEMで、そこで移動中の全敵ユニットを攻撃 (A8.1)。そこにいるAFVは事前指定しない限り損害を受けません (Q&A A23.6)。',
  'game.demolition.plainLeadAfphMoving':
    '{location}に30 FP列、+2 +1 (AFPh, ASLRB A23.62) とそのTEMで、そこで移動中の全敵ユニットを攻撃 (A8.1)。そこにいるAFVは事前指定しない限り損害を受けません (Q&A A23.6)。',
  'game.demolition.throwAt': '{vehicle}にDCを投擲',
  'game.demolition.afvLead':
    'AFVを事前指定: 位置DR {position}: ≤ 5なら上面AF、6–8ならAFに対し、TK {tk}でTo Kill DR (後面+1)。9–11ならVulnerableなcrewに新たなDR。≥ 12ならそこの他の非装甲ユニットにArea Fire (ASLRB A23.5, C7.346)。',
  'game.demolition.afvLeadEach':
    'AFVを事前指定: 位置DR(投擲者ごとに異なり、ハンドルに表示): ≤ 5なら上面AF、6–8ならAFに対し、TK {tk}でTo Kill DR (後面+1)。9–11ならVulnerableなcrewに新たなDR。≥ 12ならそこの他の非装甲ユニットにArea Fire (ASLRB A23.5, C7.346)。',
  'game.demolition.tagNoThrow': '{unit} · 投擲不可',
  'game.demolition.tagX': '{unit} · X# {x}',
  'game.demolition.tagXPosition': '{unit} · X# {x} · 位置 {drm}',
  'game.demolition.positionDr': '位置DR {position} (ASLRB A23.5, C7.346)。',
  'game.demolition.setWords1':
    'このLocationで全MFをHazardous Movementとして消費します(攻撃に-2、FFMO/FFNAMなし)。Assault Moveにはなりません。それに対するDefensive First Fireの後、それまでに混乱もpinもされていなければ、dr ≤ US# (squad 3、HSまたはcrew 2、SMC 1) で設置されます。',
  'game.demolition.setWords2':
    '以降のプレイヤーターンに、このユニット単独で、LOS内の2–6ヘクス離れた位置から起爆できます (ASLRB A23.7, A4.62, A1.6)',
  'game.demolition.setsDc': '{unit}がDCを設置します (dr ≤ {need})。',
  'game.demolition.setterNeed': '{unit} dr ≤ {need}',
  'game.demolition.chooseSetters': 'マップ上で選んでください: 設置者 ({setters})。',
  'game.demolition.chooseSettersLeader':
    'マップ上で選んでください: 設置者 ({setters})、次にleaderが補助するかどうか(彼も全MFを消費し、修正がdrを助けます)。',
  'game.demolition.chooseSetterLeader':
    'マップ上で選んでください: {unit} (dr ≤ {need})、次にleaderが補助するかどうか(彼も全MFを消費し、修正がdrを助けます)。',
  'game.demolition.set': 'DCを設置 (全MF、Hazardous Movement)',
  'game.demolition.tagNo': '{unit} · 不可',
  'game.demolition.tagNeed': '{unit} · dr ≤ {need}',
  'game.demolition.setterHint': '{unit}がDCを設置: dr ≤ {need} (US#)。',
  'game.demolition.tagAssists': '{unit}が補助 ({drm}): dr ≤ {need}',
  'game.demolition.assistHint':
    '{leader}が補助: 彼の{drm}がdrを修正するので、{setter}はdr ≤ {need}で設置します。彼もそこで全MFをHazardous Movementとして消費し、起爆者にはなりません (ASLRB A23.7, A10.7; Q&A A23.7)',
  'game.demolition.tagNoLeader': 'leaderなし: dr ≤ {need}',
  'game.demolition.setsAlone': '{unit}が単独で設置: dr ≤ {need} (US#)',
  'game.demolition.detonate': '設置DCを起爆',
  'game.demolition.detonatorNtc': '{unit}: NTC {need}',
  'game.demolition.ntc': 'NTC',
  'game.demolition.ntcMorale': 'NTC、DR ≤ {need} (士気{morale})',
  'game.demolition.ntcMoraleLeader': 'NTC、DR ≤ {need} (士気{morale}、指揮{drm})',
  'game.demolition.itsDetonator': 'その起爆者',
  'game.demolition.detonatorTakes':
    '{who}が{ntc}を受けます。成否にかかわらず、それは彼のSW使用であり、このプレイヤーターンに1回だけのFT/DCです。',
  'game.demolition.detonatePassed':
    '成功すれば、設置DCは{location}の敵ユニットを36+列(隠蔽なら16列)で-3、TEMなしで攻撃します。DR + そこの敵ユニット1つにつき1 ≥ {x}で故障。Final KIAで建物Locationは瓦礫になります。Defensive First Fireでは12 Residual FPを残します (ASLRB A23.7, A23.71; Q&A A23.7)',
  'game.demolition.cardBase':
    'IFTで36 FP、-3、TEMなし(隠蔽には16列)。回収不可。設置DCの除去で取り除かれます (ASLRB A23.71, A23.72, B24.75)',
  'game.demolition.cardEnemy': '敵の設置DC: LOS内の2–6ヘクス離れた敵ユニットがNTCで起爆します',
  'game.demolition.cardHidden': '捜索されるか起爆されるまで敵には隠匿 (ASLRB A23.72, A12.152)',
  'game.demolition.cardChoose':
    '設置DC: どのHSが起爆能力を持つか記録してください(そのヘクスを右クリック) (Q&A ASLRB A23.7)',
  'game.demolition.cardGone':
    '設置DC: 起爆できるユニットはいません。起爆者がいなくなり、その能力は移譲されません (Q&A ASLRB A23.7)',
  'game.demolition.cardDetonator': {
    other: '設置DC (ASLRB A23.7): 起爆者 {unit} ({hex}、{count}ヘクス先)',
  },
  'game.demolition.cardDetonatorNtc': {
    other: '設置DC (ASLRB A23.7): 起爆者 {unit} ({hex}、{count}ヘクス先)、NTC ≤ {need}',
  },
  'game.demolition.cardMalfunctionsTurn':
    'DR + ここの敵ユニット1つにつき1 ≥ {x}で故障 · ターン{turn}に設置',
  'game.demolition.cardMalfunctionsBefore':
    'DR + ここの敵ユニット1つにつき1 ≥ {x}で故障 · ゲーム開始前に設置',
  'game.mgRules.noLanesSk': 'スターターキットにはFire Laneはありません (ASLRB A9.22)',
  'game.mgRules.laneBox': 'Fire Lane ({mg})',
  'game.mgRules.laneHint':
    'この攻撃とともに宣言します。ダイスの後、目標を通るヘクス列(または交互ヘクス列)に沿って、目標内またはその先に配置します (ASLRB A9.22)',
  'game.mgRules.fire': '射撃',
  'game.mgRules.fireLays': { other: '{base} ({mgs}がそれぞれFire Laneを敷く)' },
  'game.mgRules.directing': '{leader}がこの攻撃を指揮しています',
  'game.mgRules.helps':
    '{helper}が{mg}の射撃を補助: FP全力。彼はこのフェイズ指揮能力を失います (A9.12)',
  'game.mgRules.helpsHint':
    'SMC 2人が同じスタックにいれば1丁のMGを全FPで射撃できます。SMC単独ではArea Fireになります ({rule})',
  'game.mgRules.fireLane': '射撃 + Fire Lane ({mg})',
  'game.mgRules.fireLaneWith': '{helper}と射撃 + Fire Lane ({mg})',
  'game.mgRules.fireWith': '{helper}と{mg}を射撃 (全FP)',
  'game.mgRules.fireWithBoth': '{holder}と{helper}で{mg}を射撃 (全FP)',
  'game.mgRules.hexGrain': 'ヘクス列',
  'game.mgRules.altLeft': '交互ヘクス列、左',
  'game.mgRules.altRight': '交互ヘクス列、右',
  'game.mgRules.placement': '{hex}への{grain}',
  'game.mgRules.chip': 'FL {id} {fp}',
  'game.mgRules.pill': 'Fire Lane {id}: {fp} FP',
  'game.mgRules.pillDrm': 'Fire Lane {id}: {fp} FP, {drm}',
  'game.mgRules.peekFp':
    'Fire Lane {id}: {hex}の{mg}から{fp} FP。ヘクスのResidual FPの後に攻撃 (A9.222)',
  'game.mgRules.peekFpCounter':
    'Fire Lane {id}: {hex}の{mg}から{fp} FP。ヘクスのResidual FPの後に攻撃。その駒はここにあります (A9.222)',
  'game.mgRules.peekNone': 'Fire Lane {id}: ここではFPなし({mg}のLOSまたは通常射程外) (A9.22)',
  'game.mgRules.peekNoneCounter':
    'Fire Lane {id}: ここではFPなし({mg}のLOSまたは通常射程外)。その駒はここにあります (A9.22)',
  'game.mgRules.laneAt': 'Fire Lane {id}: {fp} FP (A9.22)',
  'game.mgRules.snap': 'Fire Lane {id}: {from}-{to}でスナップショット ({fp} FP、半減なし)',
  'game.mgRules.snapHint':
    '射線沿いに越えたヘクスサイドで: 進入したヘクスのTEM、FFNAM、FFMOなし。FPは半減されません (ASLRB A9.221)',
  'game.mgRules.inHex': 'Fire Lane {id}: {location}内 ({fp} FP)',
  'game.mgRules.inHexHint':
    '進入したLocationでのLaneの攻撃。TEM、FFNAM、FFMOあり。パスすると受けます (ASLRB A9.221, A9.222)',
  'game.mgRules.arcUp': '射撃範囲: 階段の上方向のみ (A9.21)',
  'game.mgRules.arcDown': '射撃範囲: 階段の下方向のみ (A9.21)',
  'game.mgRules.arcFixed': '射撃範囲: このフェイズは射界固定 (A9.21)',
  'game.mgRules.assemble': '{name}を組み立て (A9.8)',
  'game.mgRules.dismantle': '{name}を分解 (A9.8)',
  'game.mgRules.assembleHint': '組み立て直す: このフェイズのROFすべてを使うSWの使用 (ASLRB A9.8)',
  'game.mgRules.dismantleHint':
    'PPは半分(76-82mm迫撃砲は5 PPのSW)。再組み立てまで射撃できませんが、ドイツ軍のMMG/HMGはLMGとして射撃できます。このフェイズのSWの使用 (ASLRB A9.8)',
  'game.mgRules.malfunction': '{name}を故障させる (A9.73)',
  'game.mgRules.malfunctionHint':
    '射撃する代わりに: 故障面に裏返し、他と同様に修理します (ASLRB A9.73)',
  'game.humanWave.open': '人海突撃…',
  'game.humanWave.openHint':
    'マップ上で人海突撃を編成します: 自軍ヘクスをクリックしてユニットをチェックし、次に目指す敵ヘクス、最後にHW方向駒を選びます (ASLRB A25.23, A25.231)',
  'game.humanWave.noneNow': '今は人海突撃を宣言できません (ASLRB A25.23)',
  'game.humanWave.pickTarget': '人海突撃が目指す敵ヘクスをクリックしてください (ASLRB A25.23)',
  'game.humanWave.pickGrain':
    'ヘクス列を選んでください: マップ上のHW方向駒のいずれかをクリックします (ASLRB A25.231)',
  'game.humanWave.declare': { other: '人海突撃を宣言 (MMC {mmc}個、{count}ヘクス)' },
  'game.humanWave.declareHint':
    '{hex}へ: チェックしたユニットはすべて、このプレイヤーターンの間8 MF、士気+1、LaxでHW方向に沿ってインパルスごとに移動し、pin、PAATC、Heat of Battleは免除されます (ASLRB A25.23-A25.234)',
  'game.humanWave.mustEnter':
    '{unit}は判明している敵ユニットのいるLocationに進入しなければなりません (ASLRB A25.233)',
  'game.humanWave.mayNotEnter':
    '{unit}はこのインパルスに{hex}へ進入できません: 前方Locationか、敵ユニットのいる側方Locationのみです (ASLRB A25.2311)',
  'game.humanWave.forwardTo': '前方へ',
  'game.humanWave.sideTo': '側方へ',
  'game.humanWave.upDownTo': '上下へ',
  'game.humanWave.beneathWire': '鉄条網の下へ',
  'game.humanWave.outOfEntrenchment': '塹壕から出る',
  'game.humanWave.beneathEntrenchment': '塹壕の中へ',
  'game.humanWave.optionWire': '{unit}: {option} (退出dr)',
  'game.humanWave.optionWireOnly': '{unit}: {option} (退出dr) (唯一の選択肢)',
  'game.humanWave.optionCost': '{unit}: {option} · {cost} MF',
  'game.humanWave.optionCostOnly': '{unit}: {option} · {cost} MF (唯一の選択肢)',
  'game.humanWave.forcedHint': '判明している敵ユニットへ強制 (ASLRB A25.233)',
  'game.humanWave.wireHint':
    '自身の鉄条網退出dr: それによるMFが最大ならインパルスのMFになります (ASLRB B26.4, A25.232)',
  'game.humanWave.optionHint': 'このインパルスでの唯一の行動 (ASLRB A25.232)',
  'game.humanWave.stays': '{unit}: このインパルスは留まる',
  'game.humanWave.drop': '{unit}: {sw}を捨てる',
  'game.humanWave.dropHint': 'SWを捨てるのにMFは不要: どのインパルス中でも可能です (ASLRB D14.31)',
  'game.humanWave.fireHere': '今この人海突撃Locationを射撃',
  'game.humanWave.turnTo': '先に{hex}へ。離れたLocationはその後に再び回ってきます (ASLRB D14.32)',
  'game.humanWave.inTurnHint':
    '{hex}は順番に回ってきます: すでに離れた、または戻ったLocationには再び移りません (ASLRB D14.32)',
  'game.humanWave.inTurn': '{hex}は順番に回ってきます (ASLRB D14.32)',
  'game.humanWave.impulseOverTitle': '人海突撃インパルス{impulse}終了: Defensive First Fire?',
  'game.humanWave.panelTitle': '人海突撃 — インパルス{impulse}',
  'game.humanWave.panelText1':
    '{hex}へ向かう相手の人海突撃: 各HWユニットはインパルスごとに1つの行動をします。',
  'game.humanWave.panelText2':
    '各インパルスの終わりに、HWユニットがいる各Locationごとに、1つずつ射撃できます (ASLRB A25.23, D14.32)。',
  'game.humanWave.callout': '人海突撃インパルス{impulse}終了 · {at}へFirst Fire',
  'game.humanWave.cardActive':
    '人海突撃: インパルスごとに8 MF、士気+1、油断状態。pin、PAATC、Heat of Battleなし (ASLRB A25.23)',
  'game.humanWave.cardTurn':
    'このプレイヤーターンは人海突撃: 混乱していなければ士気+1、油断状態 (ASLRB A25.23)',
  'game.humanWave.cardRange':
    '射程駒: HWヘクス列からさらに遠いヘクスには進入できません (ASLRB A25.2321)',
  'game.movementEntries.minimumMove': {
    other: '{hex}へ最小移動 ({cost} MF): {units}はpinnedかつCXになります (A4.134)',
  },
  'game.movementEntries.moveInto': '{hex}へ移動',
  'game.movementEntries.moveIntoMf': '{hex}へ移動 · {cost} MF',
  'game.movementEntries.moveIntoMp': '{hex}へ移動 · {cost} MP',
  'game.movementEntries.moveIntoHint': '{movers}が{hex}へ進みます(ヘクスをクリックしても同じです)',
  'game.movementEntries.notEnoughMf': 'MFが不足: 2倍コスト {cost} (A4.15)',
  'game.movementEntries.shellholeOg': '{hex}へ移動 (Open Groundとして)',
  'game.movementEntries.shellholeOgCost': '{hex}へ移動 (Open Groundとして) · {cost} MF',
  'game.movementEntries.shellholeOgHint':
    '砲弾孔のコストではなくOpen Groundのコストで進入します: このMPhの残りの間そのヘクスでは砲弾孔のTEMはなく、pinされるまでFFMOが適用されます (B2.4, B1.13)',
  'game.movementEntries.ntc': 'NTC',
  'game.movementEntries.ntcDrm': 'NTC {drm}',
  'game.movementEntries.ntcDrmTerms': 'NTC {drm} {terms}',
  'game.movementEntries.overrun': '{smc}を蹂躙 ({ntc}; {cost} MF)',
  'game.movementEntries.overrunLeader': '{title}: leaderがNTCを受ける (全員免除)',
  'game.movementEntries.overrunLeaderHint':
    '同行するすべてのMMCについてleaderが1回NTCを受けます。失敗すると、このフェイズ誰も再び移動・行動できません (A4.15, A10.1)',
  'game.movementEntries.overrunEach': '{title}: 各squadがそれぞれNTCを受ける',
  'game.movementEntries.overrunEachHint':
    '各MMCがleaderのDRMを加えてそれぞれNTCを受けます。失敗したものはフェイズの残りの間その場に留まります (A4.15, A10.7)',
  'game.movementEntries.overrunHint':
    'まずNTC。成功すれば2倍コストで進入。SMCは逃れることができ、留まればただちにCCになります (A4.15, A4.151, A4.152)',
  'game.movementEntries.doubleTime': '今すぐDouble Time (+1 MF、CX)',
  'game.movementEntries.doubleTimeUnit': '今すぐDouble Time: {unit} (+1 MF、CX)',
  'game.movementEntries.dashing': '{hex}へDash中',
  'game.movementEntries.dashingRule': '{hex}へDash中 (A4.63)',
  'game.movementEntries.dash': 'Dash…',
  'game.movementEntries.dashHint':
    '道路を横切って向こう側のヘクスへ: 終点ヘクスを選んでください(2ヘクス分のコストを表示)。道路上のスタックへの非砲兵器のFirst Fireは、両端がOpen Groundでない射撃者にとってはArea Fire、砲兵器は+2 (Case J) になります (A4.63)',
  'game.movementEntries.dashNone': 'ここから道路を横切った先に終点ヘクスがありません (A4.63)',
  'game.movementEntries.dashBadge': 'Dash {cost} MF',
  'game.movementEntries.dashBadgeRoads': 'Dash {cost} MF · 道路{roads}本',
  'game.movementEntries.dashBadgeWays': 'Dash {cost} MF · 経路{roads}通り',
  'game.movementEntries.openGround':
    '{hex}はOpen Groundです: Dashの利点はそこが見えないユニットに対してのみ適用されます (A4.63, A10.531)',
  'game.movementEntries.via': '{hex}経由 · {cost} MF',
  'game.movementEntries.dashBypassLine':
    '次の一歩はDashの終点ヘクス{hex}にしか進めません (ASLRB A4.63)',
  'game.movementEntries.viaBypass': '{hex}を{along}沿いにBypass · {cost} MF',
  'game.movementEntries.stays': '{smc}は留まって戦う',
  'game.movementEntries.slips': '{smc}は逃れる (攻撃側がヘクスを選ぶ)',
  'game.movementEntries.with': '{leader}と{sw}',
  'game.movementEntries.tpbf':
    '強制TPBF (A8.312): {required}は{hex}に進入したユニットをただちに攻撃しなければなりません。それが行われるまで他のFirst Fireはできません',
  'game.describe.ammoHe': 'HE',
  'game.describe.ammoAp': 'AP',
  'game.describe.ammoHeat': 'HEAT',
  'game.describe.ammoApcr': 'APCR',
  'game.describe.ammoApds': 'APDS',
  'game.describe.ammoSmoke': 'Smoke',
  'game.describe.ammoWp': 'WP',
  'game.describe.ammoCanister': 'Canister',
  'game.describe.clearWire': '鉄条網',
  'game.describe.clearRubble': '瓦礫',
  'game.describe.clearRoadblock': '路上障害物',
  'game.describe.clearMines': '地雷原',
  'game.describe.clearSetDc': '設置DC',
  'game.describe.noEffect': '効果なし',
  'game.describe.rofCowered':
    '攻撃がCoweringし(オリジナルのゾロ目、指揮するleaderなし)、ユニットにマーカーが付いた',
  'game.describe.rofPinned': 'pinnedユニットのSWはROFを維持できない',
  'game.describe.rofFpf': 'Final Protective FireではROFは維持されない',
  'game.describe.rofAfph': 'Advancing Fire PhaseにはROFはない',
  'game.describe.rofFinal':
    'それまたは操作ユニットがSubsequent First FireまたはFPFでFinal Fire駒を付けられたため、再び射撃できない ({rule})',
  'game.describe.rofFirstFired':
    'First Fire駒が付いていたため、Final FireはROFなしの追加1射のみ (ASLRB A8.41)',
  'game.describe.gunRofIntensive': 'Intensive FireではROFは維持されない',
  'game.describe.gunRofMalfunction': 'Gunが故障した',
  'game.describe.gunRofPinned': 'pinnedのcrewのGunはROFを維持できない',
  'game.describe.gunRofArea':
    'Area Target Typeへの射撃はGunのROFをすべて使い切る(Intensive Fireはまだ可能)',
  'game.describe.sniperAttackCause': 'スナイパー攻撃, {rule}, A17.11',
  'game.describe.woundSeverity': '負傷の程度 ({cause})',
  'game.describe.manhandleRoll': '{gun}を{hex}へ人力移動',
  'game.describe.sniperAttackRule': 'スナイパー攻撃 ({rule})',
  'game.describe.modePrep': 'Prep Fire',
  'game.describe.modeFirst': 'Defensive First Fire',
  'game.describe.modeSubsequentFirst': 'Subsequent First Fire',
  'game.describe.modeFpf': 'FPF',
  'game.describe.modeFinal': 'Final Fire',
  'game.describe.modeAdvancing': 'Advancing Fire',
  'game.describe.modeBounding': 'Bounding Fire',
  'game.describe.fire': '射撃',
  'game.describe.hobHero': 'ヒーロー',
  'game.describe.hobHarden': 'Battle Hardening',
  'game.describe.hobBerserk': 'Berserk',
  'game.describe.hobSurrender': '降伏',
  'game.describe.hexsideSe': '南東',
  'game.describe.hexsideS': '南',
  'game.describe.hexsideSw': '南西',
  'game.describe.hexsideNw': '北西',
  'game.describe.hexsideN': '北',
  'game.describe.hexsideNe': '北東',
  'game.describe.stepReduced': 'ステップ減少',
  'game.describe.wounded': '負傷',
  'game.describe.forUnits': { other: '{label} (ユニット{count}個)' },
  'game.describe.hexLevel': '{hex} レベル{level}',
  'game.describe.sniperTargetSide': '{side}のスナイパー',
  'game.describe.sniperTargetEnemy': '敵スナイパー',
  'game.describe.sniperTargetStack': '「?」スタック',
  'game.describe.sniperTargetConcealed': '隠蔽ユニット {n}',
  'game.describe.sniperTargetUnseen': '未視認ユニット {n}',
  'game.describe.strengthColumn': '{column}列',
  'game.describe.strengthCowered': '{from}列、Coweringで{column}列へ',
  'game.describe.strengthCowerFinal': '、射撃者にFinal Fire駒',
  'game.describe.strengthConscript': '{unit} Conscript',
  'game.describe.strengthGreen': '{unit} Green、Good Orderのleaderの同行なし',
  'game.describe.strengthCowerOne': '1列Cowering',
  'game.describe.strengthCowerTwo': '2列Cowering',
  'game.describe.strengthCowerMany': '{shift}列Cowering',
  'game.describe.strengthCowerTwoWhy': '2列Cowering (未熟: {units})',
  'game.describe.strengthCowerManyWhy': '{shift}列Cowering (未熟: {units})',
  'game.describe.strengthCowerBelow': '{from}列、{cower}、{lowest}列未満: 効果なし',
  'game.describe.strengthCowerTo': '{from}列、{cower}で{column}列へ',
  'game.describe.fortifiedSecretNote': '+1 要塞化建物 (秘密のまま: 結果は変わらなかった)',
  'game.describe.phaseTurn': 'ターン{turn} — {side} {phase}',
  'game.describe.pbEliminated': '{hex}のトーチカは内部のすべてとともに除去: {reason}',
  'game.describe.fortRemovedMines': '{hex}の地雷原を除去: {reason}',
  'game.describe.fortRemovedDummyMines': '{hex}のダミー地雷原を除去: {reason}',
  'game.describe.fortRemoved': '{hex}の{kind}を除去: {reason}',
  'game.describe.clearanceDirected': '{units} ({director}が指揮)',
  'game.describe.clearanceStart':
    '{units}が{loc}の{what}の除去を開始: TI、CCPh終了時にDR (ASLRB {rule})',
  'game.describe.clearanceStartHazardous':
    '{units}が{loc}の{what}の除去を開始: TI、CCPh終了時にDR、Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceJoin':
    '{units}が{loc}の{what}の除去作業に参加: TI、CCPh終了時にDR (ASLRB {rule})',
  'game.describe.clearanceJoinHazardous':
    '{units}が{loc}の{what}の除去作業に参加: TI、CCPh終了時にDR、Hazardous Movement (ASLRB {rule})',
  'game.describe.clearanceNoDr': '{hex}の{what}の除去DRなし: 作業中のMMCがいません (ASLRB B24.7)',
  'game.describe.clearanceDr': '{hex}の{what}の除去DR: {dice} ≤ 2? {result} (ASLRB {rule}, B24.8)',
  'game.describe.clearanceDrCasualty':
    '{hex}の{what}の除去DR: {dice} ≤ 2? {result}。オリジナル12: 除去部隊は戦力低下 (ASLRB {rule}, B24.8)',
  'game.describe.clearanceYesTb': 'はい: Trail Break',
  'game.describe.clearanceYesRemoved': 'はい: 除去',
  'game.describe.clearanceNo': 'いいえ',
  'game.describe.clearanceNoLabor': 'いいえ。Labor {labor}',
  'game.describe.tbCleared':
    '{hex}のすべてのヘクスサイドにTrail Breakが通りました: 瓦礫とTBは除去されます (ASLRB B24.71)',
  'game.describe.tbMinefield':
    '{hex}の地雷原を通るTrail Break: そのヘクスサイドを越える進入は2倍のMF/MPで攻撃を受けず、そこを越えて出るのも攻撃を受けません (ASLRB B28.61)',
  'game.describe.tbMinefieldGone': '{hex}のTrail Breakは消滅しました (ASLRB B24.74, B13.4211)',
  'game.describe.tbRubble':
    '{hex}の瓦礫を通るTrail Break: そのヘクスサイドを越える進入は瓦礫以前のコストです (ASLRB B24.71)',
  'game.describe.tbRubbleGone': '{hex}のTrail Breakは崩れた瓦礫の下に消えました (ASLRB B24.121)',
  'game.describe.roadblockTheHit': '命中',
  'game.describe.roadblockToHit': '路上障害物へのTo Hit: Final {final}、必要値{needed}',
  'game.describe.roadblockMissed': '路上障害物 {where}: {toHit}、外れ (ASLRB B29.5)',
  'game.describe.roadblockNoDr':
    '路上障害物 {where}: {toHit}、IFT DRなし: {column}列ではKIA不可能 (ASLRB A14.1) (ASLRB B29.5)',
  'game.describe.roadblockKia': '路上障害物 {where}: {toHit}、IFT DR {dr}: KIA、除去 (ASLRB B29.5)',
  'game.describe.roadblockNoKia': '路上障害物 {where}: {toHit}、IFT DR {dr}: KIAなし (ASLRB B29.5)',
  'game.describe.wireDrop':
    '{unit}は鉄条網の下に入るため、{sw}を鉄条網の上に残します (ASLRB B26.4)',
  'game.describe.fortGrown': 'タコツボが{capacity}Sに拡張されます (ASLRB B27.12)',
  'game.describe.fireNtcPassed': '{unit}の着火NTC: DR {dr}、目標{target}: 成功 (ASLRB B25.11)',
  'game.describe.fireNtcFailed':
    '{unit}の着火NTC: DR {dr}、目標{target}: 失敗、試行なし (ASLRB B25.11)',
  'game.describe.kindle': '{unit}が{hex}への着火を試みる: DR {dice}、着火値{needed}: 火災なし',
  'game.describe.kindleFlame': '{unit}が{hex}への着火を試みる: DR {dice}、着火値{needed}: 炎',
  'game.describe.kindleDirected':
    '{unit} ({director}が指揮) が{hex}への着火を試みる: DR {dice}、着火値{needed}: 火災なし',
  'game.describe.kindleDirectedFlame':
    '{unit} ({director}が指揮) が{hex}への着火を試みる: DR {dice}、着火値{needed}: 炎',
  'game.describe.sniperEffectEliminated': '除去',
  'game.describe.sniperEffectWounded': '負傷 (A17.1)',
  'game.describe.sniperEffectBroken': '混乱、DM (A10.62)',
  'game.describe.sniperEffectReduced': '戦力低下',
  'game.describe.sniperEffectPinned': 'pinned',
  'game.describe.sniperEffectStun': 'CEのcrewがStun (D5.34)',
  'game.describe.sniperEffectStunRecall': 'CEのcrewがStunしRecall (D5.34)',
  'game.describe.sniperEffectImmobilized': 'Immobilized (A14.33)',
  'game.describe.sniperEffectCrewBroken': '固有crewが混乱 (A14.33)',
  'game.describe.sniperEffectCrewPinned': '固有crewがpinned (A14.33)',
  'game.describe.sniperEffectNone': 'それ以上の効果なし',
  'game.describe.sniperEffectDummy': 'ダミースタック、除去',
  'game.describe.sniperEffectDummies': 'ダミー、除去',
  'game.describe.sniperEffectUnseen': '目に見える効果なし: 「?」は保持 (A12.121)',
  'game.describe.sniperEffectOwnUnseen':
    '{effect}。「?」は保持され、敵には効果が見えません (A12.121)',
  'game.describe.sniperEffectCited': '{effect} (A14.3, {rules})',
  'game.describe.sniperEffectRule': '{effect} (A14.3)',
  'game.describe.sniperAttackResult':
    '{side}のスナイパー攻撃 (dr {dr}) {location}の{target}へ: {result}',
  'game.describe.sniperCheck':
    '{location}での{side}のスナイパーチェック: DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckBy':
    '{location}で{units}による{side}のスナイパーチェック (TIに): DR {dr}: {result} (A14.4)',
  'game.describe.sniperCheckEliminated': 'スナイパーは除去',
  'game.describe.sniperCheckPinned': 'スナイパーはpinned',
  'game.describe.sniperPinnedByCheck':
    '{side}のスナイパーは{by}のスナイパーチェックでpinned (A14.4): このプレイヤーターンはこれ以上の攻撃・再配置なし',
  'game.describe.sniperPinnedByAttack':
    '{side}のスナイパーは{by}のスナイパーによりpinned (A14.31): このプレイヤーターンはこれ以上の攻撃・再配置なし',
  'game.describe.sniperUnpinned': '{side}のスナイパーのpinが解除 (A14.31)',
  'game.describe.sniperPinnedForfeit':
    'SAN {total}: {side}のスナイパーはpinnedのため攻撃を放棄 (A14.31)',
  'game.describe.sniperEliminatedByCheck':
    '{side}のスナイパーは{by}のスナイパーチェックで除去: SANは{san}に (A14.4)',
  'game.describe.sniperEliminatedByCheckRemoved':
    '{side}のスナイパーは{by}のスナイパーチェックで除去: SANは{san}になり、駒は取り除かれます。以後スナイパー攻撃なし (A14.4, A14.1)',
  'game.describe.sniperEliminatedByAttack':
    '{side}のスナイパーは{by}のスナイパーにより除去: SANは{san}に (A14.4)',
  'game.describe.sniperEliminatedByAttackRemoved':
    '{side}のスナイパーは{by}のスナイパーにより除去: SANは{san}になり、駒は取り除かれます。以後スナイパー攻撃なし (A14.4, A14.1)',
  'game.describe.sniperDropped':
    'SAN {total}: {side}のスナイパー駒は取り除かれているので、発生した攻撃は行われません (A14.1)',
  'game.describe.attackFpPart': '{unit}: {base} → {fp} FP',
  'game.describe.attackFpPartWhy': '{unit}: {base} → {fp} FP ({why})',
  'game.describe.attackAreaConcealed': {
    other: '隠蔽ユニットに対してArea Fire: {fp} FP → {column}列',
  },
  'game.describe.attackAreaConcealedNoColumn': {
    other: '隠蔽ユニットに対してArea Fire: {fp} FP → 列なし',
  },
  'game.describe.attackAreaMgLong': '16ヘクス超の歩兵に対してArea Fire: {fp} FP → {column}列',
  'game.describe.attackAreaMgLongNoColumn': '16ヘクス超の歩兵に対してArea Fire: {fp} FP → 列なし',
  'game.describe.attackDetailFp': 'FP: {mods}',
  'game.describe.attackDetailAreaFp': 'Area FireのFP: {mods}',
  'game.describe.attackDetailDrm': 'DRM: {mods}',
  'game.describe.rowStrength': '火力',
  'game.describe.rowAreaFire': 'Area Fire',
  'game.describe.rowRoll': 'ロール',
  'game.describe.rowDrmAll': 'DRM、全体',
  'game.describe.rowDirected': '指揮',
  'game.describe.rowMol': 'MOL',
  'game.describe.rowResult': '結果',
  'game.describe.rowStrengthValue': '{fp} FP → {strength}',
  'game.describe.rowDr': 'DR {dr}',
  'game.describe.rowDrmNone': 'なし',
  'game.describe.rowAreaConcealed': { other: '隠蔽ユニットに対して: {fp} FP → {column}列' },
  'game.describe.rowAreaConcealedNoColumn': { other: '隠蔽ユニットに対して: {fp} FP → 列なし' },
  'game.describe.rowAreaMgLong':
    '16ヘクス超の歩兵に対して ({rule}): {fp} FP → {column}列',
  'game.describe.rowAreaMgLongNoColumn':
    '16ヘクス超の歩兵に対して ({rule}): {fp} FP → 列なし',
  'game.describe.setDcTitle': '設置DC → {where}',
  'game.describe.setDcText':
    '設置DCが{where}で起爆: {fp} FP → {strength}{area}、DR {dr}、DRM {drm} (TEMなし; ASLRB A23.71)',
  'game.describe.thrownDcTitle': '{thrower} → {hex} · 投擲DC',
  'game.describe.thrownDcTitleOwn': '{thrower} → 投擲者のLocation {hex} · 投擲DC',
  'game.describe.thrownDcText':
    '投擲DC ({thrower}) {hex}へ: {fp} FP → {strength}{area}、DR {dr}、DRM {drm}',
  'game.describe.thrownDcTextOwn':
    '投擲DC ({thrower}) 投擲者のLocation {hex}へ: {fp} FP → {strength}{area}、DR {dr}、DRM {drm}',
  'game.describe.attackTitle': '{firers} → {hex} · {kind}',
  'game.describe.residualFp': 'Residual FP',
  'game.describe.attackWithMol': 'MOLによる{mode}',
  'game.describe.attackSnapShot': '{kind} (スナップショット)',
  'game.describe.attackSpraying': '{kind} (Spraying Fire)',
  'game.describe.attackSnapShotAt': '{kind} ({hexes}へスナップショット)',
  'game.describe.molThrowsAt': '{unit}が{target}へ投擲',
  'game.describe.molRollToKill': 'DR {dr}: MOLのTo Kill DR',
  'game.describe.molText':
    '{hex}の{target}へMOLによる{mode}: DR {dr}がTo Kill DR。IFT攻撃なし、そのLocationに他の非装甲ユニットなし (ASLRB A22.612)',
  'game.describe.molThrows': '{unit}が投擲: すべての修正の後に+4 FP (ASLRB A22.611)',
  'game.describe.rowFiredBy': '射撃者',
  'game.describe.firedByPair': '{first}と{second}が非適格MMCとして (ASLRB A21.13): B# -2、ROF 1減',
  'game.describe.attackPair': '{mode} ({first}と{second}が非適格MMCとして, A21.13)',
  'game.describe.attackText': '{hex}への{kind}: {fp} FP → {strength}{area}、DR {dr}、DRM {drm}',
  'game.describe.attackFlameWp': '{loc}でのWP炎DR: {dice}、着火値{needed}: 火災なし (ASLRB A24.32)',
  'game.describe.attackFlameWpFlame': '{loc}でのWP炎DR: {dice}、着火値{needed}: 炎 (ASLRB A24.32)',
  'game.describe.attackFlame':
    '{hex}での{source}の火災: 炎DR {dice}、着火値{needed}: 火災なし (ASLRB B25.12, B25.13)',
  'game.describe.attackFlameFlame':
    '{hex}での{source}の火災: 炎DR {dice}、着火値{needed}: 炎 (ASLRB B25.12, B25.13)',
  'game.describe.fireFlame': '{loc}に炎',
  'game.describe.fireFlameFrom': '{from}から{loc}に炎',
  'game.describe.fireFlameScenario': '{loc}に炎 (シナリオ)',
  'game.describe.fireFlameFromScenario': '{from}から{loc}に炎 (シナリオ)',
  'game.describe.fireBlaze':
    '{loc}で大火 — 進入不可。そこのユニットは次のRtPh終了までに退去しなければなりません。煙+3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeRubble':
    '{loc}で大火: 燃える瓦礫 — 進入不可。そこのユニットは次のRtPh終了までに退去しなければなりません。煙+3 (ASLRB B25.2, B25.4)',
  'game.describe.fireBlazeScenario':
    '{loc}で大火 (シナリオ) — 進入不可。そこのユニットは次のRtPh終了までに退去しなければなりません。煙+3 (ASLRB B25.2, B25.4)',
  'game.describe.smokeDriftCounter':
    '{loc}のSMOKE駒からSmokeが風下へ流れる: {hexes}にDispersed Smoke (+{drm}) (ASLRB A24.61)',
  'game.describe.smokeDriftBlaze':
    '{loc}の大火からSmokeが風下へ流れる: {hexes}にDispersed Smoke (+{drm}) (ASLRB A24.61)',
  'game.describe.smokeDriftWpCounter':
    '{loc}のSMOKE駒からWPが風下へ流れる: {hexes}にDispersed WP (+{drm}) (ASLRB A24.61)',
  'game.describe.smokeDriftWpBlaze':
    '{loc}の大火からWPが風下へ流れる: {hexes}にDispersed WP (+{drm}) (ASLRB A24.61)',
  'game.describe.driftGoneCounter':
    '{loc}のSMOKE駒から{hexes}へ流れた煙を除去: {why} (ASLRB A24.61)',
  'game.describe.driftGoneBlaze': '{loc}の大火から{hexes}へ流れた煙を除去: {why} (ASLRB A24.61)',
  'game.describe.driftGoneSource': '発生源がなくなった',
  'game.describe.driftGoneWind': '風向きが変わった',
  'game.describe.driftGoneDispersed': '発生源がDispersedになった: 最も遠くへ流れた駒が除去される',
  'game.describe.flameGoneOut': '{loc}の炎は消し止められた',
  'game.describe.flameGoneRubble': '{loc}の炎は瓦礫で消えた',
  'game.describe.flameGone': '{loc}の炎が消える',
  'game.describe.blazeCheckBlaze':
    '{loc}の炎の大火DR: {dice}、延焼値{needed}: 大火 (ASLRB B25.151)',
  'game.describe.blazeCheckOut':
    '{loc}の炎の大火DR: {dice}、延焼値{needed}: 炎は消える (ASLRB B25.151)',
  'game.describe.blazeCheckFlame':
    '{loc}の炎の大火DR: {dice}、延焼値{needed}: 炎のまま (ASLRB B25.151)',
  'game.describe.spreadGust': '突風: {from}の大火が風下の{to}へ延焼: 炎 (ASLRB B25.651)',
  'game.describe.spreadGustFar':
    '突風: {from}の大火が風下2ヘクス先の{to}へ延焼: 炎 (ASLRB B25.651)',
  'game.describe.spreadHeavy': '強風: {from}の大火が風下の{to}へ延焼: 炎 (ASLRB B25.63)',
  'game.describe.spread':
    '{from}から{to}への延焼: DR {dice}、延焼値{needed}: 延焼なし (ASLRB B25.6)',
  'game.describe.spreadFlame':
    '{from}から{to}への延焼: DR {dice}、延焼値{needed}: 炎 (ASLRB B25.6)',
  'game.describe.gustSelect': {
    other: '突風: {candidates}からランダム選択: {chosen}が2ヘクス延焼 (ASLRB B25.651)',
  },
  'game.describe.fireEliminated': '{units}は{loc}の大火で除去 (ASLRB B25.4)',
  'game.describe.fireEscapeBreak': '{unit}は大火から敗走するため自発的に混乱 (ASLRB B25.4)',
  'game.describe.fireEscapeMove': '{unit}は大火から{hex}へ移動 (ASLRB B25.4)',
  'game.describe.fireEscapeMoveInterdicted':
    '{unit}は大火から{hex}へ移動、Interdictionの対象 (ASLRB B25.4)',
  'game.describe.fireEscapeStay': '{unit}は大火に留まる (ASLRB B25.4)',
  'game.describe.extinguishOut':
    '{units}が{loc}の炎を消火 (TI): 除去DR {dice}: 炎は消えた (ASLRB B24.72)',
  'game.describe.extinguishHampered':
    '{units}が{loc}の炎を消火 (TI): 除去DR {dice}: 抑制: このプレイヤーターンは大火にならない (ASLRB B24.72)',
  'game.describe.extinguishNoEffect':
    '{units}が{loc}の炎を消火 (TI): 除去DR {dice}: 効果なし (ASLRB B24.72)',
  'game.describe.extinguishLabor':
    '{units}が{loc}の炎を消火 (TI): 除去DR {dice}: 効果なし。次回はLabor {labor} (ASLRB B24.72)',
  'game.describe.rubbleCheckCollapses':
    '{loc}の瓦礫dr: {dr}、{kia}KIAに対し: 建物は倒壊 (ASLRB B24.11)',
  'game.describe.rubbleCheckStands':
    '{loc}の瓦礫dr: {dr}、{kia}KIAに対し: 持ちこたえる (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneCollapses':
    '{loc}の瓦礫dr: {dr} +{drm} 石造、{kia}KIAに対し: 建物は倒壊 (ASLRB B24.11)',
  'game.describe.rubbleCheckStoneStands':
    '{loc}の瓦礫dr: {dr} +{drm} 石造、{kia}KIAに対し: 持ちこたえる (ASLRB B24.11)',
  'game.describe.rubbleWholeDown':
    '{hex}のヘクス全体倒壊dr: {dr}: ヘクス全体が崩れる (ASLRB B24.11)',
  'game.describe.rubbleWholeStands':
    '{hex}のヘクス全体倒壊dr: {dr}: 下層は持ちこたえる (ASLRB B24.11)',
  'game.describe.rubbleFromLevel': '{hex}のレベル{level}以上',
  'game.describe.rubble': '{where}は{kind}の瓦礫 {note}',
  'game.describe.rubbleBurning': '{where}は燃える{kind}の瓦礫 {note}',
  'game.describe.rubbleByCollapse': '(燃える建物が倒壊, ASLRB B25.66)',
  'game.describe.rubbleByFalling': '(落下する瓦礫, ASLRB B24.121)',
  'game.describe.rubbleBySsr': '(シナリオ)',
  'game.describe.rubbleFallsInto':
    '{hex}からの落下瓦礫DR: 色付きダイス {colored}、白ダイス {white}: {hexside}のヘクスサイドを越えて{to}へ落ちる (ASLRB B24.12)',
  'game.describe.rubbleFallsOff':
    '{hex}からの落下瓦礫DR: 色付きダイス {colored}、白ダイス {white}: {hexside}のヘクスサイドを越えてマップ外へ落ちる (ASLRB B24.12)',
  'game.describe.rubbleStays':
    '{hex}からの落下瓦礫DR: 色付きダイス {colored}、白ダイス {white}: その場に留まる (ASLRB B24.12)',
  'game.describe.rubbleCrushed': '{units}は{hex}の落下瓦礫に押し潰された (ASLRB B24.11, B24.121)',
  'game.describe.rubbleBuried': '{units}は{hex}の瓦礫に埋もれた (ASLRB B24.11, B24.121)',
  'game.describe.rubbleCollapse': '倒壊: {chosen} ({candidates}からランダム選択) (ASLRB B25.66)',
  'game.describe.fireLaneHexGrain': 'ヘクス列',
  'game.describe.fireLaneAltGrainLeft': '左の交互ヘクス列',
  'game.describe.fireLaneAltGrainRight': '右の交互ヘクス列',
  'game.describe.fireLaneFpIn': '{hex}に{fp} FP',
  'game.describe.fireLanePlaced':
    'Fire Lane {lane} ({mg}) を{grain}に沿って{end}まで配置: {locations} (A9.22)',
  'game.describe.fireLanePlacedGaps':
    'Fire Lane {lane} ({mg}) を{grain}に沿って{end}まで配置: {locations}。{gaps}はLOSまたは射程外 (A9.22)',
  'game.describe.fireLaneCancelled': 'Fire Lane {lane}を取り消し: {reason} (A9.223)',
  'game.describe.fireLaneNone': '{mg}からのFire Laneなし: {reason}',
  'game.describe.fireLaneMalfunction': 'Fire Lane {lane}で{mg}が故障 (オリジナルDR {dr}, A9.223)',
  'game.describe.swMalfunctioned': '{unit}が{sw}を意図的に故障させる (A9.73)',
  'game.describe.swDestroyed': '{unit}が{sw}を破壊 (A9.73)',
  'game.describe.swDestroyedMa': '{unit}が主武装を破壊 (A9.73)',
  'game.describe.dmDismantled': '{unit}が{sw}を分解 (A9.8)',
  'game.describe.dmReassembled': '{unit}が{sw}を再組み立て (A9.8)',
  'game.describe.wreckBurning':
    '{vehicle}が炎上: Final To Kill DR {dr}はFinal TK# {limit}の半分以下 (C7.6)',
  'game.describe.wreckBurningFt': '{vehicle}が炎上: FTの撃破DR {dr}はTK# {limit}未満 (C7.6)',
  'game.describe.wreckBurningFt2': '{vehicle}が炎上: FTのオリジナルTo Kill DRが2 (C7.344)',
  'game.describe.wreckBurningMol': '{vehicle}が炎上: MOLの撃破DR {dr}はTK# {limit}未満 (A22.612)',
  'game.describe.wreckBurningArea':
    '{vehicle}が炎上: Final DR {dr}はK/# DR {limit}の半分以下 (C1.55)',
  'game.describe.wreckBurningCc': '{vehicle}が炎上: CC DR {dr}はCCV {limit}の半分以下 (A11.5)',
  'game.describe.wreckBurningCcUnlikely': '{vehicle}が炎上: オリジナル2の後にダイスで1 (A11.501)',
  'game.describe.wreckBurningMines': '{vehicle}が炎上: 4KIAの対戦車地雷攻撃 (B28.52)',
  'game.describe.wreckBurningVehicleLine':
    '{vehicle}が炎上: Final DR {dr}は撃破値{limit}の半分以下 (A7.308)',
  'game.describe.wreckBurningVehicleLineUnlikely': '{vehicle}が炎上: Unlikely Kill drで1 (A7.309)',
  'game.describe.passengersBoarded': '{units}が{vehicle}に乗車 (D6.4)',
  'game.describe.gunLimbered':
    '{unit}が{gun}を牽引準備: どちらもこのプレイヤーターンはもう射撃しません (C10.2)',
  'game.describe.gunUnlimbered':
    '{unit}が{gun}を射撃準備: どちらもこのプレイヤーターンはもう射撃しません (C10.2)',
  'game.describe.gunLimberedMany':
    '{unit}が{gun}を牽引準備: Gunも彼らもこのプレイヤーターンはもう射撃しません (C10.2, C10.111)',
  'game.describe.gunUnlimberedMany':
    '{unit}が{gun}を射撃準備: Gunも彼らもこのプレイヤーターンはもう射撃しません (C10.2, C10.111)',
  'game.describe.towHooked': '{vehicle}が{gun} ({crew}) を連結。全員TI (C10.11)',
  'game.describe.towHookedLoad': '{vehicle}が{gun}を連結し{crew}を乗せる。全員TI (C10.11)',
  'game.describe.towHookFailed':
    '{vehicle}は{gun}を連結できない: {crew}はもはやその隣でpinされずGood Orderではない (D5.43)',
  'game.describe.towHookFailedMany':
    '{vehicle}は{gun}を連結できない: {crew}はもはや全員がその隣でpinされずGood Orderではない (D5.43)',
  'game.describe.towUnhooked': '{vehicle}が{gun}を切り離し、{crew}が引き受ける (C10.12)',
  'game.describe.towUnhookedMany':
    '{vehicle}が{gun}を切り離し、{crew}が引き受ける (C10.12, C10.111)',
  'game.describe.towUnhookFailed':
    '{vehicle}は{gun}を切り離せない: {crew}はもはや引き受けられる状態ではない (D5.43)',
  'game.describe.towUnhookFailedMany':
    '{vehicle}は{gun}を切り離せない: {crew}はもはや全員が引き受けられる状態ではない (D5.43)',
  'game.describe.porteeLoaded': '{crew}が{gun}を{vehicle}に積載 (portee) (C10.51)',
  'game.describe.porteeUnloaded': '{crew}が{gun}を{vehicle}から降ろす (C10.51)',
  'game.describe.porteeFailed': '{crew}は{gun}の積み降ろしに失敗: MPh中にpinまたは混乱 (C10.51)',
  'game.describe.vehicleAbandoned': '{vehicle}のcrewが車両を放棄: {crew}は徒歩に (D5.41)',
  'game.describe.vehicleAbandonedUnhook':
    '{vehicle}のcrewが{gun}を切り離して車両を放棄: {crew}は徒歩に (D5.41)',
  'game.describe.vehicleReentered': '{crew}が{vehicle}にcrewとして乗り込む (D5.42)',
  'game.describe.vehicleReenteredHook':
    '{crew}が{vehicle}にcrewとして乗り込み、{gun}を連結 (D5.42, C10.11)',
  'game.describe.vehicleReenterFailed':
    '{crew}は{vehicle}に乗り込めない: MPh中にpinまたは混乱 (D5.42)',
  'game.describe.passengersUnloaded': '{units}が{vehicle}の下に降車 (D6.5)',
  'game.describe.passengerForcedRout':
    '放棄された{vehicle}の車上で混乱した{unit}は、DM状態でその下へ敗走 (D6.1)',
  'game.describe.passengerSurvived':
    '{unit}の生存DR {dice} ≤ CS {cs}: {vehicle}の残骸の下へ脱出 (D6.9)',
  'game.describe.passengerLost':
    '{unit}の生存DR {dice} > CS {cs}: {vehicle}とともに失われる (D6.9)',
  'game.describe.passengerBurned': '{unit}は{vehicle}の炎上Wreckとともに失われる (A7.308)',
  'game.describe.passengerCc': '{unit}は{vehicle}とともに失われ、白兵戦で除去 (A11.611)',
  'game.describe.passengerNoSurvival': '{unit}は{vehicle}とともに失われる: 生存DRなし (D6.9)',
  'game.describe.vehicleLineKill':
    '★Vehicle行の{vehicle}、{column} FP: Final DR {dr} < 撃破値{kill}、除去 (A7.308)',
  'game.describe.vehicleLineBurning':
    '★Vehicle行の{vehicle}、{column} FP: Final DR {dr} ≤ 撃破値{kill}の半分、炎上Wreck (A7.308)',
  'game.describe.vehicleLineImmobilized':
    '★Vehicle行の{vehicle}、{column} FP: Final DR {dr} = 撃破値{kill}、Immobilized (A7.308)',
  'game.describe.vehicleLineNone':
    '★Vehicle行の{vehicle}、{column} FP: Final DR {dr} > 撃破値{kill}、効果なし (A7.308)',
  'game.describe.vehicleLineUnlikely': '(Unlikely Kill dr {dr}, A7.309)',
  'game.describe.unarmoredTkKill':
    '非装甲の{vehicle}に{ammo}命中: TK DR {dice} < {tk}、破壊 (D6.71)',
  'game.describe.unarmoredTkImmobilized':
    '非装甲の{vehicle}に{ammo}命中: TK DR {dice} = {tk}、Immobilized (D6.71)',
  'game.describe.unarmoredTkMiss':
    '非装甲の{vehicle}に{ammo}命中: TK DR {dice} > {tk}、効果なし (D6.71, C7.311)',
  'game.describe.unarmoredTkDud': '非装甲の{vehicle}に{ammo}命中: TK DR {dice}、不発 (C7.35)',
  'game.describe.generalCollateral':
    '{vehicle}のcrewと同乗者への一般付随攻撃: {column} FP、DR {dr}: {result} (D.8B)',
  'game.describe.specificCollateral':
    '{vehicle}のcrewと同乗者への特定付随攻撃: {column} FP、DR {dr}: {result} (D.8A)',
  'game.describe.wreckBurningRedCs': '(赤のCS#: DRに-1)',
  'game.describe.crewSurvivalYes':
    '{vehicle}のCrew Survival DR {dice} ≤ CS {cs}: crewは生存し、Hazardous Movement状態で残骸の下に (D5.6)',
  'game.describe.crewSurvivalNo':
    '{vehicle}のCrew Survival DR {dice} > CS {cs}: crewは失われる (D5.6)',
  'game.describe.crewSurvivalNone':
    '{vehicle}: 小文字のcs#なのでCrew Survival DRはありません (D5.6)',
  'game.describe.immobTcPassed':
    '{vehicle}のImmobilization TC {dice}、士気{morale}: crewは留まる (D5.5)',
  'game.describe.immobTcFailed':
    '{vehicle}のImmobilization TC {dice}、士気{morale}: crewは脱出してその下に。車両は放棄される (D5.5)',
  'game.describe.immobTcWouldHave': 'オリジナルDR 5なら破壊またはShockだった:',
  'game.describe.wreckSpreadFlame':
    '炎上中の{vehicle}から{to}へ延焼: DR {dice} ≥ {needed}、炎 (B25.6)',
  'game.describe.wreckSpreadNone':
    '炎上中の{vehicle}から{to}へは延焼しない: DR {dice} < {needed} (B25.6)',
  'game.describe.wreckSpreadHeavy': '強風: 炎上中の{vehicle}から{to}へ延焼、炎 (B25.63)',
  'game.describe.wreckSpreadGust': '突風: 炎上中の{vehicle}から{to}へ延焼、炎 (B25.651)',
  'game.describe.wreckBlazeGone': '{loc}は大火: {vehicle}の炎上Wreckは除去 (B25.14)',
  'game.describe.swAssembled': '{rule}: {unit}が{sw}を組み立てる',
  'game.describe.onceDrNmcConcealment':
    'Good Orderのleaderとスタックしていない各Good OrderのMMCがNMCを受ける',
  'game.describe.onceDrHalted':
    '{leader}と彼とスタックしている全ユニットはゲームターン{turn}の間停止: 敗走か白兵戦以外の行動不可',
  'game.describe.onceDrHaltedIn':
    '{hex}の{leader}と彼とスタックしている全ユニットはゲームターン{turn}の間停止: 敗走か白兵戦以外の行動不可',
  'game.describe.onceDrHaltedLeader':
    'leaderと彼とスタックしている全ユニットはゲームターン{turn}の間停止: 敗走か白兵戦以外の行動不可',
  'game.describe.onceDrSpent': '効果なし。drは使用済み',
  'game.describe.onceDr': '{rule}: dr {dr} (必要値 < {turn}) — {outcome}',
  'game.describe.onceDrNmcLosesConcealment':
    'NMC {unit}: DR {dr} → {final}、士気{morale} — 失敗: 隠蔽を失う',
  'game.describe.onceDrNmcFailed': 'NMC {unit}: DR {dr} → {final}、士気{morale} — 失敗 (効果なし)',
  'game.describe.onceDrNmcPassed': 'NMC {unit}: DR {dr} → {final}、士気{morale} — 成功',
  'game.describe.onceDrRallied': { other: '{rule}: {units}は{leader}の隣で自動的に回復' },
  'game.describe.leaderReliefCheck':
    '{rule}: {leader} ({unit}) は士気チェックに失敗して解任: ゲーム終了までPinned。{replacement}がターン{turn}に進入',
  'game.describe.leaderReliefMc':
    '{rule}: {leader} ({unit}) はMCに失敗して解任: ゲーム終了までPinned。{replacement}がターン{turn}に進入',
  'game.describe.edgeNorth': '北',
  'game.describe.edgeEast': '東',
  'game.describe.edgeSouth': '南',
  'game.describe.edgeWest': '西',
  'game.describe.entryAfterFireReinforcements': '増援',
  'game.describe.entryAfterFire':
    '{rule}: {firer}の最初の射撃攻撃 (ターン{firedOn}): {side}の{group}はターン{turn}に進入',
  'game.describe.entryAfterFireEdge':
    '{rule}: {firer}の最初の射撃攻撃 (ターン{firedOn}): {side}の{group}はターン{turn}に{edge}端から進入',
  'game.describe.entryAfterFireTheir':
    '{rule}: 彼らの最初の射撃攻撃 (ターン{firedOn}): {side}の{group}はターン{turn}に進入',
  'game.describe.entryAfterFireTheirEdge':
    '{rule}: 彼らの最初の射撃攻撃 (ターン{firedOn}): {side}の{group}はターン{turn}に{edge}端から進入',
  'game.describe.reinforcementAppears': '{side}の増援が登場: {hexes}に{units}',
  'game.describe.reinforcementDelayed': {
    other: '{side}の増援は登場できません: 配置できるヘクスがありません。ターン{turn}に予定',
  },
  'game.describe.reserveKept': {
    other: '{side}はユニット{count}個を控えに残しました: ターン{turn}に{edges}端から進入します',
  },
  'game.describe.reserveKeptLabel': {
    other:
      '{side}はユニット{count}個を控えに残しました ({label}): ターン{turn}に{edges}端から進入します',
  },
  'game.describe.weatherBegins': '天候DR {dr}: {sky}が始まる',
  'game.describe.weatherEnds': '天候DR {dr}: {sky}が終わる',
  'game.describe.weatherNoChange': '天候DR {dr}: 変化なし',
  'game.describe.weatherNow': '現在の天候: {weather}',
  'game.describe.noLosText': '{from}から{hex}への{kind}: {why} — {units}の射撃は無駄に終わった',
  'game.describe.noLosTextDr':
    '{from}から{hex}への{kind}: {why} — {units}の射撃は無駄に終わった (故障とROF用のDR {dr})',
  'game.describe.noLosTextDrCowers':
    '{from}から{hex}への{kind}: {why} — {units}の射撃は無駄に終わった (故障とROF用のDR {dr}、Cowering)',
  'game.describe.noLosObstructed':
    'LOSが遮られている: FTはそこを通して長射程で攻撃できません (ASLRB A22.32)',
  'game.describe.noLosBlocked': 'LOSなし ({blockers})',
  'game.describe.noDrText':
    '{hex}への{kind}: {fp} FP → {column}列、DRM {drm}: 最良のロールでも結果が出ないため、DRは振りません (ASLRB A14.1)',
  'game.describe.noDrTextNoColumn':
    '{hex}への{kind}: {fp} FP → 列なし、DRM {drm}: 最良のロールでも結果が出ないため、DRは振りません (ASLRB A14.1)',
  'game.describe.resultConcealed': '? (隠蔽): {result} (最終DR {dr})',
  'game.describe.resultCritical': '{unit}: Gunとともに除去 (クリティカルヒット)',
  'game.describe.resultLine': '{unit}: {result} (最終DR {dr})',
  'game.describe.resultLineOwn': '{unit}: {result} (最終DR {dr}: {own})',
  'game.describe.resultLineNoCheck':
    '{unit}: {result} (最終DR {dr}) — 効果なし: すでにpinnedまたは混乱 (PTCは混乱もpinもしていないユニットにのみ影響)',
  'game.describe.resultLineOwnNoCheck':
    '{unit}: {result} (最終DR {dr}: {own}) — 効果なし: すでにpinnedまたは混乱 (PTCは混乱もpinもしていないユニットにのみ影響)',
  'game.describe.resultRow': '{unit}: 最終DR {dr}',
  'game.describe.resultRowNoCheck': '効果なし (すでにpinnedまたは混乱)',
  'game.describe.dmPlaced': '{units}: DM状態に (この攻撃はNMCを与えうる)',
  'game.describe.rofKept':
    '{sw} ROF維持 (色付きdr {dr} ≤ {rof}): このフェイズにもう一度射撃できます',
  'game.describe.rofLostExceeded': '{sw}はROFを失う: 色付きdr {dr} > {rof}',
  'game.describe.rofLost': '{sw}はROFを失う: {why}',
  'game.describe.residualHalf': '{column}列の半分: {half}',
  'game.describe.residualOutside': { other: 'ヘクス外からの+{count} DRMにつき−{count}列' },
  'game.describe.residualAirBurst': { other: '+{count}列 (空中炸裂)' },
  'game.describe.residualLeft': '{hex}にResidual FP {fp}が残る',
  'game.describe.residualLeftWhy': '{hex}にResidual FP {fp}が残る ({why})',
  'game.describe.rofDeclined': '{sw}はROFを放棄: {hex}に{fp} Residual FPが残る',
  'game.describe.vehicleStatusImmobilized': '{vehicle}はImmobilized ({by})',
  'game.describe.vehicleStatusShocked': '{vehicle}はShock ({by})',
  'game.describe.vehicleStatusStunned': '{vehicle}はStun ({by})',
  'game.describe.vehicleStatusStun': '{vehicle}はSTUNしRecall ({by})',
  'game.describe.vehicleStatusBu': '{vehicle}はBU ({by})',
  'game.describe.vehicleStatusOther': '{vehicle} {status} ({by})',
  'game.describe.vehicleCheckPasses': '{vehicle}のcrewの{check} (士気{morale}): DR {dr} → 成功',
  'game.describe.vehicleCheckFails': '{vehicle}のcrewの{check} (士気{morale}): DR {dr} → 失敗',
  'game.describe.collateralAttack':
    '{target}のcrewへの付随攻撃: {column}列、DR {dr} +{drm} CE → {result}',
  'game.describe.areaHitKill': '{vehicle}はArea Target Typeで{location}に命中を受ける: 破壊',
  'game.describe.areaHitShock': '{vehicle}はArea Target Typeで{location}に命中を受ける: Shock',
  'game.describe.areaHitImmobilized':
    '{vehicle}はArea Target Typeで{location}に命中を受ける: Immobilized',
  'game.describe.areaHitNone':
    '{vehicle}はArea Target Typeで{location}に命中を受ける: AFVに効果なし',
  'game.describe.areaHitSpared': '{vehicle}はArea Target Typeで{location}に命中を受ける: {reason}',
  'game.describe.hdHullHitTrench':
    '{target}の車体に命中: 効果なし、塹壕の下でハルダウン (ASLRB B27.52, D4.2)',
  'game.describe.hdHullHitRoadblock':
    '{target}の車体に命中: 効果なし、路上障害物の陰でハルダウン (ASLRB B9.36, D4.2)',
  'game.describe.caseGImmobilized':
    '{target}: 車体命中、意図的Immobilizationの試みでImmobilized (ASLRB C5.72)',
  'game.describe.caseGTurret':
    '{target}: 砲塔命中、意図的Immobilizationの試みでは効果なし (ASLRB C5.72)',
  'game.describe.boreSightSet': '{weapon}が{loc}をBore Sighting (ASLRB C6.42)',
  'game.describe.boreSightCleared': '{weapon}: Bore Sightingを解除',
  'game.describe.bombardArea': '{side}による砲爆撃: {area}を指定、{count}ヘクス (C1.81)',
  'game.describe.bombardSpared':
    '砲爆撃: 6回のdrは{dr} (Final {finals})。列{coords}は免れ({spared}ヘクス)、{attacked}ヘクスが砲爆撃を受ける (C1.81)',
  'game.describe.bombardCheck': '砲爆撃NMC: {hex}の{what}、DR {dr}、士気{ml}: {outcome} (C1.82)',
  'game.describe.bombardWhat.building': '建物',
  'game.describe.bombardWhat.pillbox': 'トーチカ',
  'game.describe.bombardWhat.wire': '鉄条網',
  'game.describe.bombardWhat.roadblock': '路上障害物',
  'game.describe.bombardWhat.mines': '地雷原',
  'game.describe.bombardWhat.vehicle': '車両',
  'game.describe.bombardWhat.weapon': '兵器',
  'game.describe.bombardWhat.dummy': '「?」スタック',
  'game.describe.bombardOutcome.passed': '成功',
  'game.describe.bombardOutcome.rubbled': '瓦礫化',
  'game.describe.bombardOutcome.rubbledFrom': 'レベル{level}以上が瓦礫化',
  'game.describe.bombardOutcome.destroyed': '内部ごと破壊',
  'game.describe.bombardOutcome.eliminated': '除去',
  'game.describe.bombardOutcome.immobilized': 'Immobilized',
  'game.describe.bombardOutcome.malfunctioned': '故障',
  'game.describe.bombardDone': '砲爆撃終了: プレイ開始 (C1.8)',
  'game.describe.shellholeFfe': '{hex}に砲弾孔: 150mm以上のHE FFEのオリジナルKIA (B2.1)',
  'game.describe.shellholeBombard': '砲爆撃により{hex}に砲弾孔 (C1.823)',
  'game.describe.boreSightDone': 'Bore Sightingを記録 ({side}, ASLRB C6.42)',
  'game.describe.boreSightRevealed':
    '{weapon}は{loc}をBore Sightingしていた: Case M -2 (ASLRB C6.4)',
  'game.describe.boreSightLost': '{weapon}: Bore Sightingを喪失、{reason} (ASLRB C6.43)',
  'game.describe.hdChosenTem':
    '{vehicle}: この射撃ではハルダウンの代わりにヘクス内TEMを適用 (ASLRB B9.36, D4.2)',
  'game.describe.gunDuelVehicle':
    'Gun Duel (C2.2401): {vehicle}が{weapon}に応射。Gun Duel DRM {vDrm}対{dDrm}: {vehicle}が先に射撃',
  'game.describe.gunDuelDefender':
    'Gun Duel (C2.2401): {vehicle}が{weapon}に応射。Gun Duel DRM {vDrm}対{dDrm}: {weapon}が先に射撃',
  'game.describe.gunDuelDrOffVehicle':
    'Gun Duel (C2.2401): {vehicle}が{weapon}に応射。Gun Duel DRMは同じ{vDrm}、Final To Hit DR {vFinal}対{dFinal}: {vehicle}が先に射撃',
  'game.describe.gunDuelDrOffDefender':
    'Gun Duel (C2.2401): {vehicle}が{weapon}に応射。Gun Duel DRMは同じ{vDrm}、Final To Hit DR {vFinal}対{dFinal}: {weapon}が先に射撃',
  'game.describe.gunDuelSimultaneous':
    'Gun Duel (C2.2401): {vehicle}が{weapon}に応射。Gun Duel DRMは同じ{vDrm}、Final To Hit DRも同じ{vFinal}: 両射撃は同時',
  'game.describe.gunDuelBffDefender':
    'Gun Duel (C5.33): {weapon}が{vehicle}のBounding First Fireに応射。Gun Duel DRM {dDrm}対{vDrm}: {weapon}が先に射撃',
  'game.describe.gunDuelBffDrOffVehicle':
    'Gun Duel (C5.33): {weapon}が{vehicle}のBounding First Fireに応射。Gun Duel DRMは同じ{vDrm}、Final DR {dFinal}対{vFinal}: {vehicle}が先に射撃',
  'game.describe.gunDuelBffDrOffDefender':
    'Gun Duel (C5.33): {weapon}が{vehicle}のBounding First Fireに応射。Gun Duel DRMは同じ{vDrm}、Final DR {dFinal}対{vFinal}: {weapon}が先に射撃',
  'game.describe.gunDuelBffSimultaneous':
    'Gun Duel (C5.33): {weapon}が{vehicle}のBounding First Fireに応射。Gun Duel DRMは同じ{vDrm}、Final DRも同じ{vFinal}: 両射撃は同時',
  'game.describe.gunDuelVoidVehicle': '{vehicle}のGun Duel射撃は無効: もう射撃できません (C2.2401)',
  'game.describe.gunDuelVoidDefender': '{weapon}の射撃は無効: もう射撃できません (C2.2401)',
  'game.describe.hdChosenHullDown': '{vehicle}: この射撃ではハルダウン (ASLRB B9.36, D4.2)',
  'game.describe.rclBackblast':
    '{weapon}の後方噴射 ({zone}): そこにいる者は影響を受けません (ASLRB C12.3, C12.31)',
  'game.describe.rclBackblastTi':
    '{weapon}の後方噴射 ({zone}): {units}はプレイヤーターン終了までTI (ASLRB C12.31)',
  'game.describe.rclFlame':
    '{hex}でのRCL後方噴射: 炎DR {dice}、着火値{needed}: 火災なし (ASLRB C12.4)',
  'game.describe.rclFlameFlame':
    '{hex}でのRCL後方噴射: 炎DR {dice}、着火値{needed}: 炎 (ASLRB C12.4)',
  'game.describe.manhandleTi':
    '{units}はプレイヤーターン終了までTI: 人力移動が終了 (ASLRB C10.3, A4.8)',
  'game.describe.vehicleRecuperationShockRecovers': '{vehicle}のShock回復dr {dr}: 回復',
  'game.describe.vehicleRecuperationShockUk':
    '{vehicle}のShock回復dr {dr}: Unconfirmed Killに裏返る',
  'game.describe.vehicleRecuperationShockWreck': '{vehicle}のShock回復dr {dr}: Wreckになる',
  'game.describe.vehicleRecuperationUkRecovers': '{vehicle}のUnconfirmed Kill回復dr {dr}: 回復',
  'game.describe.vehicleRecuperationUkUk':
    '{vehicle}のUnconfirmed Kill回復dr {dr}: Unconfirmed Killに裏返る',
  'game.describe.vehicleRecuperationUkWreck': '{vehicle}のUnconfirmed Kill回復dr {dr}: Wreckになる',
  'game.describe.vehicleSmokePlaced':
    '{vehicle}の{dispenser} Smoke: DR {dr} → {hex}にDispersed Smoke',
  'game.describe.vehicleSmokeNone': '{vehicle}の{dispenser} Smoke: DR {dr} → 煙なし',
  'game.describe.vehicleMotionAttemptSucceeds':
    '{vehicle}のMotion試行: dr {dr}、LOS内の{mp} MPに対し → Motion状態に',
  'game.describe.vehicleMotionAttemptFails':
    '{vehicle}のMotion試行: dr {dr}、LOS内の{mp} MPに対し → 失敗',
  'game.describe.vehicleMoveBegin': '{vehicle}は停止状態のまま、発進せずに移動を開始',
  'game.describe.vehicleMoveOnInMotion': '{vehicle}はMotion状態で移動を続ける (発進MPなし)',
  'game.describe.vehicleMoveStart': '{vehicle}が発進 ({mp} MP)',
  'game.describe.vehicleMoveRestart': '{vehicle}が再発進 (1 MP)',
  'game.describe.vehicleMoveStop': '{vehicle}が停止',
  'game.describe.vehicleMoveStopMp': '{vehicle}が停止 (1 MP)',
  'game.describe.vehicleMoveDelay': '{vehicle}が{mp} MP待機',
  'game.describe.vehicleMoveTurn': {
    other: '{vehicle}が車体を{count}ヘクススパイン分旋回 ({mp} MP)',
  },
  'game.describe.vehicleMoveTurret': '{vehicle}が砲塔を向ける',
  'game.describe.vehicleMoveEndInMotion': '{vehicle}はMotion状態で移動を終了',
  'game.describe.vehicleMoveEnd': '{vehicle}が移動を終了',
  'game.describe.vehicleMotionTurnHull': {
    other: '{vehicle}がMotion状態で車体を{count}ヘクススパイン分旋回 (無料)',
  },
  'game.describe.vehicleMotionTurnTurret': '{vehicle}が砲塔を向ける (Motion状態)',
  'game.describe.vehicleReliabilityRuns': '{vehicle}の機械的信頼性DR {dr}: 稼働',
  'game.describe.vehicleReliabilityStalls':
    '{vehicle}の機械的信頼性DR {dr}: エンスト、{wasted} MPを浪費 (ロシア車両注記M)',
  'game.describe.vehicleReliabilityBreaksDown': '{vehicle}の機械的信頼性DR {dr}: 故障: Immobilized',
  'game.describe.ssrReinforcements': '{rule}: {side}の増援dr {dr} → {what} ×{n}がこのターンに進入',
  'game.describe.ssrReinforcementsChart': 'ターン{turn}の表: {chart}',
  'game.describe.ssrEntryOrderTurn': '{group}はターン{turn}に進入',
  'game.describe.ssrEntryOrderDr': '{rule}: {side}の進入順dr {dr} → {turns}',
  'game.describe.ssrEntryLosses': {
    other: '{rule}: {group}の損失dr {dr} → {from} ×{count}が{to}になる',
  },
  'game.describe.ssrForceChart': '{rule}: {side}の{chart} dr {dr} → {units}',
  'game.describe.ssrForceChartVp': '{rule}: {side}の{chart} dr {dr} → {units}。勝利に{vp} VP',
  'game.describe.ssrScatterSecret': '{group}は秘密',
  'game.describe.ssrScatterAt': '{group}は{hex}',
  'game.describe.ssrScatterStacks': { other: '{group} {count}スタック' },
  'game.describe.ssrScatter': '{rule}: {side}の集合ヘクスを決定: {groups} ({stacks})',
  'game.describe.ssrScatterNorth': '北',
  'game.describe.ssrScatterNortheast': '北東',
  'game.describe.ssrScatterSoutheast': '南東',
  'game.describe.ssrScatterSouth': '南',
  'game.describe.ssrScatterSouthwest': '南西',
  'game.describe.ssrScatterNorthwest': '北西',
  'game.describe.ssrScatterLanded':
    '{rule}: {label}スタック ({units}) — 色付きダイス {colored} ({direction})、白ダイス {white} → {hex}',
  'game.describe.ssrScatterLandedOff':
    '{rule}: {label}スタック ({units}) — 色付きダイス {colored} ({direction})、白ダイス {white} → {hex} (マップ外: 最も近い端のヘクスに、pinnedかつCXで)',
  'game.describe.ssrLengthSecret': '{rule}: {side}のゲームの長さ (秘密): {length}ターン',
  'game.describe.ssrLengthRecorded': '{rule}: {side}はゲームの長さを秘密裏に記録した',
  'game.describe.ssrEntryStretchReinforcements': '増援',
  'game.describe.ssrEntryStretch': '{side}の進入区間: {forces}が{label} ({from}–{to}) から進入',
  'game.describe.ssrEntryHex': '{side}の進入ヘクス: {forces}が{label}から進入',
  'game.describe.ssrLengthRevealed': '{rule}: ゲームの長さは{length}ターン — 使用する盤: {boards}',
  'game.describe.ssrLengthRevealedRemoved':
    '{rule}: ゲームの長さは{length}ターン — 使用する盤: {boards} · {side}のOBから除外: {units}',
  'game.describe.ssrReinforcementTable': '{rule}: {side}の増援表dr {dr} → {units}',
  'game.describe.ssrReinforcementTableNothing': '{rule}: {side}の増援表dr {dr} → なし',
  'game.describe.ssrEntryGroupsPick': '{group}はターン{turn}に{hex}',
  'game.describe.ssrEntryGroupsSecret': '{rule}: {side}の進入グループ (秘密): {picks}',
  'game.describe.ssrEntryGroupsPicked':
    '{rule}: {side}は進入グループ、ターン、ヘクスを秘密裏に選んだ',
  'game.describe.ssrLeaderPtcPinned':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final}、士気{morale} — このプレイヤーターンはpinned',
  'game.describe.ssrLeaderPtcPassed':
    '{rule}: 1PTC {unit}: DR {dr} {drm} → {final}、士気{morale} — 成功',
  'game.describe.fortFoxholeDug': '{side}が{hex}に1Sのタコツボを掘る (ASLRB B27.11)',
  'game.describe.fortCounter': '{kind} {hex}',
  'game.describe.fortHidden': '{kind} {hex} (隠匿)',
  'game.describe.fortRecorded': '{kind} {hex} (記録)',
  'game.describe.fortPlacedOwn': '{side}が配置: {counters} (SSR)',
  'game.describe.fortPlaced': { other: '{side}は陣地駒を{count}個配置しました (SSR)' },
  'game.describe.fortPlacedShown': {
    other: '{side}は陣地駒を{count}個配置しました (SSR): {counters}',
  },
  'game.describe.fortPlacedSecret': {
    other: '{side}は陣地駒を{count}個配置しました (SSR): {secret}個は隠匿または記録',
  },
  'game.describe.fortPlacedShownSecret': {
    other: '{side}は陣地駒を{count}個配置しました (SSR): {counters}。{secret}個は隠匿または記録',
  },
  'game.describe.pillboxKnownSmoke':
    '{hex}のトーチカ: 内部からSMOKEを配置したため、LOSのある16ヘクス以内の敵に内部が判明します (ASLRB B30.7)',
  'game.describe.pillboxKnownAttack':
    '{hex}のトーチカ: 内部から攻撃したため、LOSのある16ヘクス以内の敵に内部が判明します (ASLRB B30.7)',
  'game.describe.fortRevealedByLos': 'LOS内のGood Orderの敵ユニット',
  'game.describe.fortRevealedByTem': 'そのTEMの適用を主張したこと',
  'game.describe.fortRevealedByConcealment': '内部のユニットが隠蔽を失ったこと',
  'game.describe.fortRevealedByEntry': 'ユニットが進入したこと',
  'game.describe.fortRevealedByAttempt': 'それが阻む敵の移動',
  'game.describe.fortRevealedByAttack': 'その攻撃',
  'game.describe.fortRevealedBySearch': '捜索',
  'game.describe.fortRevealedByGrown':
    'そこに新たに掘られたタコツボが駒を置き換えたこと (ASLRB B27.12)',
  'game.describe.fortRevealedByRout':
    '敗走ユニットがInterdictionを避けてその中に入ったこと (ASLRB B27.41)',
  'game.describe.fortRevealedBySniper': '敵スナイパーの代替目標のための所有者の公開 (ASLRB A14.21)',
  'game.describe.fortRevealedByStrengthHidden':
    '結果の確認が必要な地雷原攻撃: その強度が示されます (ASLRB B28.41)',
  'game.describe.fortRevealedByStrength': 'その強度が示されたこと (ASLRB B28.41, B28.53)',
  'game.describe.fortRevealedByMineAttack':
    '進入または退出するユニットへの攻撃: 判明地雷原駒、強度は伏せたまま (ASLRB B28.1, B28.48)',
  'game.describe.fortRevealedByDummyFound':
    'ユニットが進入したこと: 地雷帯の地雷のないヘクスで、ダミーで示されます (ASLRB B28.47)',
  'game.describe.fortRevealed': '{hex}の{kind}が{how}により公開 (ASLRB A12.33)',
  'game.describe.fortDummiesExtra': {
    other: '{side}: ダミー地雷原の秘密dr {dr} — ダミー駒を{count}個追加 (ASLRB B28.47)',
  },
  'game.describe.fortDummiesNone': '{side}: ダミー地雷原の秘密dr {dr} — 追加なし (ASLRB B28.47)',
  'game.describe.fortifiedLocation': '{location}は要塞化建物Location',
  'game.describe.fortifiedBuilding': '建物{hex}は要塞化されている',
  'game.describe.fortifiedRevealedSniper':
    '{what} (+1 TEM): 敵スナイパーの代替目標のため所有者が公開 (ASLRB A14.21)',
  'game.describe.fortifiedRevealedFire': '{what} (+1 TEM): {hex}への射撃により公開',
  'game.describe.fortifiedRevealedAttempt':
    '{what} (+1 TEM): {hex}へ進入しようとしたユニットにより公開',
  'game.describe.fortifiedRevealedEntry': '{what} (+1 TEM): {hex}へ進入したユニットにより公開',
  'game.describe.checkFpf':
    '射撃者{unit}のFPF NMC: オリジナルDR {dr} → {final}、士気{vs} — {outcome}',
  'game.describe.checkLine': '{check} {unit}: DR {dr} → {final}、士気{vs} — {outcome}',
  'game.describe.checkLineReversed':
    '{check} {unit}: DR {dr} {mod} 指揮反転 → {final}、士気{vs} — {outcome}',
  'game.describe.checkRowFpf': 'FPF NMC',
  'game.describe.checkRowFpfValue': '{unit}: オリジナルDR {dr} → {final}、士気{vs}',
  'game.describe.checkRowValue': '{unit}: DR {dr} → {final}、士気{vs}',
  'game.describe.checkRowReason': '{unit} ({reason}): DR {dr} → {final}、士気{vs}',
  'game.describe.checkRowReasonReversed':
    '{unit} ({reason}): DR {dr} {mod} 指揮反転 → {final}、士気{vs}',
  'game.describe.routInterdiction': 'Interdiction',
  'game.describe.routInterdictionBy': '{units}によるInterdiction',
  'game.describe.routNoInterdictionLowCrawl': 'Interdictionなし (Low Crawl)',
  'game.describe.routNoInterdictionNotOpen': 'Interdictionなし (Open Groundではない)',
  'game.describe.routNoInterdictionEntrenched': 'Interdictionなし (塹壕の中, ASLRB B27.41)',
  'game.describe.routNoInterdictionNoEnemy': 'Interdictionなし (Interdictionできる敵がいない)',
  'game.describe.routStep': '敗走: {unit}が{hex}へ · {why}',
  'game.describe.routLowCrawl': 'Low Crawl: {unit}が{hex}へ · {why}',
  'game.describe.routRefigured': '{hex}から目的地を再決定 (ASLRB A10.51)',
  'game.describe.routRefiguredAdjacent':
    '{hex}から目的地を再決定: {hex}は{unit}に隣接 (ASLRB A10.51)',
  'game.describe.routRefiguredInView':
    '{hex}から目的地を再決定: {unit}が視界に入った (ASLRB A10.51)',
  'game.describe.swManned': '{weapon}は{unit}が操作',
  'game.describe.swCarried': '{weapon}は{unit}が携行',
  'game.describe.swLeft': '{weapon}は{hex}に残された',
  'game.describe.czLost': '下にいた最後のユニットとともに消えた',
  'game.describe.czLone': '「?」は単独では置けない (A12.1 脚注18)',
  'game.describe.czCombined': '2つの隠蔽スタックが合流した (A12.11)',
  'game.describe.czDetected': '探知でダミーが発見された (A12.15)',
  'game.describe.czMoved': 'ダミーがGood Orderの敵から丸見えの状態で移動した (A12.11)',
  'game.describe.czOpen': 'ダミーが敵のLOS内のOpen Groundにいる (A12.11)',
  'game.describe.czAttacked': 'ダミースタックが攻撃された (A12.14)',
  'game.describe.czChecks': 'ダミースタックが士気レベル7のチェックに失敗した (A12.14)',
  'game.describe.czShown': 'ダミースタックは本物のユニットを示せなかった (A12.15)',
  'game.describe.czRemoved': '「?」を除去 ({why})',
  'game.describe.pieceEliminated': '{unit}を除去 ({reason})',
  'game.describe.acqLost': '{unit}は捕捉目標駒を失う',
  'game.describe.acqLostOwnFp': '{unit}は捕捉目標駒を失う (所有者が自身のFPで射撃した, {rule})',
  'game.describe.swMalfunctions': '{weapon}が故障',
  'game.describe.swMalfunctionsFixed': '{vehicle}の{weapon}が故障',
  'game.describe.repairMa': 'MA',
  'game.describe.repairMg': 'MG',
  'game.describe.repairRepaired': '{vehicle}の{weapon}を修理 (修理dr {dr})',
  'game.describe.repairDisabled': '{vehicle}の{weapon}は恒久的に使用不能 (修理dr {dr})',
  'game.describe.repairRecalled': '{vehicle}の{weapon}は恒久的に使用不能 (Recall) (修理dr {dr})',
  'game.describe.repairNone': '{vehicle}の{weapon}は故障したまま (修理dr {dr})',
  'game.describe.repairOther': '{vehicle}の{weapon} {result} (修理dr {dr})',
  'game.describe.ccAmbushBy': '{hex}でのAmbush dr: {rolls} → {side}がAmbush',
  'game.describe.ccAmbushNone': '{hex}でのAmbush dr: {rolls} → Ambushなし',
  'game.describe.ccNoAttack': '{location}でのCC ({side}): 攻撃の宣言なし',
  'game.describe.ccTargetDrm': '{unit}に対し{drm}',
  'game.describe.ccAttack': '{location}でのCC ({side}): {odds}、DR {dr}、撃破値{kill} — {result}',
  'game.describe.ccAttackChart':
    '{location}でのCC ({side}): {odds}、DR {dr}、{chart}撃破値{kill} — {result}',
  'game.describe.ccAttackStrength':
    '{location}でのCC ({side}): {attack} 対 {defense} → {odds}、DR {dr}、撃破値{kill} — {result}',
  'game.describe.ccAttackStrengthChart':
    '{location}でのCC ({side}): {attack} 対 {defense} → {odds}、DR {dr}、{chart}撃破値{kill} — {result}',
  'game.describe.randomSelectionTie': '同値、振り直し: {rolls}',
  'game.describe.randomSelectionNext': '次: {rolls}',
  'game.describe.randomSelection': '{what}、ランダム選択 (最大dr): {rounds}',
  'game.describe.randomSelectionPicked': '{what}、ランダム選択 (最大dr): {rounds} → {picked}',
  'game.describe.interdictionEliminated': '除去',
  'game.describe.interdictionCasualty': '戦力低下',
  'game.describe.interdictionPinned': 'pinned: 敗走はここで終わる',
  'game.describe.interdictionPassed': '成功',
  'game.describe.interdiction': 'Interdiction: {unit} — NMC、DR {dr} → {outcome}',
  'game.describe.interdictionMorale':
    'Interdiction: {unit} — NMC、DR {dr}、混乱時士気{morale} → {outcome}',
  'game.describe.interdictionEntering':
    'Interdiction: {hex}に進入する{unit} — NMC、DR {dr} → {outcome}',
  'game.describe.interdictionEnteringMorale':
    'Interdiction: {hex}に進入する{unit} — NMC、DR {dr}、混乱時士気{morale} → {outcome}',
  'game.describe.entryDrEnters': '{force}: 進入dr {dr} (必要値 {need}) → このターンに進入',
  'game.describe.entryDrNotEnters': '{force}: 進入dr {dr} (必要値 {need}) → このターンは進入しない',
  'game.describe.grenadesSmokeUnseen': '見えないユニットによる{location}への発煙手榴弾: dr {dr}',
  'game.describe.grenadesWpUnseen': '見えないユニットによる{location}へのWP手榴弾: dr {dr}',
  'game.describe.grenadesSmokePlaced':
    '{unit}による{location}への発煙手榴弾: dr {dr} (必要値 ≤ {need}) → Smokeを配置',
  'game.describe.grenadesSmokeNone':
    '{unit}による{location}への発煙手榴弾: dr {dr} (必要値 ≤ {need}) → Smokeなし',
  'game.describe.grenadesWpPlaced':
    '{unit}による{location}へのWP手榴弾: dr {dr} (必要値 ≤ {need}) → WPを配置 (+1)',
  'game.describe.grenadesWpNone':
    '{unit}による{location}へのWP手榴弾: dr {dr} (必要値 ≤ {need}) → WPなし',
  'game.describe.grenadeUpSmoke':
    '追加dr {dr} (1–3で上に置ける): Smokeは{location}へ (ASLRB A24.1)',
  'game.describe.grenadeBackSmoke':
    '追加dr {dr} (1–3で上に置ける): Smokeは自分のLocation {location}へ (ASLRB A24.1)',
  'game.describe.grenadeUpWp': '追加dr {dr} (1–3で上に置ける): WPは{location}へ (ASLRB A24.1)',
  'game.describe.grenadeBackWp':
    '追加dr {dr} (1–3で上に置ける): WPは自分のLocation {location}へ (ASLRB A24.1)',
  'game.describe.woundSeverityDr': '負傷の程度dr {dr} ({cause})',
  'game.describe.woundSeveritySniper': '負傷の程度dr {dr} ({cause})',
  'game.describe.rollDr': '{label}: DR {dr}',
  'game.describe.rollDrSmall': '{label}: dr {dice}',
  'game.describe.gameOverWin': 'ゲーム終了 — {side}の勝利 ({reason})',
  'game.describe.gameOverDraw': 'ゲーム終了 — 引き分け ({reason})',
  'game.describe.replacedCommissarSub': '{unit}は{counter}になる (A25.22)',
  'game.describe.replacedCommissarCr':
    'Commissarのもとでの回復に失敗、戦力低下 (A25.222): {unit}は{counter}になる',
  'game.describe.replacedBecomes': '{unit}は{counter}になる',
  'game.describe.replacedCr': '戦力低下: {unit}は{counter}になる',
  'game.describe.replacedCommissar':
    'Commissarのもとでの回復に失敗 (A25.222): {unit}は{counter}になる',
  'game.describe.replacedRally':
    '日本軍leaderのもとでの回復に失敗 (SK4 8.1.7): {unit}は{counter}になる',
  'game.describe.deployedAsTwo': '{squad}を2つの{hs}に分割して配置',
  'game.describe.deployedAsTwoRule': '{rule}: {squad}を2つの{hs}に分割して配置',
  'game.describe.elrReplaced': 'ELR: {unit}は{counter}になる ({failedBy}差で失敗、ELR {elr})',
  'game.describe.leaderCreated': '{unit}のleader生成: dr {dr} — {leader}が生成',
  'game.describe.leaderNotCreatedWhy': '{unit}のleader生成: dr {dr} — leaderなし: {why}',
  'game.describe.leaderNotCreated': '{unit}のleader生成: dr {dr} — leaderなし',
  'game.describe.fortifiedLocations': '{side}が{locations}を要塞化 (SSR)',
  'game.describe.fortifiedLocationsSecret': {
    other: '{side}は要塞化建物Locationを{count}個秘密裏に指定しました (SSR)',
  },
  'game.describe.fortifiedBuildings': '{side}が建物{buildings}を要塞化 (SSR)',
  'game.describe.fortifiedBuildingsSecret': {
    other: '{side}は要塞化建物を{count}棟秘密裏に指定しました (SSR)',
  },
  'game.describe.wireBypassRefused':
    '{wire}に鉄条網: {units}は{hex}をBypassできません (ASLRB B26.44)。何も消費されず、移動は続きます',
  'game.describe.wireVehicleRefused':
    '{vehicle}は{hex}に鉄条網を発見: 何も消費されません。進入には鉄条網のMPとBog Checkが必要です (ASLRB B26.43)',
  'game.describe.entVehicleDitch':
    '{vehicle}は{hex}に対戦車壕を発見: どの車両も進入できません (ASLRB B27.56)。何も消費されません',
  'game.describe.entVehicleFoxhole':
    '{vehicle}は{hex}にタコツボを発見: 装甲車はそのヘクスへの進入に2 MP余計にかかります (ASLRB B27.43)。何も消費されません',
  'game.describe.entVehicleTrench':
    '{vehicle}は{hex}に塹壕を発見: 装輪車両とハーフトラックはそのヘクスに進入できません (ASLRB B27.55)。何も消費されません',
  'game.describe.fortifiedGunRefused':
    '{units}はGunを{where}へ押し込めません: 要塞化建物Locationです (ASLRB B23.93)。MFはその場で消費され、移動は終わります',
  'game.describe.fortifiedAdvanceRefused':
    '{where}はpinされていないGood Orderのsquadが守る要塞化建物Locationです: {units}はその場に留まり前進を失います (ASLRB B23.922)',
  'game.describe.fortifiedMoveRefused':
    '{where}はpinされていないGood Orderのsquadが守る要塞化建物Locationです: {units}は手前で止まり、MFはその場で消費され、移動は終わります (ASLRB B23.922)',
  'game.describe.breachDeclared':
    '{unit}が{hexside}のヘクスサイドにDCを仕掛けて突破口を開く (1 MF, ASLRB B23.9221)',
  'game.describe.breachDud': '{hexside}のヘクスサイドへの突破の試み: DCは起爆しない (DR {dr})',
  'game.describe.breachBreached':
    '{hexside}のヘクスサイドへの突破の試み: DR {dr} — {result}: ヘクスサイドに突破口が開いた',
  'game.describe.breachUnfortified':
    '{hexside}のヘクスサイドへの突破の試み: DR {dr} — {result}: 突破口なし: {hex}は要塞化建物Locationではなく、DCはArea Fireとしてのみ攻撃します (ASLRB B23.9221)',
  'game.describe.breachHolds':
    '{hexside}のヘクスサイドへの突破の試み: DR {dr} — {result}: 壁は持ちこたえた',
  'game.describe.breachOpen':
    '突破口: {hexside}のヘクスサイドが開いた: 歩兵はそこから進入できます (ASLRB B23.9221)',
  'game.describe.breachOpenHe':
    '突破口: {hexside}のヘクスサイドが開いた (HEのKIA): 歩兵はそこから進入できます (ASLRB B23.9221)',
  'game.describe.breachOpenLevel':
    '突破口: レベル{level}の{hexside}のヘクスサイドが開いた: 歩兵はそこから進入できます (ASLRB B23.9221)',
  'game.describe.breachOpenLevelHe':
    '突破口: レベル{level}の{hexside}のヘクスサイドが開いた (HEのKIA): 歩兵はそこから進入できます (ASLRB B23.9221)',
  'game.describe.routDesignates': '敗走: {unit}が{hex}を目的地に指定 (ASLRB A10.51)',
  'game.describe.routReopened':
    '敗走: {unit}は、そこで判明した敵ユニットに隣接する{hex}で敗走を終えることはできません: 残りのMFで敗走を続けなければなりません (ASLRB A10.533, A12.32, A10.51)',
  'game.describe.volBreakRange':
    '{unit}が自発的に混乱 (A10.41): {by}のLOSと通常射程内。DM、敗走可能',
  'game.describe.volBreakAdjacent': '{unit}が自発的に混乱 (A10.41): {by}にADJACENT。DM、敗走可能',
  'game.describe.volBreakByCz': '{hex}の「?」',
  'game.describe.volBreakRefused':
    '{unit}は自発的に混乱できません: {locs}のADJACENTな「?」にはユニットがおらず、ダミーのみでした。ダミーは自発的混乱を許しません (ASLRB A10.41, A12.11)。状態は変わりません',
  'game.describe.disrupted':
    '{unit}が統制喪失 (失敗差 {failedBy}、ELR {elr}。置き換えられる下位ユニットなし、A19.12): 自己回復不可、ADJACENTなGood Orderの敵に降伏します',
  'game.describe.gurkhaHandToHand':
    '{side}は{hex}の白兵戦を格闘戦で行います (グルカ、A25.43): 乱戦が続く間、両陣営とも赤のキル値を使用。武装しPINされていないグルカの歩兵への攻撃に-1 (J2.31)',
  'game.describe.notDisrupted': '{unit}は混乱のみ (失敗差 {failedBy}、ELR {elr}): {why}',
  'game.describe.surrenderRout': 'Interdictionまたは Low Crawl なしでは敗走できなかった (A20.21)',
  'game.describe.surrenderDisrupted': '統制喪失のため、敗走経路があっても降伏 (A19.12, A20.21)',
  'game.describe.surrenderEncircled': '包囲されているため、敗走経路があっても降伏 (A7.7, A20.21)',
  'game.describe.surrenderDisruptedSame': '統制喪失、Good Orderの敵と同じLocationにいる (A19.12)',
  'game.describe.surrenderFailure': '敵の隣で敗走に失敗した (A10.5, A20.21)',
  'game.describe.surrenderHeatOfBattle':
    'Heat of Battleによる降伏、同じLocationにいるものとして扱う (A15.5, A20.21)',
  'game.describe.surrender': { other: '{hex}の{units}が降伏: {why}' },
  'game.describe.hobBarred': '{result}なし: {why}',
  'game.describe.hobOriginal2':
    '{unit}の{source}でオリジナル2: Heat of Battle DR {dr} = {final}: {results} ({rules})',
  'game.describe.hobOriginal2Treated':
    '{unit}の{source}でオリジナル2: Heat of Battle DR {dr} = {final}: {results} ({from}を{to}として扱う: {why}) ({rules})',
  'game.describe.hobRow': 'Heat of Battle',
  'game.describe.hobRowValue': '{unit}: DR {dr} → {final}',
  'game.describe.hobHardensFanatic': '{unit}がBattle Hardening: Fanatic (A15.3, A10.8)',
  'game.describe.hobHardensTo': '{unit}がBattle Hardeningで{to}に (A15.3)',
  'game.describe.hobRefusesFanatic': '{unit}はFanaticへのBattle Hardeningを拒否 (A15.3)',
  'game.describe.hobRefusesTo': '{unit}は{to}へのBattle Hardeningを拒否 (A15.3)',
  'game.describe.integrityLossReduced':
    '{side}の損害集計 +{bpv} BPV ({unit}がHSに減少): Integrity Base {base}のうち{tally} (A16.1, A16.11)',
  'game.describe.integrityLossCaptured':
    '{side}の損害集計 +{bpv} BPV ({unit}が捕獲): Integrity Base {base}のうち{tally} (A16.1, A16.11)',
  'game.describe.integrityLossEliminated':
    '{side}の損害集計 +{bpv} BPV ({unit}が除去): Integrity Base {base}のうち{tally} (A16.1, A16.11)',
  'game.describe.integrityAUnit': 'あるユニット',
  'game.describe.integrityElr': 'ELR {from} → {to}',
  'game.describe.integrityElrLowered': 'ELR低下',
  'game.describe.integrityAlreadyZero': 'ELR低下 (すでに0、A16.21)',
  'game.describe.integrityUnderlined': '下線付き士気',
  'game.describe.integrityNoLoss': 'ELR低下なし',
  'game.describe.integrityCheck':
    '{side}のIntegrity Check: DR {dr} {cases} = {final}: {result} (A16.2)',
  'game.describe.integrityCheckLowered':
    '{side}のIntegrity Check: DR {dr} {cases} = {final}: {result} (A16.2, A16.21)',
  'game.describe.integrityRow': 'Integrity Check',
  'game.describe.integrityRowValue': '{side}: DR {dr} → {final}',
  'game.describe.integrityBase':
    '{side}の増援: MMC {bpv} BPVを受領。Integrity Baseが+{added}され{base}に (A16.12)',
  'game.describe.integrityBaseArmor':
    '{side}の増援: MMC {bpv} BPVと装甲を受領。Integrity Baseが+{added}され{base}に (A16.12)',
  'game.describe.regainDeclinesHardening':
    '{side}はleaderのBattle Hardening後のELR回復を試みません (A16.3)',
  'game.describe.regainDeclinesReinforcements': '{side}は増援受領時のELR回復を試みません (A16.3)',
  'game.describe.regainAttemptHardening':
    '{side}がleaderのBattle Hardening後にELR回復を試みる: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainAttemptReinforcements':
    '{side}が増援受領時にELR回復を試みる: DR {dr} = {final}: {result} (A16.3)',
  'game.describe.regainElrCleared': 'ELR {from} → {to}。Integrity Base Lossの+{cleared} DRMを解除',
  'game.describe.regainNoElrLost': '失ったELRなし',
  'game.describe.regainNoElrLostCleared':
    '失ったELRなし。Integrity Base Lossの+{cleared} DRMを解除',
  'game.describe.regainFails': '失敗',
  'game.describe.regainRow': 'ELR回復',
  'game.describe.regainRowValue': '{side}: DR {dr} → {final} (≤ 2)',
  'game.describe.hobHeroCreated':
    'Heat of Battle: {unit}がそのLocationにヒーロー (1-4-9) を生む (A15.21)',
  'game.describe.hobNoHero': 'Heat of Battle: {unit}にヒーローは生まれません (A15.21)',
  'game.describe.hobNoHeroWhy': 'Heat of Battle: {unit}にヒーローは生まれません: {why} (A15.21)',
  'game.describe.hobHeroic':
    'Heat of Battle: {unit}がヒーロー化: 回復、士気9または本来の士気、参加する攻撃に-1 (A15.21, A15.24)',
  'game.describe.hobSurrenders':
    'Heat of Battle: {unit}は混乱かつ統制喪失し、{receivers}に降伏 (A15.5, A19.12)',
  'game.describe.hobSurrenderNoOne':
    'Heat of Battle: {unit}は混乱かつ統制喪失。降伏先となるADJACENTなGood Orderの武装した敵なし (A15.5, A19.12)',
  'game.describe.berserk':
    '{unit}がBerserkに: 士気10、8 MF。最も近い既知の敵へ突撃します (A15.4, A15.43)',
  'game.describe.berserkWhy':
    '{unit}がBerserkに ({why}): 士気10、8 MF。最も近い既知の敵へ突撃します (A15.4, A15.43)',
  'game.describe.berserkTcPasses':
    '{leader}がBerserk: {unit}がBerserk TC: DR {dr} = {final} 対 {morale}: 成功、共にBerserk (A15.41)',
  'game.describe.berserkTcFails':
    '{leader}がBerserk: {unit}がBerserk TC: DR {dr} = {final} 対 {morale}: 失敗、現状のまま (A15.41)',
  'game.describe.berserkEnded': '{unit}のBerserkが解除 (A15.46)',
  'game.describe.berserkEndedWhy': '{unit}のBerserkが解除: {why} (A15.46)',
  'game.describe.chargeToEquidistant': '最も近い既知の敵 ({locs}に等距離): 所有者が1つを選ぶ',
  'game.describe.chargeToNearest': '{loc}の最も近い既知の敵',
  'game.describe.chargePicked': {
    other: 'Berserk: {units}が{target}へ突撃。等距離の目標から選択 (A15.43)',
  },
  'game.describe.chargeRetarget': {
    other: 'Berserk: {units}が以前より近い{to}へ突撃先を変更 (A15.431)',
  },
  'game.describe.charge': { other: 'Berserk: {units}が{to}へ突撃 (A15.43)' },
  'game.describe.chargeMoving': { other: 'Berserk: {units}が{to}へ突撃、移動中にBerserk (A15.43)' },
  'game.describe.chargeDropped': '{unit}が{sw}を捨てる: {why}',
  'game.describe.chargeDroppedRule': '{unit}が{sw}を捨てる (A15.431)',
  'game.describe.chargeKept': '{unit}は突撃に{sw}を保持 (A15.431)',
  'game.describe.chargeKeptNone': '{unit}は突撃にSWを保持しない (A15.431)',
  'game.describe.molCheckNone':
    '{unit}のMOLチェック: dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOLなし',
  'game.describe.molCheckNoAttack':
    '{unit}のMOLチェック: dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOLなし、攻撃なし: 失敗したHS、crew、SMCは一切攻撃できません (ASLRB A22.611)',
  'game.describe.molCheckAfvNone':
    '{unit}のMOLチェック: dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOLなし: MOLの4 FPを除いた攻撃を、そのLocationの非装甲ユニットすべてに行います (ASLRB A22.612)',
  'game.describe.molCheckFp':
    '{unit}のMOLチェック: dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOL: +4 FP',
  'game.describe.molCheckAfv':
    '{unit}のMOLチェック: dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOL: 攻撃のDRがAFVに対するTo Kill DRになります (ASLRB A22.612)',
  'game.describe.molCheckKindlingNone':
    '{unit}のMOLチェック (着火): dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOLなし: DRMなしで試行を続行 (ASLRB A22.613)',
  'game.describe.molCheckKindling':
    '{unit}のMOLチェック (着火): dr {roll} (最終1-3でMOLあり、ASLRB A22.611) → MOL: 着火DRに+2 (ASLRB A22.613)',
  'game.describe.dcThrow':
    '{thrower}が{hex}へDCを投擲 ({mode}、X# {x}): {drm}。続いて自身のLocation {from}、{ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowSpared':
    '{thrower}が{hex}へDCを投擲 ({mode}、X# {x}): {drm}。自身のLocationは攻撃されません: {reason} (ASLRB A23.6)',
  'game.describe.dcThrowVehicle':
    '{thrower}が{hex}の{vehicle}へDCを投擲 ({mode}、X# {x}): 位置DR {drm}。続いて自身のLocation {from}、{ownDrm} (ASLRB A23.6)',
  'game.describe.dcThrowVehicleSpared':
    '{thrower}が{hex}の{vehicle}へDCを投擲 ({mode}、X# {x}): 位置DR {drm}。自身のLocationは攻撃されません: {reason} (ASLRB A23.6)',
  'game.describe.dcMalfunction':
    '投擲したDCが故障: DR {dr} ≥ X# {x}。爆発せずに取り除かれ、何も攻撃されません (ASLRB A23.4)',
  'game.describe.dcMalfunctionToKill':
    '投擲したDCが故障: To Kill DR {dr} ≥ X# {x}。爆発せずに取り除かれ、何も攻撃されません (ASLRB A23.4)',
  'game.describe.dcSet':
    '{setter}が{loc}にDCを設置: 全MF ({mf}) をHazardous Movementとして使用 (ASLRB A23.7, A4.62)',
  'game.describe.dcSetAssisted':
    '{setter}が{leader}の補助で{loc}にDCを設置: 全MF ({mf}) をHazardous Movementとして使用 (ASLRB A23.7, A4.62)',
  'game.describe.dcSetDrWhy': '{unit}はdrの前に{why}でした: DCは設置されません (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledSet': 'DC設置dr: DCは設置されました (ASLRB A23.7)',
  'game.describe.dcSetDrUnrolledNotSet': 'DC設置dr: DCは設置されません (ASLRB A23.7)',
  'game.describe.dcSetDrSet': 'DC設置dr {dr} 対 US# {us}: DCは設置されました (ASLRB A23.7)',
  'game.describe.dcSetDrNotSet':
    'DC設置dr {dr} 対 US# {us}: DCは設置されず、ユニットが保持したまま (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderSet':
    'DC設置dr {dr} {drm} ({leader}) 対 US# {us}: DCは設置されました (ASLRB A23.7)',
  'game.describe.dcSetDrLeaderNotSet':
    'DC設置dr {dr} {drm} ({leader}) 対 US# {us}: DCは設置されず、ユニットが保持したまま (ASLRB A23.7)',
  'game.describe.dcSetPlaced': '{loc}の設置DC: 設置済み (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsr': '{loc}の設置DC: プレイ前に設置 (ASLRB A23.7)',
  'game.describe.dcSetPlacedHidden': '{loc}の設置DC: プレイ前に隠匿設置 (ASLRB A23.7)',
  'game.describe.dcSetPlacedDetonator': '{loc}の設置DC: 設置済み、起爆者 {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedSsrDetonator':
    '{loc}の設置DC: プレイ前に設置、起爆者 {detonator} (ASLRB A23.7)',
  'game.describe.dcSetPlacedHiddenDetonator':
    '{loc}の設置DC: プレイ前に隠匿設置、起爆者 {detonator} (ASLRB A23.7)',
  'game.describe.dcSetRemoved': '{loc}の設置DCを除去: {reason} (ASLRB A23.72)',
  'game.describe.dcSetRevealedSearch': '{loc}の隠匿された設置DCが露見 (捜索、ASLRB A23.72)',
  'game.describe.dcSetRevealedDetonation': '{loc}の隠匿された設置DCが露見 (起爆、ASLRB A23.72)',
  'game.describe.dcDetonatePassed':
    '{who}が{loc}の設置DCを起爆 ({mode}): NTC DR {dr} — 成功: 爆発します (ASLRB A23.7)',
  'game.describe.dcDetonateFailed':
    '{who}が{loc}の設置DCを起爆 ({mode}): NTC DR {dr} — 失敗: 爆発せず。この試みはSWの使用とみなされます (ASLRB A23.7)',
  'game.describe.dcDetonateVsPassed':
    '{who}が{loc}の設置DCを起爆 ({mode}): NTC DR {dr} 対 {morale} — 成功: 爆発します (ASLRB A23.7)',
  'game.describe.dcDetonateVsFailed':
    '{who}が{loc}の設置DCを起爆 ({mode}): NTC DR {dr} 対 {morale} — 失敗: 爆発せず。この試みはSWの使用とみなされます (ASLRB A23.7)',
  'game.describe.dcDetonateItsDetonator': 'その起爆者',
  'game.describe.dcSetMalfunction':
    '設置DCが故障: DR {dr} ≥ X# {x}。爆発せずに取り除かれます (ASLRB A23.7)',
  'game.describe.dcSetMalfunctionEnemies': {
    other:
      '設置DCが故障: DR {dr} +{count} (そこにいる敵歩兵ユニット) ≥ X# {x}。爆発せずに取り除かれます (ASLRB A23.7)',
  },
  'game.describe.dcSetDestroyed':
    '{loc}の設置DCのランダムSW破壊: {column}列でdr {dr}: {result}、除去 (ASLRB A9.74, A23.72)',
  'game.describe.dcSetSurvives':
    '{loc}の設置DCのランダムSW破壊: {column}列でdr {dr}: 残存 (ASLRB A9.74, A23.72)',
  'game.describe.dcDetonatorChoose':
    '設置DCの起爆者が分割: 能力を保持するHSを記録、{units} (ASLRB A23.7へのQ&A)',
  'game.describe.dcDetonatorRecorded': '設置DCの起爆者を記録: {unit} (ASLRB A23.7へのQ&A)',
  'game.describe.dcDetonatorNone':
    '設置DCに起爆者がいなくなりました: この能力は移譲されません (ASLRB A23.7へのQ&A)',
  'game.describe.molTkNegated':
    'MOLの色付きdr 6: {thrower}のTo Kill試行は無効、Collateral Attackもなし (ASLRB A22.612)',
  'game.describe.molColoured': 'MOLの色付きdr {colored}: {what} (ASLRB A22.6111)',
  'game.describe.molColouredFlame': 'MOLの色付きdr {colored}: {what}。{loc}に炎 (ASLRB A22.6111)',
  'game.describe.molColouredNoFlame':
    'MOLの色付きdr {colored}: {what}。{loc}に炎なし (白dr {white}) (ASLRB A22.6111)',
  'game.describe.molColouredNoFlameWhy':
    'MOLの色付きdr {colored}: {what}。{loc}に炎なし (白dr {white}: {why}) (ASLRB A22.6111)',
  'game.describe.molColouredVoidedBreaks': '{thrower}のFPとMOLは無効、{thrower}は混乱',
  'game.describe.molColouredVoidedBerserk': '{thrower}のFPとMOLは無効 (Berserk: 影響なし)',
  'game.describe.molColouredAlight': 'MOLが目標を炎上させる',
  'game.describe.pfCheckFires':
    '{unit}のPanzerfaustチェック: dr {roll} (最終1-3でPF発見) → PFを持ち、発射',
  'game.describe.pfCheckNone': '{unit}のPanzerfaustチェック: dr {roll} (最終1-3でPF発見) → PFなし',
  'game.describe.pfCheckPinned':
    '{unit}のPanzerfaustチェック: dr {roll} (最終1-3でPF発見) → PFなし、pinned (オリジナル6)',
  'game.describe.pfCheckReduced':
    '{unit}のPanzerfaustチェック: dr {roll} → pinned中のオリジナル6: 戦力低下 (Berserkまたはヒーロー化、ASLRB C13.31)',
  'game.describe.atmmPlaced':
    '{unit}の{vehicle}に対するATMMチェック: dr {roll} (最終1-3で設置) → CC攻撃に-3',
  'game.describe.atmmNone':
    '{unit}の{vehicle}に対するATMMチェック: dr {roll} → 位置につけた兵なし。CC攻撃はそれなしで続行',
  'game.describe.atmmPinned':
    '{unit}の{vehicle}に対するATMMチェック: dr {roll} → オリジナル6: pinned (CCV -1)、攻撃は続行',
  'game.describe.pfCheckBroken':
    '{unit}のPanzerfaustチェック: dr {roll} (最終1-3でPF発見) → PFなし、混乱 (pinned中のオリジナル6)',
  'game.describe.rowTarget': '目標',
  'game.describe.rowToHit': 'To Hit',
  'game.describe.rowDrm': 'DRM',
  'game.describe.shotNoAmmo': '{ammo}なし',
  'game.describe.shotCriticalHit': 'CRITICAL HIT',
  'game.describe.shotHit': '命中',
  'game.describe.shotMiss': '外れ',
  'game.describe.shotCaseKHit':
    '{result}。そこにいる「?」にTH {th} (Case K、ASLRB A12.13): これも命中',
  'game.describe.shotCaseKNotHit':
    '{result}。そこにいる「?」にTH {th} (Case K、ASLRB A12.13): 命中せず',
  'game.describe.shotFiredByPair': '{weapon} ({firer}と{helper}が非熟練MMCとして射撃、A21.13)',
  'game.describe.shotFiredAsLightMortar':
    '{weapon} ({firer}が単独で軽迫撃砲として射撃: Multiple ROFなし、C9.2)',
  'game.describe.shotSpottedBy': '{weapon} ({spotter}が観測、C9.3)',
  'game.describe.spotterDesignated': '{spotter}が{mortar}のSpotter (C9.3)',
  'game.describe.spotterPassed': '{spotter}が{mortar}のSpotter指定を維持 (A1.31, C9.3)',
  'game.describe.spotterLost':
    '{mortar}がSpotter{spotter}を失った ({reason}): 所有者の次のMPh開始時から新たに指定可能 (C9.3)',
  'game.describe.spotterLostEliminated': '除去',
  'game.describe.spotterLostBroken': '混乱',
  'game.describe.spotterLostCaptured': '捕獲',
  'game.describe.spotterDue': '{mortars}の新たなSpotterを指定できます (C9.3)',
  'game.describe.spotterAcqLost': '{mortar}がSpotterの得た捕捉を失う (C9.31, C6.5)',
  'game.describe.spotterBreakdown':
    '機会射撃に指定された{mortar}には観測可能なSpotterもLOS内の目標もなし: 故障判定 {dr} 対 B{b}、{result} (C9.3)',
  'game.describe.spotterBreakdownNone': '効果なし',
  'game.describe.spotterBreakdownMalf': '故障',
  'game.describe.spotterBreakdownRemoved': '除去',
  'game.describe.shotFiredByHero':
    '{weapon} ({firer}がヒーローとして射撃。敵crewが捕獲して射撃するものとして扱う、A15.23)',
  'game.describe.shot':
    '{weapon}が{target}を射撃 ({type}、射程{range}): TH {th}、DR {dr} {drm} → {final}: {result}',
  'game.describe.shotRed':
    '{weapon}が{target}を射撃 ({type}、射程{range}): TH {th} (赤)、DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensive':
    'Intensive Fire: {weapon}が{target}を射撃 ({type}、射程{range}): TH {th}、DR {dr} {drm} → {final}: {result}',
  'game.describe.shotIntensiveRed':
    'Intensive Fire: {weapon}が{target}を射撃 ({type}、射程{range}): TH {th} (赤)、DR {dr} {drm} → {final}: {result}',
  'game.describe.shotThDrm': 'TH DRM: {notes}',
  'game.describe.shotTitle': '{weapon} → {target} · To Hit',
  'game.describe.shotTitleIntensive': '{weapon} → {target} · Intensive Fire',
  'game.describe.shotRowTarget': '{type}、射程{range}',
  'game.describe.shotRowTh': 'TH {th}',
  'game.describe.shotRowThRed': 'TH {th} (赤)',
  'game.describe.shotRowResult': '最終DR {final} 対 TH {th}',
  'game.describe.rowBasicTh': 'Basic TH#',
  'game.describe.shotRowBasicTh': 'Basic TH# {basic} (C3)、Modified TH# {th} (C4)',
  'game.describe.shotRowBasicThNone': 'C4の修正なし',
  'game.describe.rowSubDr': '続くdr',
  'game.describe.shotSubDrImprobable':
    'dr {dr}: Improbable Hit (1 CH、2 砲塔、3 車体、4-6 外れ、C3.6)',
  'game.describe.shotSubDr': 'オリジナル2の後のdr {dr} (C3.7)',
  'game.describe.shotSubDrText': ' (続くdr {dr})',
  'game.describe.multipleHit':
    '{weapon}: Multiple Hits (C3.8): Effects DR {first}と{second}、射撃側はDR {n}を使用',
  'game.describe.multipleHitDeclined':
    '{weapon}: Multiple Hits (C3.8): Effects DR {first}。射撃側は2回目を振りません',
  'game.describe.multipleHitForfeited':
    '{weapon}: Multiple Hits (C3.8): ハルダウンの目標の車体への2発目は効果なし',
  'game.describe.depletionKept':
    '{ammo}のDepletion {n}、オリジナルDR {dr}: Gunは{ammo}を持ち、再び試せます',
  'game.describe.depletionLast':
    '{ammo}のDepletion {n}、オリジナルDR {dr}: Gunはこの射撃に限り{ammo}を持ち、これで使い切りました',
  'game.describe.depletionNever':
    '{ammo}のDepletion {n}、オリジナルDR {dr}: Gunは{ammo}を持っておらず、射撃していません',
  'game.describe.depletionMalf':
    '{ammo}のDepletion {n}、オリジナルDR {dr}: Gunが故障し、{ammo}を使い切りました',
  'game.describe.depletionOther': '{ammo}のDepletion {n}、オリジナルDR {dr}: {result}',
  'game.describe.smokePlaced': '{hex}にSmokeを配置 (+{hindrance} Hindrance)',
  'game.describe.smokePlacedDispersed': '{hex}にDispersed Smokeを配置 (+{hindrance} Hindrance)',
  'game.describe.smokePlacedWp': '{hex}にWPを配置 (+{hindrance} Hindrance)',
  'game.describe.smokePlacedWpDispersed': '{hex}にDispersed WPを配置 (+{hindrance} Hindrance)',
  'game.describe.wpNmc': '{location}のWP: {units}がNMC、TEMを減算 (ASLRB A24.31)',
  'game.describe.wpNmcCh':
    '{location}のWP: {units}がNMC、TEMを減算: クリティカルヒット、TEMを加算 (ASLRB A24.31)',
  'game.describe.wpNmcAirBurst':
    '{location}のWP: {units}がNMC、TEMを減算: Air Burst、TEMを加算 (ASLRB A24.31)',
  'game.describe.wpNmcGrenade':
    '{location}のWP: {units}がNMC、TEMを減算 (色付きダイス 6: クリティカルヒット、TEMを加算) (ASLRB A24.31)',
  'game.describe.wpNmcNone': '{location}のWP: NMCを受けるユニットなし (ASLRB A24.31)',
  'game.describe.wpHit': 'WP命中: {units}がNMC',
  'game.describe.wpHitAirBurst': 'WP命中: {units}がNMC ({mod}、Air Burst)',
  'game.describe.wpHitCh': 'WP命中: {units}がNMC ({mod}、クリティカルヒット: TEMを加算)',
  'game.describe.wpHitTem': 'WP命中: {units}がNMC ({mod}: TEMを減算)',
  'game.describe.canister':
    '{weapon}が{at}へCanisterを射撃: IFT DR {dr}、Depletion、故障、ROFにも使用',
  'game.describe.canisterNoAmmo':
    '{weapon}が{at}へ: IFT DR {dr}がCanisterのDepletion Numberを超過 — Canisterなし: 射撃していません',
  'game.describe.noLosNoAmmo':
    '{weapon}が{target}へ: LOSなし ({blockedBy}) — 弾薬もなし: 射撃していません',
  'game.describe.noLosFired': '{weapon}が{target}へ: LOSなし ({blockedBy}) — Gunは無駄撃ちしました',
  'game.describe.noLosFiredDr':
    '{weapon}が{target}へ: LOSなし ({blockedBy}) — Gunは無駄撃ちしました (故障、Depletion、ROFにはTH DR {dr}を使用)',
  'game.describe.gunRofKept':
    '{weapon}がROF維持 (色付きdr {colored} ≤ {rof}): このフェイズにもう一度射撃できます',
  'game.describe.gunRofLostExceeded': '{weapon}がROFを失う: 色付きdr {colored} > {rof}',
  'game.describe.gunRofLost': '{weapon}がROFを失う',
  'game.describe.gunRofLostWhy': '{weapon}がROFを失う: {why}',
  'game.describe.gunRofLostNoResidualIntensive':
    '{weapon}がROFを失う: {why}。Residual FPなし (Intensive Fireは残しません)',
  'game.describe.gunRofLostNoResidualMalfunction':
    '{weapon}がROFを失う: {why}。Residual FPなし (故障した兵器は残しません)',
  'game.describe.acquiredHex': '{weapon}がヘクス{hex}を捕捉: -{level}の捕捉目標マーカーを配置',
  'game.describe.acquiredHexFlipped':
    '{weapon}がヘクス{hex}を捕捉: -{level}の捕捉目標マーカーを配置 (裏返し)',
  'game.describe.acquiredUnits': '{weapon}が{hex}の{units}を捕捉: -{level}の捕捉目標マーカーを配置',
  'game.describe.acquiredUnitsFlipped':
    '{weapon}が{hex}の{units}を捕捉: -{level}の捕捉目標マーカーを配置 (裏返し)',
  'game.describe.acquiredKept':
    '{weapon}は{hex}の捕捉目標マーカーを維持 (捕捉したユニットが分かれた)',
  'game.describe.acquiredKeptUnits':
    '{weapon}は{hex}の{units}への捕捉目標マーカーを維持 (捕捉したユニットが分かれた)',
  'game.describe.gunRemoved': '{gun}は永久に除去 (オリジナルDR {dr})',
  'game.describe.gunMalfunctions': '{gun}が故障 (オリジナルDR {dr})',
  'game.describe.gunLowAmmo':
    '{gun}が弾薬不足 (オリジナルDR {dr} ≥ 丸囲みB{b}): 今後{next}+で故障、{b}+で永久に使用不能',
  'game.describe.ecSnow': '雪',
  'game.describe.ecMud': '泥濘',
  'game.describe.ecWet': '湿潤',
  'game.describe.ecMoist': 'やや湿潤',
  'game.describe.ecModerate': '普通',
  'game.describe.ecDry': '乾燥',
  'game.describe.ecVeryDry': '極度乾燥',
  'game.describe.ecScenario': '環境条件: {ec} ({drm} DRM) (シナリオ)',
  'game.describe.ecRolled': '環境条件: {ec} ({drm} DRM) — dr {dr} (ASLRB B25.5)',
  'game.describe.ecRolledMonth':
    '環境条件: {ec} ({drm} DRM) — dr {dr}、月による{month} (ASLRB B25.5)',
  'game.describe.windNone': '無風',
  'game.describe.windBreeze': '微風',
  'game.describe.windHeavy': '強風',
  'game.describe.wind': '風: {force}',
  'game.describe.windToward': '風: {force}、{hexside}のヘクスサイド方向へ',
  'game.describe.windWhy': '風: {force} ({why})',
  'game.describe.windTowardWhy': '風: {force}、{hexside}のヘクスサイド方向へ ({why})',
  'game.describe.windForceDr': '風力dr {dr}。ASLRB B25.63',
  'game.describe.windForceDrDir': '風力dr {dr}、風向dr {dirDr}。ASLRB B25.63',
  'game.describe.windScenario': 'シナリオ',
  'game.describe.windChangeDr': '風向変化dr {dr}。ASLRB B25.65',
  'game.describe.windChangeDrDir': '風向変化dr {dr}、風向dr {dirDr}。ASLRB B25.65',
  'game.describe.windGusts':
    '風向変化DR {dr}: このプレイヤーターンは突風 — すべての大火が風下へ延焼し、うち1つは2ヘクス、Smokeは拡散、炎上中の建物は倒壊することがあります (ASLRB B25.651, B25.66)',
  'game.describe.windGustsToward':
    '風向変化DR {dr}: このプレイヤーターンは{hexside}のヘクスサイド方向へ突風 — すべての大火が風下へ延焼し、うち1つは2ヘクス、Smokeは拡散、炎上中の建物は倒壊することがあります (ASLRB B25.651, B25.66)',
  'game.describe.windChanges': '風向変化DR {dr}: 風が変わります (ASLRB B25.65)',
  'game.describe.windNoChange': '風向変化DR {dr}: 変化なし',
  'game.describe.windSmokeCleared': '強風: すべてのSmokeマーカーを除去 (ASLRB A24.6, B25.63)',
  'game.describe.windSmokeGusted':
    '突風 ({phase}): Dispersed Smokeを除去、残りはDispersed面に裏返し (ASLRB A24.62)',
  'game.describe.entrenchDirected': '{unit} ({director}の指揮)',
  'game.describe.entrenchYes':
    '{unit}が{hex}で塹壕構築を試みる: DR {dr} ≤ 5? はい: {capacity}Sのタコツボ、その下に入る。このプレイヤーターンはTI (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNo':
    '{unit}が{hex}で塹壕構築を試みる: DR {dr} ≤ 5? いいえ。このプレイヤーターンはTI (ASLRB B27.11, A4.8)',
  'game.describe.entrenchNoLabor':
    '{unit}が{hex}で塹壕構築を試みる: DR {dr} ≤ 5? いいえ。次回はLabor {labor}。このプレイヤーターンはTI (ASLRB B27.11, A4.8)',
  'game.describe.entrenchThMissed':
    '塹壕の下の{units}に命中せず: To Hit DR {final} +{extra} 塹壕TEM > {th} (ASLRB C3.32, B27.3)',
  'game.describe.entrenchBeneath': '{units}が{hex}の塹壕の下に入る {how}',
  'game.describe.entrenchOut': '{units}が{hex}の塹壕から出る {how}',
  'game.describe.entrenchMoveMf': '({mf} MF) (ASLRB B27.4)',
  'game.describe.entrenchMoveHidden': '(MFなし: 隠匿) (ASLRB B27.4)',
  'game.describe.entrenchMoveRout': '(+{mf} MF、そこにInterdictionなし) (ASLRB B27.41)',
  'game.describe.wireExitFree':
    '{units}が{hex}の自軍の隠匿鉄条網の下に入る (MFなし、drなし: ASLRB A12.33)',
  'game.describe.wireExitBeneath':
    '{unit}の{hex}での鉄条網脱出dr: {dr}、鉄条網の下へ ({mf} MF) (ASLRB B26.4)',
  'game.describe.wireExitBeneathRout':
    '{unit}の{hex}での鉄条網脱出dr: {dr}、鉄条網の下へ (敗走 {mf} MF) (ASLRB B26.41)',
  'game.describe.wireExitHung':
    '{unit}の{hex}での鉄条網脱出dr: {dr}、残り{mf} MFを超過: この{phase}の間は鉄条網の上で立ち往生 (ASLRB B26.4)',
  'game.describe.wireExitHungRout':
    '{unit}の{hex}での鉄条網脱出dr: {dr}、残り{mf} MFを超過: この{phase}の間は鉄条網の上で立ち往生 (ASLRB B26.41)',
  'game.describe.minesLeaving': '離脱時に',
  'game.describe.minesRouting': '敗走進入時に',
  'game.describe.minesAdvancing': '前進進入時に',
  'game.describe.minesOnEntry': '進入時に',
  'game.describe.minesAttack':
    '{hex}の地雷原が{way}{units}を攻撃: DR {dr}、{result} — DRMなし (ASLRB B28.41, B28.3)',
  'game.describe.minesAttackFactors':
    '{hex}の地雷原 (A-P {factors}ファクター) が{way}{units}を攻撃: DR {dr}、{result} — DRMなし (ASLRB B28.41, B28.3)',
  'game.describe.minesApNoDr':
    '{hex}の地雷原: {vehicle}へのDRなし: A-PファクターではKIAが出ず、AFVに効果なし (ASLRB B28.42, A14.1)',
  'game.describe.minesApImmobilized':
    '{hex}の地雷原が{vehicle}を攻撃: DR {dr}、KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApImmobilizedFactors':
    '{hex}の地雷原 (A-P {factors}ファクター) が{vehicle}を攻撃: DR {dr}、KIA: Immobilized (ASLRB B28.42)',
  'game.describe.minesApNoKia':
    '{hex}の地雷原が{vehicle}を攻撃: DR {dr}、KIAなし: AFVに効果なし (ASLRB B28.42)',
  'game.describe.minesApNoKiaFactors':
    '{hex}の地雷原 (A-P {factors}ファクター) が{vehicle}を攻撃: DR {dr}、KIAなし: AFVに効果なし (ASLRB B28.42)',
  'game.describe.minesAtDrAttack':
    '{hex}の{vehicle}に対するA-T地雷dr: {dr} ≤ A-T {factors}ファクター: 攻撃あり (ASLRB B28.51)',
  'game.describe.minesAtDrNoAttack':
    '{hex}の{vehicle}に対するA-T地雷dr: {dr}: 攻撃なし (ASLRB B28.51)',
  'game.describe.minesAtImmobilized': 'Immobilized',
  'game.describe.minesAtBurningWreck': '炎上Wreck',
  'game.describe.minesAtEliminated': '除去',
  'game.describe.minesAtAttack':
    '{vehicle}へのA-T地雷攻撃: 36+列でDR {dr}: {outcome} (ASLRB B28.52)',
  'game.describe.minesAtAttackAerial':
    '{vehicle}へのA-T地雷攻撃: 36+列でDR {dr} +{drm} (上面AF): {outcome} (ASLRB B28.52)',
  'game.describe.minesClearEntry':
    '{units}が{hex}の地雷原に全MFで進入して除去作業: 攻撃なし、部分的なTrail Break、TI (ASLRB B24.74)',
  'game.describe.minesRoutEnded': '地雷原で減少した{unit}は、そこで敗走を終えます (ASLRB B28.413)',
  'game.describe.minesRemoval':
    '{units}が1 MFを使って{hex}のA-T地雷を除去: pinnedか混乱でなければMPh終了時に消えます (ASLRB B28.53)',
  'game.describe.boobyTrap':
    'ブービートラップ (レベル{level}): {unit}の{check}のオリジナルDR {dr} — {victims}に戦力低下 (ASLRB B28.9)',
  'game.describe.boobyTrapNobody':
    'ブービートラップ (レベル{level}): {unit}の{check}のオリジナルDR {dr} — 戦力低下の対象なし (そこにPersonnelなし) (ASLRB B28.9)',
  'game.describe.boobyTrapPtc': '{unit}がブービートラップのみによるPTC: DR {dr} (ASLRB B28.9)',
  'game.describe.woundCarry': '{by}が負傷した{unit}を運ぶ: 5 PP、1スタックとして移動 (A17.2)',
  'game.describe.surrenderRefused': '降伏拒否: {hex}の{units}は除去。助命拒否 (A20.3)',
  'game.describe.surrenderFreed':
    '{unit}は{hex}で非武装として解放: 収容できる監視役がいない (A20.21, A20.51)',
  'game.describe.prisonersBecomes':
    '{unit}は{hex}で{guard}の捕虜に: 監視役の上に置かれる捕虜 (A20.5, A20.21)',
  'game.describe.prisonersBecomesMopUp':
    '{unit}は{hex}で{guard}の捕虜に: 監視役の上に置かれる捕虜 (A20.5、掃討、A12.153, A20.23)',
  'game.describe.prisonersSurrenders':
    '{unit}は{hex}で{guard}に降伏: 監視役の上に置かれる捕虜 (A20.5, A20.21)',
  'game.describe.prisonersSurrendersMopUp':
    '{unit}は{hex}で{guard}に降伏: 監視役の上に置かれる捕虜 (A20.5、掃討、A12.153, A20.23)',
  'game.describe.prisonersCaptured':
    '{unit}は{hex}で{guard}に捕獲: 監視役の上に置かれる捕虜 (A20.5, A20.22)',
  'game.describe.prisonersCapturedMopUp':
    '{unit}は{hex}で{guard}に捕獲: 監視役の上に置かれる捕虜 (A20.5、掃討、A12.153, A20.23)',
  'game.describe.prisonersFreed': '{hex}の{unit}: {why}',
  'game.describe.prisonersFreedNoEnemy':
    '解放: そのLocationに敵ユニットがいなくなり、捕虜ではなくなりました (A20.5)',
  'game.describe.prisonersFreedAbandoned': '放棄: 敵ユニットがいる間は捕虜のまま (A20.53)',
  'game.describe.prisonersFreedExcess': '監視役が収容できる数を超過: 解放 (A20.5, A20.51)',
  'game.describe.prisonersFreedEscaped': '脱走 (A20.55)',
  'game.describe.prisonersFreedVoid': '解放 (A20.221)',
  'game.describe.prisonersGuard': '{units}は{guard}の監視下に (A20.5)',
  'game.describe.prisonersGuardTransfer': '{units}は{guard}の監視下に (移管、A20.5)',
  'game.describe.prisonersGuardSuccession':
    '{units}は{guard}の監視下に (元の監視役がいなくなった、A20.5)',
  'game.describe.prisonersRearmed': '非武装の{unit}が{to}として再武装: {why}',
  'game.describe.prisonersNoQuarterSsr':
    '助命拒否: {side}陣営が助命拒否を宣言 (SSR)。敵はRtPhの方法で彼らに降伏することはありません (A20.3)',
  'game.describe.prisonersNoQuarter':
    '助命拒否: {side}陣営が助命拒否を発動。敵はRtPhの方法で彼らに降伏することはありません (A20.3)',
  'game.describe.prisonersMassacre':
    '虐殺: {units}を除去 (A20.4)。敵ユニット全員のELR +1、助命拒否',
  'game.describe.prisonersMassacreBy':
    '{by}による虐殺: {units}を除去 (A20.4)。敵ユニット全員のELR +1、助命拒否',
  'game.describe.prisonersMassacreAbandoned':
    '虐殺: {units}を除去 (A20.4、A20.53: 放棄された捕虜を捕獲者が殺害)。敵ユニット全員のELR +1、助命拒否',
  'game.describe.prisonersMassacreByAbandoned':
    '{by}による虐殺: {units}を除去 (A20.4、A20.53: 放棄された捕虜を捕獲者が殺害)。敵ユニット全員のELR +1、助命拒否',
  'game.describe.prisonersScrounge': '{hex}で物資漁り: DR {dr}、{unit}が{to}として再武装 (A20.552)',
  'game.describe.prisonersScroungeNothing': '{hex}で物資漁り: DR {dr}、何も見つからず (A20.552)',
  'game.describe.prisonersFireKia': '捕虜{unit}: 監視役のLocationにKIA、戦力低下 (A20.54)',
  'game.describe.prisonersFireFails':
    '捕虜{unit}: 監視役として{why}、DR {dr} 対 {morale}: 失敗、戦力低下 (混乱はしない、A20.54)',
  'game.describe.prisonersFirePasses': '捕虜{unit}: 監視役として{why}、DR {dr} 対 {morale}: 成功',
  'game.describe.escapeNtcPasses':
    '脱走NTC: {unit} DR {dr} 対 {morale}: 成功、監視役を攻撃できます (A20.55)',
  'game.describe.escapeNtcFails': '脱走NTC: {unit} DR {dr} 対 {morale}: 失敗、捕虜のまま (A20.55)',
  'game.describe.escapeNoNtc': '脱走: {unit}がNTCなしで乱戦から攻撃 (A20.55)',
  'game.describe.captureVoid': '捕獲無効: 捕獲者が同じCCで除去された。{unit}は元のまま (A20.221)',
  'game.describe.captureChosen': '防御側はキル値での捕獲に{unit}を差し出します (A20.22)',
  'game.describe.elrSplit':
    'ELR: {unit}が{failedBy}差で失敗 > ELR {elr} (下線付き士気、A1.23): 混乱した{to} 2個 (A19.13)',
  'game.describe.ammoShortageBroken': '{unit}は混乱 (下位の質なし)',
  'game.describe.ammoShortageTwo': '{unit}を{to} 2個で置換',
  'game.describe.ammoShortageOne': '{unit}を{to}で置換',
  'game.describe.ammoShortage': '弾薬欠乏下のオリジナル12 (A19.131): {results}',
  'game.describe.ammoShortageRandom':
    '弾薬欠乏下のオリジナル12 (A19.131): {among}からランダム選択 → {results}',
  'game.describe.cowerMarked': 'Cowering (A7.9): {units}にマーカー',
  'game.describe.cowerMarkedSw': 'Cowering (A7.9): {units}と{sw}にマーカー',
  'game.describe.cowerMarkedRandom': 'Cowering (A7.9): {among}からランダム選択 → {units}にマーカー',
  'game.describe.cowerMarkedRandomSw':
    'Cowering (A7.9): {among}からランダム選択 → {units}と{sw}にマーカー',
  'game.describe.encircledUpper':
    '{loc}が包囲 (上層、A7.72): 武装した敵ユニットと大火のない下への経路がありません',
  'game.describe.encircledFromAbove': '上から',
  'game.describe.encircledFromBelow': '下から',
  'game.describe.encircledHexspine': '{hexspine}のヘクススパインに沿って',
  'game.describe.encircledHexside': '{from}-{to}のヘクスサイド越しに',
  'game.describe.encircled':
    '{loc}が包囲 (A7.7): 射撃 {fire} — 攻撃に対し士気-1、自身の射撃に+1、離脱にMF 2倍',
  'game.describe.encircleEnded': '{loc}の包囲が解除: {reason}',
  'game.describe.encircleEndedUpper': '{loc}の包囲が解除 (上層): {reason}',
  'game.describe.encircleShown':
    '{loc}は包囲されています (A7.7): 士気低下がそこでのチェックの結果を左右しました',
  'game.describe.sniperPlaced': '{side}のスナイパーマーカーを{hex}に配置 (SAN {san}、A14.2)',
  'game.describe.sniperActivated': 'SAN {total}: {side}のスナイパー攻撃が発生 (A14.1)',
  'game.describe.sniperDrEffective': '{side}のスナイパー dr {dr}: 有効 (A14.2)',
  'game.describe.sniperDrNoEffect': '{side}のスナイパー dr {dr}: 効果なし (A14.2)',
  'game.describe.sniperForfeit': '{side}のスナイパーは再配置のため dr {dr} の攻撃を放棄 (A14.2)',
  'game.describe.sniperRepositioned': '{side}のスナイパーマーカーを{from}から{to}へ再配置 ({rule})',
  'game.describe.sniperMovedOn':
    '{side}のスナイパーマーカーを目標のいる最寄りのヘクスへ移動、{from}から{to}へ ({rule})',
  'game.describe.sniperMoved': '{side}のスナイパーマーカーを{from}から{to}へ移動 ({rule})',
  'game.describe.sniperLocated': {
    other:
      '{side}のスナイパーランダム位置DR {coloured} (色付き: ヘクスサイド{hexside}) + {count} (白: {count}ヘクス)、{from}から → {to} (A14.2, C1.31)',
  },
  'game.describe.sniperLocatedOff': {
    other:
      '{side}のスナイパーランダム位置DR {coloured} (色付き: ヘクスサイド{hexside}) + {count} (白: {count}ヘクス)、{from}から → マップ外: 目標なし (A14.2, C1.31)',
  },
  'game.describe.sniperNoEligible':
    '{loc}の「?」スタックにはスナイパーの有効な目標がいません (A14.22, A14.23)',
  'game.describe.sniperCompared':
    '等距離のヘクス、ヘクス内TEM/SMOKE DRMが最小のもの: {hexes} → {lowest} (A14.21)',
  'game.describe.sniperDummy':
    '{loc}の「?」スタックにはユニットがいません: ダミースタック、除去 (A14.23)',
  'game.describe.sniperEligible': {
    other: '{loc}の「?」スタックには有効な目標が{count}個 (A14.23)',
  },
  'game.describe.sniperSelection': 'ランダム選択: {rolls} → {chosen} (A.9, A14.2)',
  'game.describe.sniperAttacks': '{side}のスナイパーが{loc}の{targets}を攻撃 (A14.2)',
  'game.describe.sniperAttacksMany':
    '{side}のスナイパーが{loc}の{targets}を攻撃 (他はそれぞれ新たなスナイパーdrで) (A14.2)',
  'game.describe.sniperTieEffective': '新たなスナイパー dr {dr} 対 {target}: 有効 (A14.2)',
  'game.describe.sniperTieNoEffect': '新たなスナイパー dr {dr} 対 {target}: 効果なし (A14.2)',
  'game.describe.sniperNoTarget':
    '{side}のスナイパーはマップ上に有効な目標を見つけられません (A14.21)',
  'game.describe.toKillNoNumber':
    '{weapon}が{target}に命中 ({location} {facing}): {ammo}にはTo Kill値がありません',
  'game.describe.molToKillEliminated':
    '{thrower}が投げたMOLの{target}へのTo Kill ({location} {facing}): TK {tk} ({notes})、攻撃のDR {dr} → 除去 (DR = Final TK#、ASLRB C7.5)',
  'game.describe.molToKillBurning':
    '{thrower}が投げたMOLの{target}へのTo Kill ({location} {facing}): TK {tk} ({notes})、攻撃のDR {dr} → 炎上Wreck (ASLRB C7.6)',
  'game.describe.molToKillNoEffect':
    '{thrower}が投げたMOLの{target}へのTo Kill ({location} {facing}): TK {tk} ({notes})、攻撃のDR {dr} → 効果なし',
  'game.describe.toKillEliminatedFinalTk': '除去 (DR = Final TK#、ASLRB C7.5)',
  'game.describe.toKillBurns': '炎上',
  'game.describe.toKillDestroyed': '撃破',
  'game.describe.toKillImmobilized': 'Immobilized',
  'game.describe.toKillShock': 'Shock',
  'game.describe.toKillStunRecall': 'STUN',
  'game.describe.toKillStun': 'Stun',
  'game.describe.toKillPossibleShocked': 'Shockの可能性 (Shock状態)',
  'game.describe.toKillPossibleHolds': 'Shockの可能性 (crewは持ちこたえる)',
  'game.describe.toKillDud': '不発',
  'game.describe.ftToKill':
    '火炎放射器の{target}へのTo Kill: TK {tk} ({notes})、DR {dr} → {result}',
  'game.describe.ftToKillAspect':
    '火炎放射器の{target}へのTo Kill ({location} {facing}): TK {tk} ({notes})、DR {dr} → {result}',
  'game.describe.ftToKillDrm':
    '火炎放射器の{target}へのTo Kill: TK {tk} ({notes})、DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.ftToKillAspectDrm':
    '火炎放射器の{target}へのTo Kill ({location} {facing}): TK {tk} ({notes})、DR {dr} {drm} = {final} ({drmNotes}) → {result}',
  'game.describe.toKill':
    '{target}へのTo Kill: {location} {facing} AF {af}、{ammo} TK {tk} − {af} = {final}、DR {dr} → {result}',
  'game.describe.toKillCh':
    '{target}へのTo Kill: {location} {facing} AF {af}、{ammo} CH ×2 TK {tk} − {af} = {final}、DR {dr} → {result}',
  'game.describe.vehicleWrecked': '{vehicle}は撃破 ({by})',
  'game.describe.paatcAdvance': '前進進入のため',
  'game.describe.paatcDc': 'DCを設置するため',
  'game.describe.paatcReaction': 'CC Reaction Fire',
  'game.describe.paatcPasses':
    '{unit}の{vehicle}に対するPAATC ({reason}、士気{morale}): DR {dr} → 成功',
  'game.describe.paatcFails':
    '{unit}の{vehicle}に対するPAATC ({reason}、士気{morale}): DR {dr} → 失敗: pinned',
  'game.describe.ccVehicleDestroyed': '撃破',
  'game.describe.ccVehicleImmobilized': 'Immobilized',
  'game.describe.ccVehicleCasualty': 'オリジナル12: 攻撃側に戦力低下',
  'game.describe.ccVehicle': 'CC: {attackers} 対 {vehicle}: CCV {ccv}、DR {dr} → {result}',
  'game.describe.ccVehicleThird':
    'CC: {attackers} 対 {vehicle}: CCV {ccv}、DR {dr}、3個目のダイス {third} → {result}',
  'game.describe.ccVehicleReaction':
    'CC Reaction Fire: {attackers} 対 {vehicle}: CCV {ccv}、DR {dr} → {result}',
  'game.describe.ccVehicleReactionThird':
    'CC Reaction Fire: {attackers} 対 {vehicle}: CCV {ccv}、DR {dr}、3個目のダイス {third} → {result}',
  'game.describe.ccWithdrawForced':
    '{unit}は混乱しており、乱戦から離脱しなければなりません (A11.16)',
  'game.describe.ccWithdrawAttempt': '{unit}は乱戦からの離脱を試みます (A11.2)',
  'game.describe.ccAttacksAlone': '{unit}は単独で攻撃 (A11.14)',
  'game.describe.ccDropped': 'IPC内に収めるためLocationに残す: {units} (A11.21, A4.43)',
  'game.describe.ccAnnounces': '{location}でのCC、{side}の宣言: {parts}',
  'game.describe.ccInfiltration':
    'オリジナル{dr}: {hex}で浸透 (A11.22): {side}は直ちに{units}を離脱させられます',
  'game.describe.ccWithdrawalAnnounced': '乱戦からの離脱 (A11.2)',
  'game.describe.ccWithdrawalBroken': '乱戦からの離脱、混乱 (A11.16)',
  'game.describe.ccWithdrawalInfiltration': '浸透 (A11.22)',
  'game.describe.ccWithdrawalAmbush': 'Ambush離脱 (A11.41)',
  'game.describe.ccWithdrawalStreet': '市街戦から戻る (A11.8)',
  'game.describe.ccWithdrawal': '離脱',
  'game.describe.ccWithdrew': '{units}が{to}へ離脱: {why}',
  'game.describe.ccReturned': '{units}が{to}へ戻った: {why}',
  'game.describe.ccWithdrewHidden': '{units}が隠匿された敵ユニットのいる{to}へ離脱: 除去 (A11.21)',
  'game.describe.ccWithdrewHiddenRevealed':
    '{units}が隠匿された敵ユニットのいる{to}へ離脱: 除去 (A11.21)。{revealed}をマップに配置',
  'game.describe.ccWithdrewMines':
    '{units}: 地雷原の退出時攻撃により{to}への離脱は止まります (B28.412)',
  'game.describe.ccLeftBehind': '{text} (残留: {units})',
  'game.describe.ccFailureToRout':
    '{hex}の{units}: 混乱し乱戦から離脱できなかった: 敗走不能により除去 (A11.16)',
  'game.describe.ccSwLost':
    '{sw}は{unit}と共に除去 (色付きdr {colored}、dr {dr} ≤ キル値{kill}、A11.13)',
  'game.describe.ccSwSurvives':
    '{sw}は{unit}と共に残存 (色付きdr {colored}、dr {dr} > キル値{kill}、A11.13)',
  'game.describe.streetFightStays':
    '{unit}が{from}から{road}の{vehicle}に市街戦 (CC Reaction Fire、A11.8): 鉄条網の上なのでそこに留まる',
  'game.describe.streetFightBack':
    '{unit}が{from}から{road}の{vehicle}に市街戦 (CC Reaction Fire、A11.8)、そして戻る',
  'game.describe.dcPlacementThrown':
    '{vehicle}への投擲DC位置DR (ASLRB C7.346): DR {dr} = {final} → {result}',
  'game.describe.dcPlacement': '{vehicle}へのDC設置: DR {dr} = {final} → {result}',
  'game.describe.dcPlacementAerial': '最適位置: 上面AF {af}に対して (TK 16、ASLRB C7.346)',
  'game.describe.dcPlacementArmor': '装甲に対して (TK 16)',
  'game.describe.dcPlacementCrew': 'CEのcrewのみに全力攻撃',
  'game.describe.dcPlacementArea': 'Location内の他ユニットにArea Fire: AFVは無傷',
  'game.describe.radiolessMayLeave':
    '{vehicle}は無線なし: DR {dr} 対 ≤ {need} → このMPhにヘクスを離れられます',
  'game.describe.radiolessMayNotLeave':
    '{vehicle}は無線なし: DR {dr} 対 ≤ {need} → このMPhにヘクスを離れられません',
  'game.describe.radiolessRuleMayLeave':
    '{vehicle}は無線なし ({rule}): DR {dr} 対 ≤ {need} → このMPhにヘクスを離れられます',
  'game.describe.radiolessRuleMayNotLeave':
    '{vehicle}は無線なし ({rule}): DR {dr} 対 ≤ {need} → このMPhにヘクスを離れられません',
  'game.describe.immobilizationImmobilized':
    '{vehicle}が{hex}に進入: DR {dr} 対 ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationCarriesOn': '{vehicle}が{hex}に進入: DR {dr} 対 ≥ {atLeast} → 続行',
  'game.describe.immobilizationRuleImmobilized':
    '{vehicle}が{hex}に進入 ({rule}): DR {dr} 対 ≥ {atLeast} → Immobilized',
  'game.describe.immobilizationRuleCarriesOn':
    '{vehicle}が{hex}に進入 ({rule}): DR {dr} 対 ≥ {atLeast} → 続行',
  'game.describe.ssrSniperHit': '{hex}へのスナイパー攻撃: dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperNoEffect': '{hex}へのスナイパー攻撃: dr {dr} → 効果なし',
  'game.describe.ssrSniperRuleHit':
    '{hex}へのスナイパー攻撃 ({rule}): dr {dr} → {target}: {effect}',
  'game.describe.ssrSniperRuleNoEffect': '{hex}へのスナイパー攻撃 ({rule}): dr {dr} → 効果なし',
  'game.describe.obaContact':
    '{label} ({rule}): {observer}が{hex}に射撃任務を要請: dr {dr} 対 ≤ {need} → 連絡成功、AFPh開始時に着弾 (残り{left})',
  'game.describe.obaNoContact':
    '{label} ({rule}): {observer}が{hex}に射撃任務を要請: dr {dr} 対 ≤ {need} → 連絡失敗',
  'game.describe.obaNoLos':
    '{label} ({rule}): {observer}が{hex}に射撃任務を要請したがLOSなし: 連絡失敗、このフェイズの試行は消費されました',
  'game.describe.obaLandedOnTarget':
    '{label} ({rule}) 着弾: dr {dr} → {target}に正確に着弾。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  'game.describe.obaLandedOnTargetDirection':
    '{label} ({rule}) 着弾: dr {dr}、方向dr {directionDr} → {target}に正確に着弾。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  'game.describe.obaLandedScatter': {
    other:
      '{label} ({rule}) 着弾: dr {dr} → {target}の{toward}へ{count}ヘクス、{landing}に着弾。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  },
  'game.describe.obaLandedScatterDirection': {
    other:
      '{label} ({rule}) 着弾: dr {dr}、方向dr {directionDr} → {target}の{toward}へ{count}ヘクス、{landing}に着弾。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  },
  'game.describe.obaLandedOffMap': {
    other:
      '{label} ({rule}) 着弾: dr {dr} → {target}の{toward}へ{count}ヘクス、マップ外。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  },
  'game.describe.obaLandedOffMapDirection': {
    other:
      '{label} ({rule}) 着弾: dr {dr}、方向dr {directionDr} → {target}の{toward}へ{count}ヘクス、マップ外。そのヘクスと周囲6ヘクスのユニットすべてが攻撃されます',
  },
  'game.describe.stukaAttack': '{hex}へのシュトゥーカ攻撃: To Hit DR {dr}',
  'game.describe.stukaAttackInfantry': '{hex}へのシュトゥーカ攻撃: To Hit DR {dr} → 歩兵に命中',
  'game.describe.stukaAttackRule': '{hex}へのシュトゥーカ攻撃 ({rule}): To Hit DR {dr}',
  'game.describe.stukaAttackRuleInfantry':
    '{hex}へのシュトゥーカ攻撃 ({rule}): To Hit DR {dr} → 歩兵に命中',
  'game.describe.stukaAfv': '{vehicle} (最終{final}): {result}',
  'game.describe.stukaAfvToKill': '{vehicle} (最終{final}、To Kill {dr} 対 {tk}): {result}',
  'game.describe.secretSwRevealed': '{holder}が{weapon}を所持していることが判明',
  'game.describe.secretSwFired': '{holder}が{weapon}を所持していることが判明 (発射)',
  'game.describe.secretSwBroken': '{holder}が{weapon}を所持していることが判明 (混乱)',
  'game.describe.secretSwFound': '{holder}が{weapon}を所持していることが判明 (敵ユニットが発見)',
  'game.describe.secretSwUnpossessed':
    '{holder}が{weapon}を所持していたことが判明 (もう保持していない)',
  'game.describe.secretSwHolderUnknown': 'あるユニット',
  'game.describe.digInHullHit': '壕に入った{target}の車体に命中: 外れ扱い',
  'game.describe.digInHullHitRule': '壕に入った{target}の車体に命中 ({rule}): 外れ扱い',
  'game.describe.vehicleBogCheckBogged': '{vehicle}の{hex}でのBog Check: DR {dr} → Bog',
  'game.describe.vehicleBogCheckPasses': '{vehicle}の{hex}でのBog Check: DR {dr} → 成功',
  'game.describe.vehicleUnbogFreed':
    '{vehicle}のBog脱出: 色付きダイス {colored} × 白ダイス {white}{mod} → 脱出 (開始に{mp} MP)',
  'game.describe.vehicleUnbogMired':
    '{vehicle}のBog脱出: 色付きダイス {colored} × 白ダイス {white}{mod} → Mired',
  'game.describe.vehicleUnbogImmobilized':
    '{vehicle}のBog脱出: 色付きダイス {colored} × 白ダイス {white}{mod} → Immobilized',
  'game.describe.footUnbog': {
    other: '{units}は4 MFを使い{vehicle}のBog脱出を助ける: 次のBog Removal DRの色付きdrに{drm} (Vehicle Note L)',
  },
  'game.describe.routShellholeOg': '{hex}をOpen Groundとして ({mf} MF、ASLRB B2.4)',
  'game.describe.vehicleCeExposed': '{vehicle}がCE (乗員露出) に',
  'game.describe.vehicleCeButtonsUp': '{vehicle}がBU (ハッチ閉鎖)',
  'game.describe.gunCaToFire': { other: '{gun}が射撃のため{count}ヘクススパイン旋回' },
  'game.describe.gunCaNoAmmo': {
    other: '{gun}が{count}ヘクススパイン戻る: 弾薬がないため、旋回しなかったことに',
  },
  'game.describe.gunCaPushed': { other: '{gun}が押されて{count}ヘクススパイン旋回' },
  'game.describe.gunCaLimber': { other: '{gun}が牽引状態の変更で{count}ヘクススパイン旋回' },
  'game.describe.gunCaTow': { other: '{gun}が連結/切り離しで{count}ヘクススパイン旋回' },
  'game.describe.gunCaVehicle': {
    other: '{gun}が車両とともに{count}ヘクススパイン旋回 (en portee)',
  },
  'game.describe.gunCaEndOfPhase': {
    other: '{gun}が{count}ヘクススパイン旋回 (射撃フェイズ終了: このプレイヤーターンは移動不可)',
  },
  'game.describe.vehicleFaced':
    '{vehicle}がMPなしで{parts}を旋回 (射撃フェイズ終了: このフェイズはもう射撃しない)',
  'game.describe.vehicleFacedNoMove':
    '{vehicle}がMPなしで{parts}を旋回 (射撃フェイズ終了: このフェイズはもう射撃せず、このプレイヤーターンは移動しない)',
  'game.describe.vehicleFacedHull': '車体',
  'game.describe.vehicleFacedTurret': '砲塔',
  'game.describe.vehicleFacedHullAndTurret': '車体と砲塔',
  'game.describe.gunCaptured': '{gun}を{by}が捕獲',
  'game.describe.gunDestroyed': '{gun}は破壊 ({reason})',
  'game.describe.gunDirectHitElim':
    '直撃: {gun}がDR {dr}で{result}を受け、操作する歩兵と共に除去 (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitMalf':
    '直撃: {gun}がDR {dr}でKを受け、故障。操作する歩兵は戦力低下 (ASLRB C11.4, C11.6)',
  'game.describe.gunDirectHitCh':
    'クリティカルヒット: {gun}は操作する歩兵と共に破壊 (ASLRB C3.7, C11.4)',
  'game.describe.gunThMissed': '自身のTo Hit値により外れ (射撃は{th}): {missed} (ASLRB C11.2)',
  'game.describe.gunThMissedUnit': '{unit} (+{extra})',
  'game.describe.gunThMissedConcealed':
    '隠蔽状態のユニット (+{extra} 目標サイズとEmplacement、ASLRB A12.2)',
  'game.describe.gunRandomKia': '{gun}: Gun破壊dr {dr}: KIA、除去 (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomK':
    '{gun}: Gun破壊dr {dr}: K、故障 (すでに故障中なら除去) (ASLRB A9.74, C11.6)',
  'game.describe.gunRandomNone': '{gun}: Gun破壊dr {dr}: 効果なし (ASLRB A9.74, C11.6)',
  'game.describe.gunEmplacementLost':
    '{gun}がEmplacementを失う: {unit}がWall Advantageを放棄 (ASLRB C11.3, B9.322)',
  'game.describe.gunManhandleLowAmmo': '{gun}: 押す前に弾薬不足マーカーを配置 (-2)',
  'game.describe.gunManhandleMoved': '{gun}を{hex}へ人力移動: DR {dr} 対 M{m} — 移動、続行可',
  'game.describe.gunManhandleStopped': '{gun}を{hex}へ人力移動: DR {dr} 対 M{m} — 移動して停止',
  'game.describe.gunManhandleNotMoved': '{gun}を{hex}へ人力移動: DR {dr} 対 M{m} — 動かず',
  'game.describe.exitedPrisonerDouble':
    '捕虜として退出した{unit}は終了時に再度数えられます ({vp} VP、A26.23)',
  'game.describe.exitedPrisoner':
    '{unit}が{guard}の捕虜としてマップを離れる (捕獲側に{vp}退出VP、終了時に2倍、A26.23)',
  'game.describe.exited': '{unit}がマップから退出',
  'game.describe.exitedVp': '{unit}がマップから退出 ({vp} VP)',
  'game.describe.usmcDeployPassed': '{unit}の分割 NTC: DR {dr} 対 {morale} — 成功: {halves} 2個',
  'game.describe.usmcDeployPassedHalfSquads':
    '{unit}の分割 NTC: DR {dr} 対 {morale} — 成功: Half-Squad 2個',
  'game.describe.usmcDeployFailed': '{unit}の分割 NTC: DR {dr} 対 {morale} — 失敗 (SK4 8.4)',
  'game.describe.deployPassed':
    '{unit}が{leader}の下で分割: NTC {dr} 対 {morale} — 成功: {halves} 2個 (ASLRB A1.31)',
  'game.describe.deployFailed':
    '{unit}が{leader}の下で分割: NTC {dr} 対 {morale} — 失敗: {squad}と{leader}はこのRPhに他の行動を取れません (ASLRB A1.31)',
  'game.describe.deployOffboardPassed':
    '{unit} (盤外) が{leader}の下で分割: NTC {dr} 対 {morale} — 成功: {halves} 2個 (ASLRB A1.31)',
  'game.describe.deployOffboardFailed':
    '{unit} (盤外) が{leader}の下で分割: NTC {dr} 対 {morale} — 失敗: {squad}と{leader}はこのRPhに他の行動を取れません (ASLRB A1.31)',
  'game.describe.deployNoLeaderPassed':
    '{unit}がleaderなしで分割: NTC {dr} 対 {morale} — 成功: {halves} 2個 (ASLRB A1.31 EXC)',
  'game.describe.deployNoLeaderFailed':
    '{unit}がleaderなしで分割: NTC {dr} 対 {morale} — 失敗: {squad}はこのRPhに他の行動を取れません (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderPassed':
    '{unit} (盤外) がleaderなしで分割: NTC {dr} 対 {morale} — 成功: {halves} 2個 (ASLRB A1.31 EXC)',
  'game.describe.deployOffboardNoLeaderFailed':
    '{unit} (盤外) がleaderなしで分割: NTC {dr} 対 {morale} — 失敗: {squad}はこのRPhに他の行動を取れません (ASLRB A1.31 EXC)',
  'game.describe.deployHalfSquads': 'Half-Squad',
  'game.describe.deployTheSquad': 'そのSquad',
  'game.describe.moveMinimum': {
    other:
      '{units}が{hex}へ最小移動 ({cost} MF): それへのFirst Fireが終わるとpinnedかつCX (ASLRB A4.134)',
  },
  'game.describe.moveDoubleTime': '{units}: Double Time (+1 MF): CX (ASLRB A4.5)',
  'game.describe.moveDashBypass': {
    other:
      '{units}が{from}から{road}をBypassして ({along}とのヘクスサイド沿いに) {to}へDash (ASLRB A4.63, A4.3)',
  },
  'game.describe.moveDash': { other: '{units}が{from}から{road}を横切り{to}へDash (ASLRB A4.63)' },
  'game.describe.ovrNtcPasses': '{unit}のOVR NTC: {dr} 対 {morale} — 成功 (ASLRB A4.15)',
  'game.describe.ovrNtcFails':
    '{unit}のOVR NTC: {dr} 対 {morale} — 失敗: このフェイズはこれ以上移動も行動もできません (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderPasses':
    '{unit}のOVR NTC (スタック全体): {dr} 対 {morale} — 成功 (ASLRB A4.15)',
  'game.describe.ovrNtcLeaderFails':
    '{unit}のOVR NTC (スタック全体): {dr} 対 {morale} — 失敗: このフェイズはこれ以上移動も行動もできません (ASLRB A10.1) (ASLRB A4.15)',
  'game.describe.ovrAnswerStays': '{smc}は留まってオーバーランと戦います (ASLRB A4.151)',
  'game.describe.ovrAnswerSlips': '{smc}はオーバーランからすり抜けます (ASLRB A4.151)',
  'game.describe.ovrSlipped': '{smc}は射撃を受けずに{hex}へすり抜ける (ASLRB A4.151)',
  'game.describe.tpbfMandatory': '{hex}での強制TPBF: {units} (ASLRB A8.312)',
  'game.describe.ovrCcEliminatedGoOn':
    '{hex}でのMPh中のCC: {smc}は除去。{units}は残りMFで移動を続けられます (ASLRB A4.152)',
  'game.describe.ovrCcEliminated':
    '{hex}でのMPh中のCC: {smc}は除去。誰も移動を続けません (ASLRB A4.152)',
  'game.describe.ovrCcCapturedGoOn':
    '{hex}でのMPh中のCC: {smc}は捕獲。{units}は残りMFで移動を続けられます (ASLRB A4.152)',
  'game.describe.ovrCcCaptured':
    '{hex}でのMPh中のCC: {smc}は捕獲。誰も移動を続けません (ASLRB A4.152)',
  'game.describe.ovrCcMelee': '{hex}でのMPh中のCC: {smc}は生存: 乱戦、CCPhに再度CC (ASLRB A4.152)',
  'game.describe.ovrCcSurvives': '{hex}でのMPh中のCC: {smc}は生存 (ASLRB A4.152)',
  'game.describe.recombined': '{halves} 2個が{leader}の下で{squad}に再結合: 損害なし (ASLRB A1.32)',
  'game.describe.recombinedHalfSquads':
    'Half-Squad 2個が{leader}の下で{squad}に再結合: 損害なし (ASLRB A1.32)',
  'game.describe.recombinedNoLeader':
    '{halves} 2個がleaderなしで{squad}に再結合: 損害なし (ASLRB A1.32 EXC)',
  'game.describe.recombinedHalfSquadsNoLeader':
    'Half-Squad 2個がleaderなしで{squad}に再結合: 損害なし (ASLRB A1.32 EXC)',
  'game.describe.usmcRecombined': '{squad}: Half-Squad 2個が{leader}の下で再結合 (SK4 8.4.1)',
  'game.describe.banzaiDeclaredVehicle':
    'Banzai! {leader}がDCを持って{hex}の{vehicle}へ単独突撃 (SSR 2: Defensive First Fire後にそのヘクスで、CCV 5へのCC攻撃、-3)',
  'game.describe.banzaiDeclared':
    'Banzai! {leader}が{units}を率いて{hex}へ (SK4 8.1.8.6: 8 MF、士気+1、インパルスごとに1ヘクス)',
  'game.describe.banzaiStep': '{unit}が突撃 {from} → {to} ({cost} MF、インパルス{impulse})',
  'game.describe.banzaiImpulseOver':
    'インパルス{impulse}終了: Banzaiユニットはそれぞれ{mf} MFを消費。防御側は各Banzaiヘクスを射撃できます',
  'game.describe.banzaiImpulse':
    'Banzaiインパルス{impulse}: {units}がそれぞれ1ヘクス移動、その後防御側が射撃可能 (SK4 8.1.8.6)',
  'game.describe.banzaiOut': '{unit}がBanzai突撃から外れる: {why}',
  'game.describe.banzaiTpbf':
    '{firers}は{hex}に進入する{unit}にTriple Point Blank射撃をしなければなりません (SK4 8.1.8.7)',
  'game.describe.banzaiEnded': 'Banzai突撃終了',
  'game.describe.humanWaveDeclared':
    '人海突撃! {leader}が{units}を率いて{hexes}から{hex}へ (ASLRB A25.23: 8 MF、士気+1、油断状態、インパルスごとにLocation 1つ)',
  'game.describe.humanWaveImpulse':
    '人海突撃インパルス {impulse}: {units}がそれぞれ1回行動、その後防御側が各Locationを射撃可能 (ASLRB D14.31, D14.32)',
  'game.describe.humanWaveImpulseOver':
    'インパルス{impulse}終了: HWユニットはそれぞれ{mf} MFを消費 (ASLRB D14.31)',
  'game.describe.humanWaveStepWire': '{unit}が{to}の鉄条網の下に入ろうとする (インパルス{impulse})',
  'game.describe.humanWaveStepWireOnly':
    '{unit}が{to}の鉄条網の下に入ろうとする (インパルス{impulse}、唯一の選択肢)',
  'game.describe.humanWaveStepAbove': '{unit}が{to}の塹壕から出る (インパルス{impulse})',
  'game.describe.humanWaveStepAboveOnly':
    '{unit}が{to}の塹壕から出る (インパルス{impulse}、唯一の選択肢)',
  'game.describe.humanWaveStepBelow': '{unit}が{to}の塹壕の下に入る (インパルス{impulse})',
  'game.describe.humanWaveStepBelowOnly':
    '{unit}が{to}の塹壕の下に入る (インパルス{impulse}、唯一の選択肢)',
  'game.describe.humanWaveStepSurge': '{unit}が殺到 {from} → {to} ({cost} MF、インパルス{impulse})',
  'game.describe.humanWaveStepSurgeOnly':
    '{unit}が殺到 {from} → {to} ({cost} MF、インパルス{impulse}、唯一の選択肢)',
  'game.describe.humanWaveStepSurgeForced':
    '{unit}が殺到 {from} → {to} ({cost} MF、インパルス{impulse}、敵に向かうことを強制 (ASLRB A25.233))',
  'game.describe.humanWaveStepSurgeOnlyForced':
    '{unit}が殺到 {from} → {to} ({cost} MF、インパルス{impulse}、唯一の選択肢、敵に向かうことを強制 (ASLRB A25.233))',
  'game.describe.humanWaveStays': '{unit}はその場に留まる (ASLRB A25.2322): {why}',
  'game.describe.humanWaveOut': '{unit}はHWユニットではなくなりました: {why} (ASLRB A25.234)',
  'game.describe.humanWaveMinimumMove':
    '負傷した{unit}は最後のMFを最小移動として使用: pinnedかつCX (ASLRB A25.232, A4.134)',
  'game.describe.humanWavePtcExempt':
    '{unit}はPTCを受けません: HWユニットはpin結果を免除されます (ASLRB A25.23)',
  'game.describe.humanWaveEnded': '人海突撃終了: {why}',
  'game.describe.jaStepReduced': 'ステップロス (SK4 8.1.2): {unit}が{to}に',
  'game.describe.jaStepReducedBroken': 'ステップロス (SK4 8.1.2): {unit}が{to}に、混乱',
  'game.describe.jaLeaderPtc': '{unit}のPTC: 日本軍のleaderはPTCを受けません (SK4 8.1.7)',
  'game.describe.jaLeaderDies': '{unit}は混乱する代わりに負傷で死亡 (SK4 8.1.7)',
  'game.describe.jaLeaderWounded': '{unit}は混乱する代わりに負傷 (SK4 8.1.7)',
  'game.describe.jaHandToHand':
    '{hex}で格闘戦の白兵戦 (SK4 8.1.8.4): キル値+2、日本軍の攻撃ごとに-1',
  'game.describe.concealedWhySetup': 'OBの隠蔽マーカー',
  'game.describe.concealedWhySetupUnseen': 'どの敵ユニットからも見えない',
  'game.describe.concealedWhyReinforcement': '進入する増援が隠蔽状態で配置',
  'game.describe.concealedWhyEndOfTurn':
    'プレイヤーターン終了時に隠蔽地形内で、混乱していない全敵のLOS外',
  'game.describe.concealedWhyHip': '隠匿ユニットが隠蔽状態で盤上に配置',
  'game.describe.concealedWhyHipAct':
    '隠匿ユニットが行動のため「?」の下で盤上に配置 (ASLRB A12.31, A12.14)',
  'game.describe.concealedWhyComeOut': '隠匿ユニットが「?」の下で姿を現した (ASLRB A12.31)',
  'game.describe.concealed': '{units}が隠蔽: {why}',
  'game.describe.concealedIn': '{hex}の{units}が隠蔽: {why}',
  'game.describe.concealmentCounter': '{side}の隠蔽マーカー',
  'game.describe.concealmentCounterIn': '{hex}の{side}の隠蔽マーカー',
  'game.describe.concealLostWhyCcReaction':
    'Good Orderの敵のLOS内でCC Reaction Fireに攻撃された (ASLRB A12.141, D7.21)',
  'game.describe.concealLostWhySniper':
    'Good Orderの敵のLOS内でスナイパーdrに攻撃された (ASLRB A12.121, Case A/E; A14.3)',
  'game.describe.concealLostWhyDetected': '探知により露見 (ASLRB A12.15)',
  'game.describe.concealLostWhySetupUnseen': '視界外に配置',
  'game.describe.concealLostWhyEndOfTurn': '自分のプレイヤーターン終了時に視界外',
  'game.describe.concealLostWhyFire': 'Good Orderの敵のLOS内で射撃した',
  'game.describe.concealLostWhyRcl':
    'Good Orderの敵のLOS内で無反動砲を射撃した、射程を問わず (ASLRB C12.22)',
  'game.describe.concealLostWhyHit': '攻撃の結果を受けた',
  'game.describe.concealLostWhySmoke': 'Smokeを試みた',
  'game.describe.concealLostWhyDc': 'DC設置を試みた',
  'game.describe.concealLostWhyDcThrow':
    'Good Orderの敵のLOS内でDCを投擲した (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyDcSet':
    'Good Orderの敵のLOS内でDCを設置した (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMoved': '敵のLOS内でAssault Move以外の移動をした',
  'game.describe.concealLostWhyOpen': '敵のLOS内のOpen Groundにいる',
  'game.describe.concealLostWhyEntered': '敵ユニットがそのヘクスへの進入を試みた',
  'game.describe.concealLostWhyEntering':
    '隠蔽または隠匿された敵のいるヘクスに進入しようとした ({rule})',
  'game.describe.concealLostWhyCa': 'Gunまたは車両のCAを変更した',
  'game.describe.concealLostWhyTransfer': '兵器を受け取った',
  'game.describe.concealLostWhyDeploy': '分割した',
  'game.describe.concealLostWhyRecombine': '再結合した',
  'game.describe.concealLostWhyLeadership': '指揮修正を使った',
  'game.describe.concealLostWhyBroken': '混乱した',
  'game.describe.concealLostWhyWounded': '負傷した',
  'game.describe.concealLostWhyReduced': '戦力低下を受けた (ASLRB A12.14)',
  'game.describe.concealLostWhyVoluntary': '自ら外した',
  'game.describe.concealLostWhyCc': '白兵戦に参加した',
  'game.describe.concealLostWhyMelee': '混乱していない敵と同じヘクスでCCPhを終えた',
  'game.describe.concealLostWhySearched':
    '捜索に成功されたLocationにいた (ASLRB A12.152, Case A/F)',
  'game.describe.concealLostWhySearch': 'Good Orderの敵のLOS内で捜索した (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMopUp':
    'Good Orderの敵のLOS内で掃討を宣言した (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyBerserk':
    'Good Orderの敵のLOS内でBerserkになった (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyOverstacked':
    'Good Orderの敵のLOS内でスタック制限超過 (ASLRB A12.14, Case A/E)',
  'game.describe.concealLostWhyCaptured': '捕獲された (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyIfe':
    'Good Orderの敵のLOS内でGunがIFEを使った (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyRange0':
    'Good Orderの敵のLOS内でGunが射程0で射撃した (ASLRB A12.121, Case G)',
  'game.describe.concealLostWhyOpportunity':
    'Good Orderの敵のLOS内で機会射撃に指定された (ASLRB A12.14)',
  'game.describe.concealLostWhyTc':
    'Good Orderの敵のLOS内でタスクチェックを行った (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyLltc':
    'Good Orderの敵のLOS内でLeader Lossチェックを行った (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyEntrench':
    'Good Orderの敵のLOS内で塹壕構築を試みた (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyKindle':
    'Good Orderの敵のLOS内で着火を試みた (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyPf':
    'Good Orderの敵のLOS内でPFチェックを行った (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyMol':
    'Good Orderの敵のLOS内でMOLチェックを行った (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhyClearance':
    'Good Orderの敵のLOS内で除去作業を試みた (ASLRB A12.141, Case C)',
  'game.describe.concealLostWhySniperCheck':
    'Good Orderの敵のLOS内でスナイパーチェックを行った (ASLRB A12.141, Case C; A14.4)',
  'game.describe.concealLostWhyCaseH':
    'Good Orderの敵のLOS内で隠蔽地形の外にいる (ASLRB A12.2, Case H)',
  'game.describe.concealLostWhyMotion': 'Good Orderの敵のLOS内でMotion状態 (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyVehicleHit':
    'Good Orderの敵のLOS内で車両が砲撃に命中された (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhyImmobilized':
    'Good Orderの敵のLOS内でA-T地雷によりImmobilized (ASLRB A12.2, Case A)',
  'game.describe.concealLostWhySmokeDispenser':
    'Good Orderの敵のLOS内で発煙装置を使った (ASLRB A12.2, Case B)',
  'game.describe.concealLostWhyWpNmc':
    'Good Orderの敵のLOS内でWP NMCを受けた (ASLRB A24.31, A12.14, Case A/E)',
  'game.describe.concealLostWhyWreck': '撃破: Wreckにcrewはいない (ASLRB A12.1)',
  'game.describe.concealLostWhyPushed':
    'Good Orderの敵のLOS内でGunを押した (ASLRB A12.121, Case A)',
  'game.describe.concealLostWhyVehicleMoved':
    'Good Orderの敵のLOS内でMPを消費した (ASLRB A12.2, Case B)',
  'game.describe.concealmentLost': '隠蔽喪失: {units} ({why})',
  'game.describe.concealmentLostIn': '隠蔽喪失: {hex}の{units} ({why})',
  'game.describe.dummyWhySearched': '捜索に成功されたLocationにいた (ASLRB A12.152, Case A/F)',
  'game.describe.dummyWhyMoppedUp': '掃討された建物にいた (ASLRB A12.153, Case A/F)',
  'game.describe.dummyWhyDetected': '露見させる実体がない (ASLRB A12.15)',
  'game.describe.dummyWhyDetection': '移動する「?」が実ユニットを示せなかった (ASLRB A12.15)',
  'game.describe.dummyWhyAttacked': 'Good Orderの敵のLOS内でPTC以上の結果 (ASLRB A12.14, Case A)',
  'game.describe.dummyWhyChecks': '士気7のチェックに失敗 (ASLRB A12.14)',
  'game.describe.dummyWhyWp': 'Good Orderの敵のLOS内でWP NMC (ASLRB A24.31, A12.14, Case A)',
  'game.describe.dummyWhyBypass': '敵ユニットがそこでBypassのままMPhを終えた (ASLRB A12.151)',
  'game.describe.dummyWhyMines': '地雷原に実ユニットを示せなかった (ASLRB A12.11)',
  'game.describe.dummyWhyOpen': 'Good Orderの敵のLOS内でOpen Groundに移動した (ASLRB A12.11)',
  'game.describe.dummyWhyMoved': 'Good Orderの敵のLOS内でAssault Move以外の移動 (ASLRB A12.11)',
  'game.describe.dummyWhyNotEntered': 'APh終了までに進入しなかった (ASLRB A12.11)',
  'game.describe.dummyWhyVoluntary': '所有者が取り除いた (ASLRB A12.14)',
  'game.describe.dummyWhyPaatc': 'PAATCに失敗 (ASLRB A12.41)',
  'game.describe.dummyWhyCc': 'ダミーはCC指定の前に取り除かれます (ASLRB A11.19)',
  'game.describe.dummyWhyVehicleMoved':
    '装っている車両としてGood Orderの敵のLOS内でMPを消費 (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyCaseH':
    '車両を装い、Good Orderの敵のLOS内で隠蔽地形の外にいる (ASLRB A12.11, A12.2, Case H)',
  'game.describe.dummyWhyMotion':
    'Motion状態の車両を装い、Good Orderの敵のLOS内にいる (ASLRB A12.11, A12.2, Case B)',
  'game.describe.dummyWhyStrip': 'それを剥がすために隠蔽された敵ユニットが示された (ASLRB A12.14)',
  'game.describe.dummyWhyHit':
    '5/8"のダミースタックが砲撃に命中された (ASLRB A12.11 & D4.2へのQ&A)',
  'game.describe.dummyWhyHindrance':
    'そのAFV Hindranceが攻撃を変えるはずだったが、AFVを示せなかった (ASLRB D9.4)',
  'game.describe.dummyWhyVolBreak':
    'ADJACENTな敵ユニットがこれを理由に自発的混乱を宣言したが、ユニットがいなかった (ASLRB A10.41, A12.11)',
  'game.describe.dummyRemovedBeneath':
    '{hex}: 実ユニット上の「?」の下のダミー「?」{n}個を除去: {why}',
  'game.describe.dummyRemovedBeneathThe':
    '{hex}: 実ユニット上の「?」の下のダミー「?」を除去: {why}',
  'game.describe.dummyRemovedCount': {
    other: '{hex}: ダミー「?」{count}個 (ダミースタック) を除去: {why}',
  },
  'game.describe.dummyRemovedStack': '{hex}: ダミー「?」(ダミースタック) を除去: {why}',
  'game.describe.ftUnseenHidden':
    '{ft}が{hex}の隠匿車両を攻撃: 車両の有無にかかわらずTo Kill DR (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.ftUnseenCz':
    '{ft}が{hex}の5/8"「?」をAFVとして事前指定 (+2 Case K; ASLRB A22.34, C7.344)',
  'game.describe.czNoVehicle':
    '{hex}の5/8"「?」への命中はどの車両にも当たりません: 車両はいません (ASLRB C3.31)',
  'game.describe.czShownWhyStrip': '敵の「?」を剥がすため (ASLRB A12.14)',
  'game.describe.czShownWhyWa': 'Wall Advantageを保つため (ASLRB B9.324)',
  'game.describe.czShownWhyMines': '進入した地雷原に (ASLRB A12.11)',
  'game.describe.czShownWhyCc': '白兵戦での戦力値 (ASLRB A11.19)',
  'game.describe.czShownWhyForceOut':
    '敵の隠匿Gunまたは隠蔽車両を引き出すため (ASLRB A12.14, A12.34, A12.2)',
  'game.describe.czShownWhyPaatc':
    '隠蔽された敵のLocationに進入する車両、それによるPAATCの前 (ASLRB A12.41, A12.15)',
  'game.describe.czShownWhyHindrance':
    'AFV Hindranceが攻撃を変える: ダミースタックではない (ASLRB D9.4)',
  'game.describe.czShownWhyDemanded': '非ダミーユニットの提示を要求、ASLRB A12.15',
  'game.describe.czShownKeeps': '{hex}の「?」が{unit}を示し、「?」は維持 ({why})',
  'game.describe.searchCzStack': '{side}の「?」スタック',
  'game.describe.searchEvery':
    '{hex}の{who}が捜索 (1 MF): 捜索dr {dr}、drm {drm}、最終{final}: 到達可能な全ヘクスを捜索。プレイヤーターン終了までTI (ASLRB A12.152)',
  'game.describe.searchOwn':
    '{hex}の{who}が捜索 (1 MF): 捜索dr {dr}、drm {drm}、最終{final}: 自ヘクスのみ捜索。プレイヤーターン終了までTI (ASLRB A12.152)',
  'game.describe.searchLeftOut': {
    other:
      '{hex}の{who}が捜索 (1 MF): 捜索dr {dr}、drm {drm}、最終{final}: {count}ヘクスは対象外。プレイヤーターン終了までTI (ASLRB A12.152)',
  },
  'game.describe.searchHexes': '捜索済み: {searched} (ASLRB A12.152)',
  'game.describe.searchHexesLeftOut': '捜索済み: {searched}。対象外: {left} (ASLRB A12.152)',
  'game.describe.dummiesRemoved': 'ダミー「?」{n}個を除去',
  'game.describe.searchFoundHidden': '隠匿された{unit}を「?」の下に配置し露見 (A12.31, Case A/F)',
  'game.describe.searchFoundHiddenLevel':
    'レベル{level}の隠匿された{unit}を「?」の下に配置し露見 (A12.31, Case A/F)',
  'game.describe.searchFoundUnitLevel': '{unit} (レベル{level})',
  'game.describe.searchFoundLose': { other: '{units}が「?」を失う (Case A/F)' },
  'game.describe.searchFoundMines': '地雷原: 存在のみ判明、強度は不明 (B28.48)',
  'game.describe.searchFoundDummyMines': 'ダミー地雷原、除去 (B28.47)',
  'game.describe.searchFoundFort': '隠匿された{fort}が露見 (A12.33)',
  'game.describe.searchFoundFortifiedLevel': 'レベル{level}は要塞化Location (B23.911)',
  'game.describe.searchFoundFortifiedGround': '地上レベルは要塞化Location (B23.911)',
  'game.describe.searchFoundSetDc': '隠匿された設置DCが露見 (A23.72)',
  'game.describe.searchFoundSetDcLevel': 'レベル{level}の隠匿された設置DCが露見 (A23.72)',
  'game.describe.searchFound': '{hex}: {found}',
  'game.describe.searchFoundNothing': '{hex}: 何も見つからず',
  'game.describe.searchCasualtyReduction': '{victims}に戦力低下',
  'game.describe.searchCasualty':
    '{side}の捜索損害dr {dr}、drm {drm}、最終{final}: {result} (ASLRB A12.154)',
  'game.describe.searchCasualtyUndecided':
    '{side}の捜索損害dr {dr} (drmは結果を左右しないため非表示): {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualty':
    '{side}の掃討損害dr {dr}、drm {drm}、最終{final}: {result} (ASLRB A12.154)',
  'game.describe.mopUpCasualtyUndecided':
    '{side}の掃討損害dr {dr} (drmは結果を左右しないため非表示): {result} (ASLRB A12.154)',
  'game.describe.mopUp': {
    other: '{units}が{building}を掃討: プレイヤーターン終了までTI (ASLRB A12.153)',
  },
  'game.describe.mopUpPlaced': '{hexes}で隠匿ユニットを「?」の下に配置',
  'game.describe.mopUpSecured': '確保: 建物とその全Locationを{side}が支配',
  'game.describe.mopUpFortified': '{hex}は要塞化Location (B23.911)',
  'game.describe.mopUpSurrender': { other: '混乱したユニット{count}個が降伏' },
  'game.describe.mopUpNotSecured': '未確保: 隠蔽ユニットが残っている',
  'game.describe.mopUpResult': '{results} (ASLRB A12.153)',
  'game.describe.mopUpNoGuard':
    '{unit}は降伏できません: 建物内にそれを監視できる余裕のあるユニットがいません (ASLRB A20.51)',
  'game.describe.czOvr':
    '探知で露見したのは{hex}の{smc}のみ: 攻撃側は歩兵OVRを試み、そこにいる他の実ユニットはすべて露見しなければなりません (ASLRB A12.15, A4.15)',
  'game.describe.bounceDetected':
    '{units}は探知により{hex}から押し戻されました: 「?」を失い、その場でMPhを終え、MFはそこで消費 (ASLRB A12.15)',
  'game.describe.bounceConcealed':
    '{units}は{hex}の手前で停止: 隠蔽スタックのみがいた (SK4 8.3.2)。MFはその場で消費',
  'game.describe.hutWhyKia': '内部でKIA結果',
  'game.describe.hutWhyAfvEntered': '{afv}が突入した',
  'game.describe.hutWhyAfvLeft': '{afv}が出て行った',
  'game.describe.hutWhyAfvTurned': '{afv}が内部で旋回した',
  'game.describe.hutCollapsed': '{hex}の小屋が倒壊 ({why}): 以後TEMなし',
  'game.describe.hutPtcPinned': '{unit}のPTC 対 8: DR {dr} → pinned',
  'game.describe.hutPtcPasses': '{unit}のPTC 対 8: DR {dr} → 成功',
  'game.describe.bambooEntered':
    '{units}が{hex}の竹林へ: 全MFを消費 (Defensive First Fireに+1)。射撃終了後にCXかつpinned',
  'game.describe.hipWhyFire': '射撃した',
  'game.describe.hipWhyCa': 'CAを変更した',
  'game.describe.hipWhyMoved': '移動した',
  'game.describe.hipWhySeen': '16ヘクス以内のGood Orderの敵がOpen GroundにいるそれへのLOSを持つ',
  'game.describe.hipWhyEntered': '敵ユニットがそのヘクスへの進入を試みた',
  'game.describe.hipWhyHit': '攻撃の影響を受けた',
  'game.describe.hipWhyAdvanced': '敵ユニットがそのヘクスへ前進した',
  'game.describe.hipWhyManhandle': '人力移動された',
  'game.describe.hipWhyBerserk': 'Good Orderの敵のLOS内でBerserkになった (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyOverstacked':
    'Good Orderの敵のLOS内でスタック制限超過 (ASLRB A12.14, A12.3)',
  'game.describe.hipWhyVoluntary':
    '敵車両のLocation進入によるPAATCを受けず、露見を選んだ (ASLRB A12.41, A12.3)',
  'game.describe.hipWhyPaatc':
    '敵車両のLocation進入によるPAATCに失敗し、pinned (ASLRB A12.41, A12.3)',
  'game.describe.hipWhySearch': '捜索で発見された (ASLRB A12.152)',
  'game.describe.hipWhyWpNmc': 'そのLocationにWPが配置された (ASLRB A24.31, A12.3)',
  'game.describe.hipWhyCaseH':
    'Good Orderの敵のLOS内で、隠蔽地形外の道路上にいる (ASLRB A12.2, A12.3, Case H)',
  'game.describe.hipCzPlaced':
    '{hex}に「?」を配置: そこにいる隠蔽地形外の隠匿ユニットが、Good Orderの敵地上ユニットのLOS内にいます (ASLRB A12.34)',
  'game.describe.hipBeneathCz':
    '{hex}の隠匿された{unit}が「?」の下に: 隠蔽地形外で、Good Orderの敵地上ユニットのLOS内にいます (ASLRB A12.34)',
  'game.describe.hipRevealed': '{hex}の隠匿された{unit}が露見: {why}',
  'game.describe.c1obaContact': '{battery}: {what} DR {dr}{drm}、必要値 ≤ {need}: {result}',
  'game.describe.c1obaContactBy': '{battery}: {by}が{what} DR {dr}{drm}、必要値 ≤ {need}: {result}',
  'game.describe.c1obaContactAuto': '{battery}: 盤外観測者がContact (自動、C1.63)',
  'game.describe.c1obaWhatContact': 'Radio Contact',
  'game.describe.c1obaWhatMaintenance': '連絡維持',
  'game.describe.c1obaWhatPhone': 'Field Phone Contact',
  'game.describe.c1obaMade': 'Contact',
  'game.describe.c1obaMaintained': 'Contact維持',
  'game.describe.c1obaFailed': 'Contact失敗',
  'game.describe.c1obaBroke': 'オリジナル12: 無線機が故障 (C1.22)',
  'game.describe.c1obaPhoneBroke': 'オリジナル12: Field Phoneが除去 (C1.23)',
  'game.describe.c1obaDrawBlack': '{battery}: Battery Accessチットを引く: 黒、Access (C1.21)',
  'game.describe.c1obaDrawRed': '{battery}: Battery Accessチットを引く: 赤、Accessなし (C1.21)',
  'game.describe.c1obaDrawLost':
    '{battery}: 2枚目の赤チット: このシナリオではBattery Accessを喪失 (C1.21)',
  'game.describe.c1obaDrawExtra':
    '{battery}: 追加チットを引き ({chit})、山に戻して混ぜる (C1.21, C1.211)',
  'game.describe.c1obaChitBlack': '黒',
  'game.describe.c1obaChitRed': '赤',
  'game.describe.c1obaLostVoluntary':
    '{battery}: 自発的にContactを断った ({why}): Battery Accessを喪失 (C1.22)',
  'game.describe.c1obaLostInvoluntary':
    '{battery}: Contact喪失 ({why})。Battery Accessは維持 (C1.22)',
  'game.describe.c1obaWhyNoRoll': 'フェイズ開始時に判定しなかった',
  'game.describe.c1obaWhyRout': '観測者が敗走に同行した、A10.711',
  'game.describe.c1obaWhyGone': '観測者がいない',
  'game.describe.c1obaWhyNotGoodOrder': '観測者がGood Orderではなくなった、C1.61',
  'game.describe.c1obaWhyRadio': '観測者に使える無線機がない',
  'game.describe.c1obaLineCut': '{battery}: Field Phone線が切断され、電話は除去 (C1.23)',
  'game.describe.e12CreepBlack':
    '{battery}: Creeping BarrageのAccessチットは黒: 第1ゲームターンから開始 (E12.72)',
  'game.describe.e12CreepTiming':
    '{battery}: Creeping BarrageのAccessチットは赤。タイミングdr {dr}: ゲーム前ターン{n} (E12.72)',
  'game.describe.e12CreepExchanged':
    '{battery}: ゲーム前ターンが終わり、赤チットを黒と交換 (E12.72)',
  'game.describe.e12CreepPreGame': '{battery}: ゲーム前ターン{n}、{phase} (E12.72)',
  'game.describe.e12CreepLiftTurns':
    '{battery}: Creeping Barrageが解除、{n}ゲームターンを使用 (E12.76)',
  'game.describe.e12CreepLiftNone':
    '{battery}: Creeping Barrageが解除: 照準ヘクスにより近い修正先のヘクスがない (E12.76)',
  'game.describe.e1IrUsageOk': '{weapon}: IR使用dr {dr}: 成功 (E1.931)',
  'game.describe.e1IrUsageFail': '{weapon}: IR使用dr {dr}: 失敗、IRなし (E1.931)',
  'game.describe.e1IrMalf': '{weapon}: IR To Hit DR {dr} ≥ B{b}: 故障、IRなし (E1.932)',
  'game.describe.e1IrFired': {
    other:
      '{weapon}: 方式{method}で{from}にIR。DR {white}+{coloured}: {count}ヘクス、{hex}へ (E1.932)',
  },
  'game.describe.e1IrDone': '{battery}: IR Fire Mission完了。黒チット{n}枚を山に戻す (E1.931)',
  'game.describe.e1Gunflash': '{hexes}に発砲炎 (E1.8)',
  'game.describe.e1ClearedFlash': 'AFPh終了: First FireとFinal Fireの発砲炎を除去 (E1.8)',
  'game.describe.e1ClearedTurn': '新しいプレイヤーターン: 発砲炎とIRを除去 (E1.8, E1.923)',
  'game.describe.e7Sighted':
    '{battery}: {edge}上空のObservation Plane: Sighting TC DR {dr}{drm} = {final}: {hex}付近に目標を発見 (E7.61)',
  'game.describe.e7NotSighted':
    '{battery}: {edge}上空のObservation Plane: Sighting TC DR {dr}{drm} = {final}: {hex}付近に目標を発見できず (E7.61)',
  'game.describe.e7MistakeTail': '。誤爆 (E7.62)',
  'game.describe.e7RecallTail': '。観測機はフェイズ終了時に帰還 (E7.31)',
  'game.describe.e7EdgeOwn': '{battery}: Observation Planeは{hex}から観測 (E7.61)',
  'game.describe.e7Edge': '{battery}: {side}陣営が誤爆のためObservation Planeを{hex}へ移動 (E7.62)',
  'game.describe.e7Recall': '{battery}: Observation Planeが帰還 (E7.31)',
  'game.describe.e7Mistake': '{battery}: {hex}の{unit}に誤爆 (E7.62)',
  'game.describe.c1obaAr': '{battery}: {hex}にARを配置 (C1.3)',
  'game.describe.c1obaArCorrect': '{battery}: 修正のため{hex}にARを配置 (C1.4)',
  'game.describe.c1obaArMistaken': '{battery}: {hex}の{side}のARが誤爆のFFEを修正 (E7.62)',
  'game.describe.c1obaNoLos':
    '{battery}: {hex}へのLOSなし。ARは除去され、観測者はこのフェイズを終了 (C1.3)',
  'game.describe.c1obaAccHit': '{battery}: Accuracy dr {dr}{drm}、必要値 ≤ {need}: 正確 (C1.3)',
  'game.describe.c1obaAccMiss': '{battery}: Accuracy dr {dr}{drm}、必要値 ≤ {need}: 不正確 (C1.3)',
  'game.describe.c1obaAccImpossible':
    '{battery}: drm{drm} 対 ≤ {need}。正確にはなり得ないため、drなし (C1.4)',
  'game.describe.c1obaAccNever': '{battery}: ソ連軍のOBAは決して正確になりません (A25.212)',
  'game.describe.c1obaAccRocket': '{battery}: Rocket OBAにAccuracy drはなく、誤差は自動 (C1.9)',
  'game.describe.c1obaAccMust': '{battery}: 修正が必須だったため、Accuracy drなし (C1.335)',
  'game.describe.c1obaError': {
    other:
      '{battery}: Error DR 色付きダイス {coloured}、白ダイス {white}: ヘクスサイド{coloured}の方向へ{count}ヘクス、{to}へ (C1.31)',
  },
  'game.describe.c1obaErrorCreep':
    '{battery}: 誤差dr {dr}: ヘクスサイド{dr}の方向へ1ヘクス、{to}へ (E12.74)',
  'game.describe.c1obaOffMap': 'マップ外のヘクス',
  'game.describe.c1obaSr': '{battery}: SRが{hex}に着弾',
  'game.describe.c1obaSrNoConvert':
    '{battery}: SRが{hex}に着弾。そこでは変換の条件を満たさないため、SRのまま (C1.332, C1.333)',
  'game.describe.c1obaSrFromFfeC': '{battery}: FFE:Cを{hex}のSRに置き換え (C1.341)',
  'game.describe.c1obaFfeType': '{battery}: {hex}にFFE:1 ({mission}) (C1.333, C1.7)',
  'game.describe.c1obaFfeDirect':
    '{battery}: SRなしで{hex}にFFE:1 ({mission}): ARがPre-Registeredヘクスにあった (C1.731)',
  'game.describe.c1obaFfeMistaken': '{battery}: {hex}にFFE:1 ({mission})、SRなしの誤爆 (E7.62)',
  'game.describe.c1obaFfeRocket':
    '{battery}: ARが止まった{hex}にFFE:1 ({mission}): Rocket OBAはSRを置きません (C1.9)',
  'game.describe.c1obaPreReg': '{battery}: {hex}のARはPre-Registeredヘクスにあります (C1.73)',
  'game.describe.c1obaPreRegDirect':
    '{battery}: {hex}のARはPre-Registeredヘクスにあります。{mission}のFFE:1を直接そこに置きます (C1.731)',
  'game.describe.c1obaAccPreRegHit':
    '{battery}: Pre-RegisteredヘクスでAccuracy dr {dr}、必要値 ≤ 4: 正確 (C1.732)',
  'game.describe.c1obaAccPreRegMiss':
    '{battery}: Pre-RegisteredヘクスでAccuracy dr {dr}、必要値 ≤ 4: 不正確 (C1.732)',
  'game.describe.c1obaErrorHalved': {
    other:
      '{battery}: Error DR 色付きダイス {coloured}、白ダイス {white} を半減: ヘクスサイド{coloured}の方向へ{count}ヘクス、{to}へ (C1.31, C1.732)',
  },
  'game.describe.c1obaFfeSmoke':
    '{battery}: {hex}の{stage}を解決: {smoke}にSMOKE。{barred}ヘクスは不可 (C1.71)',
  'game.describe.c1obaFfeWp':
    '{battery}: {hex}の{stage}を解決: {smoke}にWP。{rolls} (C1.71, C3.76)',
  'game.describe.c1obaFfeMoved': '{battery}: FFEを{hex}へ修正 (C1.4)',
  'game.describe.c1obaFfeFire': '{battery}: {hex}の{stage}を解決、各ヘクス{fp} FP: {rolls} (C1.5)',
  'game.describe.c1obaFfeFireNone':
    '{battery}: {hex}の{stage}を解決: Blast Areaに攻撃対象なし (C1.5)',
  'game.describe.c1obaFfeRoll': '{hex} DR {dr}{ch}: {results}',
  'game.describe.c1obaFfeCh': ' (クリティカルヒット)',
  'game.describe.c1obaFfeFlip': '{battery}: {hex}のFFEが{to}に (C1.5)',
  'game.describe.c1obaFfeEnter':
    '{battery}: FFEが{hex}に進入するユニットを攻撃: DR {dr}、最終{final}、{result} (C1.51)',
  'game.describe.c1obaLeftSr': '{battery}: SRをそのまま残す (C1.331)',
  'game.describe.c1obaLeftFfe': '{battery}: FFEをそのまま残す (C1.334)',
  'game.describe.c1obaRemoved': '{battery}: AR/SR/FFEマーカーを除去',
  'game.describe.c1obaRemovedMistaken':
    '{battery}: 誤爆のFFE:Cを除去: そのFire Missionは終了 (E7.62)',
  'game.describe.c1obaCancelled': '{battery}: Fire Missionは中止。Battery Accessを喪失',
  'game.describe.c1obaKept': '{battery}: 対戦相手はFire Missionをそのまま認めます (C1.3)',
} satisfies TranslationOf<typeof english>;
