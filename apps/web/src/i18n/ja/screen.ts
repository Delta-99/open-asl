import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The Japanese text of src/screen: ASL's terms of art and abbreviations stay in English. */
export const screen = {
  'screen.errorBoundary.what': 'ゲーム画面',
  'screen.errorBoundary.topBar': '上部バー',
  'screen.fortLeft.foxholes': { other: 'タコツボ収容力 Squad {count}個分' },
  'screen.fortLeft.trenches': { other: '塹壕駒 {count}個' },
  'screen.fortLeft.ditches': { other: '対戦車壕駒 {count}個' },
  'screen.fortLeft.wire': { other: '鉄条網駒 {count}個' },
  'screen.fortLeft.roadblocks': { other: '路上障害物 {count}個' },
  'screen.fortLeft.pillboxes': { other: 'トーチカ {count}個' },
  'screen.fortLeft.apFactors': { other: 'A-P地雷原ファクター {count}' },
  'screen.fortLeft.apFactorsAtOnly': { other: 'A-P地雷原ファクター {count}(A-T地雷にのみ足りる)' },
  'screen.fortLeft.apFactorsTooFew': { other: 'A-P地雷原ファクター {count}(地雷原には足りない)' },
  'screen.fortLeft.knownFactors': { other: '既知地雷原ファクター {count}' },
  'screen.fortLeft.knownFactorsTooFew': {
    other: '既知地雷原ファクター {count}(地雷原には足りない)',
  },
  'screen.fortLeft.dummies': { other: 'ダミー地雷原駒 {count}個' },
  'screen.entryMp.enterHex': 'ヘクスに進入',
  'screen.entryMp.help': '停止せずにヘクスへ進入する合計MPを宣言します (SK4 3.3.2)',
  'screen.entryMp.destination': '目的ヘクス',
  'screen.entryMp.chooseHex': 'ヘクスを選択',
  'screen.entryMp.option': '{hex}(最低 {cost} MP)',
  'screen.entryMp.total': '進入MP合計',
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': '進入',
  'screen.rout.noShelter':
    'このRout Phaseに到達できる建物や森のヘクスがないため、目指すべきROUT ENDはありません: 敵から離れる任意のヘクスへ敗走できます(琥珀色のヘクスをクリック)。射撃可能な敵から見えるOpen GroundではInterdictionを受けます。',
  'screen.rout.reasonAdjacent': '{hex} の {enemy} に隣接',
  'screen.rout.reasonOpenGround': '{hex} の {enemy} のLOSと射程内のOpen Groundにいる',
  'screen.rout.cannotRoutInto': '{unit} は {hex} へ敗走できません',
  'screen.rout.refused': '{unit} は {hex} へ敗走できません: {why}',
  'screen.rout.refusedPillbox': '{unit} は {hex} へ敗走できません: {why}。{note}',
  'screen.rout.cannotLowCrawl': '{unit} は {hex} へLow Crawlできません',
  'screen.cc.pillboxAcross':
    'トーチカ内のユニット対外部のユニット: トーチカ越しのCC、乱戦なし。外部のユニットは立ち去ることができ、内部のユニットは外へAdvanceのみ可能 (ASLRB B30.6)。',
  'screen.cc.pillboxScreened':
    'トーチカ内のユニットは参加しません: 外部の {unit} が遮蔽しています (ASLRB B30.6)。',
  'screen.setup.group': 'グループ {n}',
  'screen.setup.enterBy': 'ターン{turn}に進入: {where}',
  'screen.setup.weaponNeedsUnit':
    '兵器は同じグループのユニットと一緒に配置する必要があります: 先にそのヘクスにユニットを置いてください',
  'screen.setup.missingCarrier': '{hex} で {weapon} を携行できるユニットがいません。何も動いていません。',
  'screen.setup.pickFirst': '先にトレイの駒を選び、それから緑のヘクスをクリックしてください',
  'screen.setup.waitOffboard': 'このターンに進入するユニットはマップ外で待機します: 進入する端の外側にある緑のヘクスをクリックしてください',
  'screen.setup.noOtherCarrier': 'ここには他にこの武器を携行できるユニットがいません。携行ユニットと一緒に動かしてください。',
  'screen.setup.autoPlaceRefused': '残りを自動配置できません: {why}',
  'screen.setup.autoPlaceNoFit': '配置済みのユニットの周りに残りのユニットを収められません',
  'screen.setup.confirm': '初期配置を確定',
  'screen.setup.heldForStart': '初期配置は対局開始時 ({time}) に確定します。それまでは対戦相手が確認できる下書きで、変更できます。',
  'screen.setup.heldUnbooked': '初期配置は対局開始時に確定します。それまでは変更できる下書きです。',
  'screen.setup.setDcFirst': '先にDCを設置するか(命令パネルの「DCを設置」)、取り消してください',
  'screen.setup.unitsLeft': '未配置のユニット {n}',
  'screen.setup.weaponsLeft': '未配置の兵器 {n}',
  'screen.setup.gunsNeedCa': '射界が未設定のGun {n}: 各Gunの周りのリングの区画をクリック(向き…)',
  'screen.setup.reserveHint': 'ユニット {units} とSW {sw} は予備に残り、ターン {turn} に進入します',
  'screen.setup.lockIn': 'この配置で確定',
  'screen.setup.autoPlace': '残りを自動配置',
  'screen.setup.autoPlaceAllPlaced': 'すべての駒が配置済み: 自動配置するものはありません',
  'screen.setup.autoPlaceHint': '残りのユニットを合法なヘクスに置きます',
  'screen.setup.faceGun': '{gun} の向き…',
  'screen.setup.gunNeedsCa': 'Gunには射界が必要です: マップ上でヘクススパインを選んでください',
  'screen.setup.gunCa': '射界: {spine} · マップ上でヘクススパインを選択',
  'screen.setup.inTheOpen': '公開配置',
  'screen.setup.hidden': '隠匿配置',
  'screen.setup.hip': 'Hidden Initial Placement',
  'screen.setup.inTheOpenHint':
    'Hidden Initial Placementを取り消す: Gunとそのcrewは敵から見える盤上に配置されます',
  'screen.setup.hipHintFull':
    'Gunとそのcrewは、行動するか、発見されるか、Concealment Terrain外でGood Orderの敵ユニットに見られるまで盤外に留まります (ASLRB A12.34)',
  'screen.setup.hipHint':
    'Gunとそのcrewは、射撃・移動するか発見されるまで盤外に留まります (SK4 6.4)',
  'screen.setup.notEmplaced': '非Emplacedで配置',
  'screen.setup.emplaced': 'Emplacedで配置',
  'screen.setup.notEmplacedHint':
    'GunはEmplacedで配置しなくてもかまいません: その場合Emplacement TEMはなく、Hidden Initial Placementも使えません (ASLRB C11.3, A12.34)',
  'screen.setup.emplacedHint':
    'Gunは再びEmplacedで配置されます。資格のあるGunの既定どおりです (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced':
    '非Emplacedで配置したGunはHidden Initial Placementを使えません (ASLRB A12.34)',
  'screen.setup.hipCarried':
    '牽引中またはen porteeのGunは車両に載っています: 単独では隠匿されません',
  'screen.setup.hookSetup': '{gun} を {vehicle} に連結',
  'screen.setup.unhookSetup': '{gun} を {vehicle} から外して配置',
  'screen.setup.hookSetupHint':
    'Gunは牽引状態で開始し、リンバー装着でEmplacedにはなりません。車両は最初のMPhから牽引します (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'Gunは再びcrewと共に地上に配置されます',
  'screen.setup.porteeSetup': '{gun} を {vehicle} にen porteeで搭載',
  'screen.setup.unloadPorteeSetup': '{gun} を {vehicle} から降ろして配置',
  'screen.setup.porteeSetupHint':
    'Gunは車両に搭載された状態で開始し、射界は車両の前面または後面です (ASLRB C10.5, C10.53)',
  'screen.setup.unloadPorteeSetupHint': 'Gunは再びcrewと共に地上に配置されます',
  'screen.setup.porteeRear': 'Gunを車両の後面に向ける',
  'screen.setup.porteeFront': 'Gunを車両の前面に向ける',
  'screen.setup.porteeFacingHint':
    'en porteeのGunは車両のVCAまたは後面を射界とします (ASLRB C10.53)',
  'screen.setup.deploy': '{unit}をHalf-Squad 2つに分割',
  'screen.setup.deployHint':
    'このSquadをHalf-Squad 2つに置き換えます: 1つ目はヘクスと兵器を保持し、2つ目はトレイに入ります (SK4 8.4; ASLRB A2.9)',
  'screen.vehicle.repairMa': '{vehicle} MA',
  'screen.vehicle.repairHint': 'drが1で修理、6で恒久的に使用不能 ({rule})',
  'screen.vehicle.chooseHint': 'この {vehicle} に命令する(スタックの一番上に来ます)',
  'screen.vehicle.chooserCurrent': '車両: {vehicle}',
  'screen.vehicle.chooser': 'どの車両か…',
  'screen.vehicle.chooserHint': '車両は1両ずつ行動します: 命令する車両を選んでください',
  'screen.vehicle.buttonUp': 'BUにする',
  'screen.vehicle.goCe': 'CEにする',
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'フェイズごとに1回 ({rule})',
  'screen.vehicle.pointTurret': '砲塔を向ける…',
  'screen.vehicle.turnHull': '車体を向ける…',
  'screen.vehicle.repairChitMa': 'MAを修理',
  'screen.vehicle.repairChit': '{weapon} を修理',
  'screen.fort.roadblockTip':
    '路上障害物 {where}: ヘクスサイドをまたぐ石壁。Half-LevelのLOS障害物。どちらのヘクスでも+2 TEM(Wall Advantage)。歩兵の越境は+1 MF。車両は越えられない。Clearance、そこを通したDC Placed、またはHEのKIAで除去 (ASLRB B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    '路上障害物 {where}(隠匿): ヘクスサイドをまたぐ石壁。Half-LevelのLOS障害物。どちらのヘクスでも+2 TEM(Wall Advantage)。歩兵の越境は+1 MF。車両は越えられない。Clearance、そこを通したDC Placed、またはHEのKIAで除去 (ASLRB B29.2–B29.5)',
  'screen.fort.beltNotHexGrain': '{from} と {to} は同じHex Grain上にありません (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} と {to} は同じAlternate Hex Grain上にありません (ASLRB B28.46)',
  'screen.fort.roadTag': '道路',
  'screen.fort.roadblockHexside': 'このヘクスサイドをまたぐ路上障害物 (ASLRB B29.1)',
  'screen.fort.pillboxCa': 'トーチカの射界 {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} と {to} は同じHex GrainまたはAlternate Hex Grain上にありません (ASLRB B28.46)',
  'screen.act.waitForDice': 'ダイスを待ってください: 直前の行動がまだ解決中です',
  'screen.act.chooseFieldOfFire': 'ロールの前に射界を選んでください',
  'screen.wire.drBeneath': '{unit} の dr {dr}: 鉄条網の下 ({mf} MF)',
  'screen.wire.drOnTop': '{unit} の dr {dr}: 上で引っかかる ({mf} MF)',
  'screen.phase.done': '完了',
  'screen.phase.end': 'フェイズ終了',
  'screen.pass.pass': 'パス',
  'screen.pass.keepRof': 'ROFを維持',
  'screen.pass.passHint': '射撃を控えて移動を続けさせる (P)',
  'screen.pass.keepRofHint': 'ROFを維持して敵に移動を続けさせる (P)',
  'screen.pass.held': '{sw}({holder})',
  'screen.pass.to': '→ {unit}',
  'screen.pass.toHas': '→ {unit}({has} を所持)',
  'screen.pass.toNoSw': '→ {unit}(SWなし)',
  'screen.yourCall.rallyTitle': 'Rally Phase · あなたの回復',
  'screen.yourCall.rallyBoth':
    '相手のRally Phaseがあなたに回ってきました: 混乱したユニットを回復し、兵器を修理してから「完了」',
  'screen.yourCall.rallyBroken':
    '相手のRally Phaseがあなたに回ってきました: 混乱したユニットを回復してから「完了」',
  'screen.yourCall.rallyMalf':
    '相手のRally Phaseがあなたに回ってきました: 兵器を修理してから「完了」',
  'screen.yourCall.rallyNothing':
    '相手のRally Phaseがあなたに回ってきました: 回復・修理するものはありません。必要なら兵器の受け渡しや回収を行い (SK1 3.1)、「完了」',
  'screen.yourCall.hwTitle': '人海突撃インパルス終了 · {at}',
  'screen.yourCall.hwOthers':
    'ここのHWユニットを射撃するか、先に {hexes} に向かいます(右クリック)。パスで先へ進みます',
  'screen.yourCall.hw': 'ここのHWユニットを射撃するか、パス',
  'screen.yourCall.banzaiTitle': 'Banzaiインパルス終了 · {at}',
  'screen.yourCall.banzaiOthers':
    'ここのBanzaiユニットを射撃するか、先に {hexes} を射撃します(右クリック)。パスで先へ進みます',
  'screen.yourCall.banzai': 'ここのBanzaiユニットを射撃するか、パス',
  'screen.yourCall.moveOverTitle': '{at} で移動終了',
  'screen.yourCall.moveOver': '相手の移動はそこで終わります: 射撃する最後の機会です。またはパス',
  'screen.yourCall.moveOverAssault':
    '相手の移動はそこで終わります(Assault Movement: FFNAMなし): 射撃する最後の機会です。またはパス',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  'screen.yourCall.dffWire': '鉄条網脱出 dr: {drs}。今射撃するか、パス (ASLRB B26.4)',
  'screen.yourCall.dffGoingBeneath':
    '敵ユニットが{name}の下に入ろうとしています(+2 TEM、入ればFFMOなし): 今射撃するか、パス',
  'screen.yourCall.dffClimbingOut':
    '敵ユニットが{name}から出ようとしています(上ではTEMなし、Open GroundではFFMO): 今射撃するか、パス',
  'screen.yourCall.dffMoving': '敵ユニットが移動中です: 今射撃するか、パスして移動を続けさせます',
  'screen.yourCall.dffMovingAssault':
    '敵ユニットがAssault Movementで移動中です(FFNAMなし): 今射撃するか、パスして移動を続けさせます',
  'screen.yourCall.dffMovingBeneath':
    '敵ユニットが{name}の下を移動中です(+2 TEM): 今射撃するか、パスして移動を続けさせます',
  'screen.yourCall.dffMovingAssaultBeneath':
    '敵ユニットがAssault Movementで{name}の下を移動中です(FFNAMなし、+2 TEM): 今射撃するか、パスして移動を続けさせます',
  'screen.yourCall.rofTitle': 'ROFを維持するか、Residual FPを残すか?',
  'screen.yourCall.rof': 'ROFを維持するか、それを放棄して {at} にResidual FPを残します',
  'screen.yourCall.motionTitle': 'Motion: どちらを向く?',
  'screen.yourCall.motion': '車体と砲塔を旋回させてから「旋回終了」',
  'screen.yourCall.endHint': '回復を終えてターンを返す',
  'screen.tabTitle.yourCall': '● あなたの判断 — Open ASL',
  'screen.tabTitle.yourMove': '● あなたの番 — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',
  'screen.facing.hullMoving': '1 MP、森か建物では2 MPとBog Check',
  'screen.facing.turretMoving': '無料、消費したMPごとに1回、好きなだけ旋回',
  'screen.facing.hullMotion': 'Motion中は無料。森か建物では先にBog Checkを1回',
  'screen.facing.turretMotion': 'Motion中は無料',
  'screen.fortify.building': '{hex}({n}ヘクス)',
  'screen.fortify.locLevel': '{hex} {level}階',
  'screen.fortify.locGround': '{hex} 地上階',
  'screen.fortify.outsideSetup': 'その建物は自軍の初期配置区域外です',
  'screen.fortify.clickBuilding': '建物ヘクスをクリックしてください',
  'screen.fortify.confirmLocations': { other: '{count}つのLocationを要塞化し、ユニットを配置' },
  'screen.fortify.confirmBuildings': { other: '{count}つの建物を要塞化し、ユニットを配置' },
  'screen.fortify.confirmNone': '要塞化せずにユニットを配置',
  'screen.fortify.lockOpen': '要塞化した建物を確定',
  'screen.fortify.lockSecret': '要塞化した建物を確定(秘匿)',
  'screen.fire.noOwner': '所有者なし',
  'screen.fire.noUnits': 'Fire Groupにユニットがいません',
  'screen.fire.selectFirersFirst': 'まず射撃するユニットを選んでください',
  'screen.fire.entryAt': '{loc} に{label}',
  'screen.fire.preview': 'プレビュー: {label}',
  'screen.fire.fireWeapon': '{weapon} を射撃',
  'screen.fire.severalLevels':
    '敵ユニットが複数の階にいます: ヘクスを右クリックしてLocationを選んでください',
  'screen.fire.severalVehicles':
    'ここには敵車両が複数います: ヘクスを右クリックして狙う車両を選んでください',
  'screen.fire.severalAfvsFt':
    'ここにはAFVが複数います: ヘクスを右クリックして火炎放射器で攻撃するものを選んでください',
  'screen.fire.noVehicle': '狙える敵車両がいません',
  'screen.fire.needsVehicleShot': '準備中の射撃は歩兵が目標です: 取り消して、車両への射撃を選んでください',
  'screen.fire.atLoc': '{loc} を射撃',
  'screen.fire.atLocNames': '{loc} を射撃: {names}',
  'screen.fire.caveHint':
    '洞窟Locationはそれ自体が目標になります: 混乱していない敵ユニットのいない洞窟に対する、故障しなかったDCまたはFTの攻撃はそれを除去します。HE、DC、FTのKIAも同様です',
  'screen.fire.caveHintRule':
    '洞窟Locationはそれ自体が目標になります ({rule}): 混乱していない敵ユニットのいない洞窟に対する、故障しなかったDCまたはFTの攻撃はそれを除去します。HE、DC、FTのKIAも同様です',
  'screen.fire.possiblePillbox': '{hex} にあるかもしれないトーチカを射撃',
  'screen.fire.possiblePillboxHint':
    '見せられてはいないが存在を否定できないトーチカへのIFT攻撃: そこにあり、攻撃がその射界を通るなら、PTC以上(またはDefense Modificationで無効になった結果)でそれが明らかになり、内部が攻撃されます。NCAを通る場合、小火器、MG、IFEの射撃はNAです。トーチカの有無にかかわらず同じように表示されます (ASLRB B30.7, B30.113, A12.33)',
  'screen.snap.none': 'ここではスナップショットできません (ASLRB A8.15)',
  'screen.snap.label': 'スナップショット',
  'screen.snap.at': '{hexside}にスナップショット (½ FP、TEM・FFNAM・FFMOなし)',
  'screen.snap.hint':
    'スタックが越えた {hexside} ヘクスサイド全体(両端の角)に引く: Area Fire、進入したヘクスのTEMなし、FFNAM・FFMOなし、Residual FPなし (ASLRB A8.15)。',
  'screen.snap.hintLeftOut':
    'スタックが越えた {hexside} ヘクスサイド全体(両端の角)に引く: Area Fire、進入したヘクスのTEMなし、FFNAM・FFMOなし、Residual FPなし (ASLRB A8.15)。{units} はスナップショットできないため参加しません。',
  'screen.snap.preview': 'スナップショットをプレビュー',
  'screen.snap.previewHint': 'まずパネルにスナップショットのFP、列、DRMを表示',
  'screen.spray.label': 'Spraying Fire (A9.5)',
  'screen.spray.previewHint': 'まずパネルに各LocationのFP、列、DRMを表示',
  'screen.spray.hint': 'このLocationと隣接する1つを1回のDRで攻撃 (ASLRB A9.5)',
  'screen.firePreview.selectFirers': '射撃するユニットまたはSWを選択',
  'screen.firePreview.snap':
    '{hexside} にスナップショット: ½ FP(Area Fire)、TEM・FFNAM・FFMOなし。ヘクスサイドの両端の角に引く',
  'screen.firePreview.losLater': 'LOSとHindranceは射撃時に判定します',
  'screen.firePreview.firesWeapon': '{unit} は自身のFPではなく兵器を射撃します (SK1 4.0)',
  'screen.firePreview.heroFiresWeapon': '{unit} は自身のFPではなく兵器を射撃します (ASLRB A15.23)',
  'screen.firePreview.leftOut': '除外: {why}',
  'screen.firePreview.leftOutUnit': '除外: {unit}({why})',
  'screen.firePreview.leftOutMarked': '除外: {units}(既にFirst Fireマーク済み: {why})',
  'screen.firePreview.leftOutRange': '除外: {units}(射程外)',
  'screen.routHover.endHere': '敗走はここで終了可能',
  'screen.routHover.endViaMines':
    '敗走はここで終了可能。ただし既知地雷原を通る場合のみ: この経路を取る必要はありません (ASLRB B28.413)',
  'screen.routHover.overstacked': 'スタック超過 +{mf} MF (ASLRB A5.11。超過しても避難先、A10.51)',
  'screen.routHover.overstackedEndHere':
    '敗走はここで終了可能。スタック超過 +{mf} MF (ASLRB A5.11。超過しても避難先、A10.51)',
  'screen.routHover.overstackedEndViaMines':
    '敗走はここで終了可能。ただし既知地雷原を通る場合のみ: この経路を取る必要はありません (ASLRB B28.413)。スタック超過 +{mf} MF (ASLRB A5.11。超過しても避難先、A10.51)',
  'screen.dcHover.hill': '丘',
  'screen.dcHover.choose': 'DCを配置: クリックして {locs} を選択',
  'screen.dcHover.or': ' または ',
  'screen.dcHover.place': 'ここにDCを配置: {mf} MF',
  'screen.dcHover.placeVsAfv': 'ここにDCを配置: {mf} MF、{afv} に対して(先にPAATC)',
  'screen.moveHover.friendlyVehicle':
    '{hex}: {mp} MP、残り {left}。{vehicle} がいます: MPh終了前に移動しないと、どちらかがWreck面に裏返されます (SK4 3.3.2)',
  'screen.canister.vertex': '{vertex} 頂点へのCanister: プレビュー',
  'screen.canister.vertexTurn': '{vertex} 頂点へのCanister(Gunを旋回): プレビュー',
  'screen.canister.fire': '{vertex} にCanisterを射撃',
  'screen.canister.turnFire': 'Gunを旋回して {vertex} にCanisterを射撃',
  'screen.canister.fireHint': 'To Hitロールなし: 1回のIFT DRで頂点の全Locationを攻撃',
  'screen.canister.preview': '{vertex} へのCanisterをプレビュー',
  'screen.canister.none': 'ここにCanisterの頂点はありません',
  'screen.canister.noneHint':
    'Canisterは2ヘクスサイド先の頂点に射撃します: 番号付きの角を1つ選んでください',
  'screen.bypass.traceTo': '{hex} のLOSを{corner}の角へ引く',
  'screen.bypass.mapEdge': '{hexside}(マップ端)',
  'screen.bypass.bypass': '{hex} を {along} 沿いに{corner}の角までBypass · {mf} MF(残り {left})',
  'screen.bypass.onRound':
    '{hex} を {along} 沿いに{corner}の角までさらに回る · {mf} MF(残り {left})',
  'screen.bypass.tag': '{mf} MF',
  'screen.bypass.tagMore': '+{mf} MF',
  'screen.bypass.hint':
    '{text}。そこでは障害物のTEMなし。敵からOpen Groundの角が見えるならFFMO。スタックはBypassで移動を終えられません (ASLRB A4.32)',
  'screen.bypass.tracesTo': '{hex} の引き先',
  'screen.bypass.centre': 'ヘクス中心',
  'screen.bypass.centreHint':
    '中心点: スタックがBypassで到達したヘクスサイドをLOSが横切らない限り遮断 (ASLRB A4.34)',
  'screen.bypass.cornerHint':
    '{hexes} が接する角: スタックが沿って移動したヘクスサイドの角 (ASLRB A4.34)。LOS判定は1回、全射撃ヘクスが選び終えたときに行います (A6.11)',
  'screen.cz.badgeTimeUp': '{badge} · 時間切れ',
  'screen.cz.badgeLeft': '{badge} · {s}秒',
  'screen.cz.timeUp': '時間切れ: ウィンドウの制限時間が過ぎたため、事前指示が実行されます',
  'screen.cz.timeUpHeld':
    '時間切れ: ウィンドウの制限時間が過ぎたため、事前指示が実行されます(回答が時間内にサーバーに届いていればそれが使われます)',
  'screen.cz.choiceHint': '{title}。{hint}',
  'screen.cz.choiceHintHeld': '{title}。{hint} · ウィンドウが閉じるまで保留',
  'screen.cz.putOnTop': '{unit} を一番上に',
  'screen.cz.putOnTopHint':
    '一番上の駒は、このスタックへのLOSを持たない敵に見えるものです (ASLRB A12.16)。無料の行動です',
  'screen.cz.drop': '隠蔽を解除',
  'screen.cz.dropHintFull':
    'これらのユニットを敵に明かします(ASLRB A12.14: 所有者はどちらのプレイヤーターン中でもいつでも隠蔽を外せます)',
  'screen.cz.dropHint': 'これらのユニットを敵に明かします(SK4 8.3:「?」はいつでも外せます)',
  'screen.cz.orderHint': '事前指示。{hint}',
  'screen.cz.orders': '事前指示…',
  'screen.cz.ordersHint':
    '尋ねられないときに、このスタックとその隠匿ユニットが「?」ウィンドウにどう応じるか (ASLRB A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': '{who} をOverrun({mf} MF)',
  'screen.cz.overrunHint':
    '進入分を超えるMFを使わない歩兵のOVR (ASLRB A4.15。A4.15とA12.15へのQ&A): ここでOVR NTC。失敗するとスタックは戻されて終了。成功すると {who} は逃れるか戦わなければなりません。ここにいる他の実ユニットはまず明かされ、その後スタックは通常どおり押し戻されます (ASLRB A12.15)',
  'screen.cz.goBack': '戻る',
  'screen.cz.goBackHint':
    '{hex} へ押し戻し: MFはそこで消費され、MPhは終了。スタックは「?」を失います (ASLRB A12.15)',
  'screen.cz.strip': '正体を見せて「?」を剥がす',
  'screen.cz.stripHint':
    '自軍の隠蔽・隠匿ユニットが16ヘクス以内でこの「?」の行動を見ています: そのユニットは一時的に示され(「?」は維持)、移動側は「?」を失います (A12.14)',
  'screen.sniper.moveTag': 'スナイパー移動',
  'screen.bombard.hint':
    'マップをクリックして砲撃する区域を選びます: 盤全体、または隣接する半盤2枚({count}区域)。再度クリックするとそのヘクスを含む区域を順に切り替えます。',
  'screen.bombard.hintChosen':
    '{area}: {count}ヘクス(赤)。6回のdrで指定された列は免れ、それ以外の全ヘクスがチェックを受けます。再度クリックするとそのヘクスを含む別の区域になります。',
  'screen.bombard.fire': '{area} を砲撃',
  'screen.bombard.fireNone': '砲撃',
  'screen.bombard.fireHint':
    'Bombardmentを実行: 6回のdrで該当する列は免れ、区域内の他の各ヘクスがチェックを受けます (C1.81, C1.82)',
  'screen.bombard.pickFirst': 'まずマップ上で区域を選んでください',
  'screen.bombard.notInArea':
    'そのヘクスはBombardmentが対象にできるどの区域にも含まれません (C1.81)',
  'screen.bombard.areaBoard': '盤 {board}',
  'screen.bombard.areaWest': '盤 {a} と {b} の西半分 (A-Q)',
  'screen.bombard.areaEast': '盤 {a} と {b} の東半分 (Q-GG)',
  'screen.bombard.areaHalves': '半盤 {list}',
  'screen.boreSight.hint':
    'Scenario Defenderとして、各Gun、車両のMain Armament、MMG、HMG、軽迫撃砲ごとに1つのLocationをBore Sightできます(ここでは {count}、琥珀色): マップ上で1つ選び、次に緑のLocationをクリックします。そこへの自身のcrewによる射撃はCase M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon}: 緑のLocationをクリックしてBore Sight(自ヘクス外、LOS内、Normal Range内、最大16ヘクス)。別の兵器には別の琥珀色のヘクスをクリック (ASLRB C6.42)',
  'screen.boreSight.recorded': 'Bore Sight済み(使用するまであなただけに表示): {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': '解除',
  'screen.boreSight.clearHint': 'この兵器のBore Sight Locationを解除',
  'screen.boreSight.chooseGreen': '選んだ兵器の緑のLocationをクリックしてください',
  'screen.boreSight.pickWeapon': 'まず兵器を選んでください: 琥珀色のヘクスをクリック',
  'screen.boreSight.done': 'Bore Sighting完了',
  'screen.sniper.placeTag': 'スナイパー配置',
  'screen.sniper.reachBadge': { other: 'スナイパー · 6ヘクス以内の敵占拠ヘクス {count}' },
  'screen.sniper.chooseGreenTied':
    '緑のヘクスを選んでください: 等距離でTEMが最も低いヘクス (ASLRB A14.21)',
  'screen.sniper.chooseGreen': '緑のヘクスを選んでください (ASLRB A14.2)',
  'screen.sniper.orders': 'スナイパーの事前指示…',
  'screen.sniper.ordersHint':
    '尋ねられないときに自陣営がスナイパーウィンドウにどう応じるか: 自軍スナイパーの放棄、敵スナイパーの公開とスナイパーチェック (ASLRB A14.2, A14.21, A14.4)',
  'screen.search.leftOutTag': '除外',
  'screen.search.searchTag': '捜索',
  'screen.search.leftOutHint': '除外: クリックするとやはり捜索',
  'screen.search.searchedHint':
    '捜索: クリックで除外(Open Groundや直前に離れたヘクスを含め、どのAccessibleヘクスでも可。ASLRB A12.152)',
  'screen.search.confirmHint': '{label}: 各ヘクスの全Locationが明らかになります (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    other: 'ちょうど {count}ヘクスを除外: 最終dr (ASLRB A12.152)',
  },
  'screen.search.ownAlways': '{title} · {hex} は常に',
  'screen.search.theirChoice': '{side}が捜索するヘクスを選択中 · dr {dr}、{n} 除外',
  'screen.mopUp.theirGuard': '降伏: {side}が監視役を選択中',
  'screen.mopUp.guardTag': '監視 {unit}',
  'screen.mopUp.chooseGuard': '降伏: 監視役を選んでください (ASLRB A12.153)',
  'screen.mopUp.addTag': '追加',
  'screen.mopUp.addHint': '{unit} を追加: これも宣言し、TIになります (ASLRB A12.153)',
  'screen.mopUp.dropTag': '外す',
  'screen.mopUp.dropHint': 'このユニットを外す',
  'screen.mopUp.okTag': 'MOP UP',
  'screen.mopUp.okHint': '一緒に掃討: 各ユニットはTI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': '掃討しない',
  'screen.mopUp.outOfReach': { other: '掃討するユニット… · 届かない地上Location {count}' },
  'screen.mopUp.allInReach': '掃討するユニット… · 全Locationに届く',
  'screen.mopUp.group': '掃討…{where}',
  'screen.mopUp.unitEntry': '{unit}: {label}',
  'screen.mopUp.groupHint': '宣言するMMCを選んでください (ASLRB A12.153)',
  'screen.mapHandle.cancel': 'キャンセル',
  'screen.mapHandle.place': '配置',
  'screen.throw.whoThrows': '{label}: 誰が投げる?',
  'screen.throw.noMol': 'MOLなし: Fire Groupに戻る (Esc)',
  'screen.throw.noThrow': '投げない (Esc)',
  'screen.setDc.noSetting': 'セットしない (Esc)',
  'screen.setDc.leaderAssists': 'Set DC: leaderが補助する?',
  'screen.setDc.whoSets': 'Set DC: 誰がセットする?',
  'screen.setDc.badge': 'Set DC',
  'screen.setDc.badgeAt': 'Set DC({loc})',
  'screen.setDc.badgeHidden': '{badge} · 隠匿',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  'screen.setDc.noDetonator': '起爆者?',
  'screen.setDc.detonatorTag': { other: '{unit} · {count}ヘクス' },
  'screen.setDc.detonatorHint':
    '{unit} が {loc} のSet DCを起爆: 2–6ヘクス離れたLOS内から、NTCで、自軍の射撃フェイズまたはDefensive First Fire中に (ASLRB A23.7)。自陣営の記録に残り、敵には見えません',
  'screen.setDc.whoDetonates': 'Set DC: 誰が起爆する?',
  'screen.setDc.detonatorLine': '▸ {hex} のSet DCを起爆 · {range}ヘクス',
  'screen.setDc.keeps': '{unit} がSet DCの起爆能力を保持',
  'screen.setDc.keepsHint':
    'もう一方ではなくこのHSが {loc} のSet DCを起爆できることを記録します: もう一方のHSは起爆できません (ASLRB A23.7へのQ&A)',
  'screen.setDc.toLoc': 'Set DC: {loc} へ',
  'screen.setDc.toLocHint': '代わりにそのLocationにDCをセットします (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'Set DC: 起爆者を選ぶ…',
  'screen.setDc.chooseDetonatorHint':
    '次に起爆するユニットのハンドルをクリックします (ASLRB A23.7)',
  'screen.setDc.inTheOpen': 'Set DC: 公開配置',
  'screen.setDc.hidden': 'Set DC: 隠匿配置',
  'screen.setDc.inTheOpenHint': '敵は最初からこれを見ることができます (ASLRB A23.7)',
  'screen.setDc.hiddenHint': '捜索されるか起爆されるまで誰にも見えません (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'Set DC: 取り消す',
  'screen.ca.turret': '砲塔射界',
  'screen.ca.vehicle': '車両射界',
  'screen.ca.gun': '射界',
  'screen.ca.spine': '{what} {spine}',
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine}(現状のまま)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · 次に砲塔',
  'screen.ca.ringAsNowThen': '{what} {spine}(現状のまま) · 次に砲塔',
  'screen.commissar.onConfirm': '★ 確定時に {change} Commissar',
  'screen.oba.pending': '✸ {mission}: AFPh開始時に着弾',
  'screen.oba.drifted': '✸ {mission} 目標 · {distance} 逸脱',
  'screen.oba.onTarget': '✸ {mission} 目標 · 目標上',
  'screen.lane.chip': '{hex} に {fp} FP',
  'screen.lane.chipsGaps': '{chips}。{gaps} には届かない',
  'screen.lane.placeHint': 'ここにFire Lane {lane} を配置: {fp} (ASLRB A9.22)',
  'screen.lane.leftGlyph': '左',
  'screen.lane.rightGlyph': '右',
  'screen.lane.leftTag': '左',
  'screen.lane.rightTag': '右',
  'screen.lane.leftHint': 'Alternate Hex Grainの左側のヘクス (ASLRB A9.221)',
  'screen.lane.rightHint': 'Alternate Hex Grainの右側のヘクス (ASLRB A9.221)',
  'screen.lane.fieldOfFire': '{mg} の射界 (A9.21)',
  'screen.latw.desperation': 'Backblast: ここの全員に1 FP',
  'screen.rcl.backblastZone': 'Backblast Zone: 味方ユニットはTI (C12.3)',
  'screen.moveBadge.bypass': '{badge} · BYPASS',
  'screen.moveBadge.assault': '{badge} · ASSAULT MOVEMENT',
  'screen.moveBadge.road': '{badge} +1 道路',
  'screen.moveBadge.smokeTried': '{badge} · Smoke試行済み',
  'screen.moveBadge.smokeTriedSome': '{badge} · Smoke試行済み {tried}/{of}',
  'screen.ccWithdraw.tag': 'L{level}',
  'screen.ccWithdraw.tagCx': 'L{level} · CX',
  'screen.ccWithdraw.hint': '{hex} の{level}階へ離脱 (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': '{hex} の{level}階へ離脱(CXになります) (ASLRB A11.21)',
  'screen.surrender.badge': '降伏 · ホイール: 拒否',
  'screen.surrender.badgeMany': '降伏 · ホイール: 拒否',
  'screen.surrender.takePrisoner': '捕虜にする · 残り {room} US#',
  'screen.surrender.noRoom': '余裕なし',
  'screen.routMap.levelTag': 'L{level} · {mf} MF',
  'screen.routMap.levelHint': '{hex} の{level}階を目的地に指定: {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdictionの可能性',
  'screen.routMap.destination': '目的地',
  'screen.routMap.destinationLevel': '目的地 · {level}階',
  'screen.routMap.endViaMines': '敗走終了 · 地雷原経由(任意)',
  'screen.routMap.end': '敗走終了',
  'screen.routMap.upTag': '上 · L{level}',
  'screen.routMap.downTag': '下 · L{level}',
  'screen.routMap.downGround': '下',
  'screen.routMap.up': '{hex} の階段を上る (ASLRB B23.4)',
  'screen.routMap.down': '{hex} の階段を下りる (ASLRB B23.4)',
  'screen.routMap.upCrawl': '{hex} の階段を上る (ASLRB B23.4): 1 LocationのLow Crawl (A10.52)',
  'screen.routMap.downCrawl': '{hex} の階段を下りる (ASLRB B23.4): 1 LocationのLow Crawl (A10.52)',
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  'screen.smoke.plannedHint': '{unit} が {loc} に{kind}を投擲: クリックで投擲を取り消し',
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit}: {kind} exponent {exponent}、dr ≤ {need}: 次に投擲。琥珀色のヘクスをクリック',
  'screen.smoke.throwerHint':
    '{unit}: {kind} exponent {exponent}、dr ≤ {need}: クリックで次に投擲させる',
  'screen.smoke.throwTag': '投擲 · {mf} MF',
  'screen.smoke.throwHint':
    'スタック全体の {mf} MFでまとめて投擲。その後、防御側は射撃できます (ASLRB A4.2, A8.1)。Escで計画を取り消し',
  'screen.smoke.noWpThrower': 'スタック内にWPを投擲できるユニットがいません',
  'screen.smoke.noSmokeThrower': 'スタック内にSmokeを投擲できるユニットがいません',
  'screen.smoke.wheelTitle': '{unit} が {hex} に{kind}',
  'screen.smoke.intoLoc': '{loc} に{kind} · {mf} MF',
  'screen.smoke.intoLocUp': '{loc} に{kind} · {mf} MF · 上階',
  'screen.smoke.places': 'dr ≤ {need} で配置',
  'screen.smoke.placesUp':
    'dr ≤ {need} で配置。続くdrが1–3なら上階に、4–6ならスタック自身のLocationに置かれます (ASLRB A24.1)',
  'screen.smoke.reach':
    '{kind}手榴弾はスタック自身のヘクスか隣接ヘクスにのみ投擲できます (SK1 3.3)',
  'screen.dash.dashing': 'Dash中 → {hex}',
  'screen.dash.to': '{hex} へDash',
  'screen.dash.clickRoad':
    '{hex} へ渡る道路ヘクス、BypassでDashする番号付きの角、または道路の先の別の琥珀色のヘクスをクリックしてください (ASLRB A4.63)',
  'screen.dash.clickAmber': '道路の先の琥珀色のヘクスをクリックしてそこへDash (ASLRB A4.63)',
  'screen.dash.bypassText':
    '{road} をBypassしつつ {along} 沿いにDash、道路を横切って {to} へ · {mf} MF',
  'screen.dash.bypassTag': '{n} · Bypass {mf} MF',
  'screen.dash.bypassHint':
    '{text}。その角の道路Locationにいる間: そこへのFirst FireはArea Fire(兵器はCase J)、障害物のTEMなし (ASLRB A4.63, A4.34)',
  'screen.ovr.placeSmc':
    '琥珀色のヘクスのいずれかに置いてください: 自軍ユニットのいない隣接Accessible Locationで、他に選択肢がある限り地雷原、鉄条網、Open Groundは不可 (ASLRB A4.151)',
  'screen.ovr.none': 'そこでは歩兵のOVRはできません',
  'screen.hw.clickHelp':
    '目標には敵ヘクスを、ユニットを選ぶには自軍ヘクスを、方向にはHW Direction駒をクリックしてください',
  'screen.hw.severalLocations':
    'そこには複数のLocationがあります: ホイールで1つ選んでください(ヘクスを右クリック)',
  'screen.hw.cancelDraft': '人海突撃を取り消す',
  'screen.hw.cancelDraftHint': '下書きを片付けます: 何も宣言されません',
  'screen.hw.openBy': '{label}({leader})',
  'screen.banzai.clickHelp':
    '目標には敵ヘクスを、ユニットを選ぶには自軍ヘクスをクリックしてください',
  'screen.dcWheel.title': '{hex} にDC',
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': '{hex} のトーチカにDC({dm}、{mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    'トーチカに対して配置: AFPhにCAのDefense Modificationで内部を攻撃し、オリジナルKIA(その数値+2)以上でトーチカを除去します (ASLRB B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'トーチカに対して配置: AFPhにNCAのDefense Modificationで内部を攻撃し、オリジナルKIA(その数値+2)以上でトーチカを除去します (ASLRB B30.31, B30.92)',
  'screen.dcWheel.intoLoc': '{loc} にDC',
  'screen.dcWheel.onHill': '{hex}(丘)にDC',
  'screen.dcWheel.onLoc': '{hex}({loc})にDC',
  'screen.dcWheel.locHint':
    'そのLocationにDCを配置: Advancing Fire Phaseにそこにいる全てを攻撃します',
  'screen.dcWheel.onHexMf': '{hex} にDC · {mf} MF',
  'screen.dcWheel.placeHint':
    'LocationにDCを配置: Advancing Fire Phaseにそこにいる全てを攻撃します (30 FP)',
  'screen.dcWheel.placeHintFortified':
    'LocationにDCを配置: Advancing Fire Phaseにそこにいる全てを攻撃します(30 FP、要塞化TEM)',
  'screen.dcWheel.breach': '{hex}/{from} に突破口 · 1 MF',
  'screen.dcWheel.breachHintKnown':
    'ヘクスサイドに対してDCを配置: AFPhにNMC以上で突破口を開き、同じDRで内部のユニットをArea Fireとして攻撃します。以後、歩兵はそこから進入できます (ASLRB B23.9221)',
  'screen.dcWheel.breachHint':
    'Locationが要塞化されているか分からないままヘクスサイドに対してDCを配置: AFPhのDRには要塞化TEMが適用されます。NMC以上で要塞化Locationを突破口を開いてそれを明かすか、要塞化されていないことを明かします。同じDRで内部のユニットをArea Fireとして攻撃します (ASLRB B23.9221)',
  'screen.moveWheel.into': '{hex} へ',
  'screen.moveWheel.bunker': '塹壕沿いにバンカーへ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'バンカーを塹壕とみなす: 1 MF、FFNAM・FFMO・スナップショットなし (ASLRB B30.8, B27.54)',
  'screen.moveWheel.intoMf': '{hex} へ({mf} MF)',
  'screen.moveWheel.groundHint': 'ヘクスの地上、トーチカの外へ',
  'screen.moveWheel.minimumMoveHint':
    'MPh全体で1ヘクス、コストを問わず。全コストを消費したものとみなします (ASLRB A4.134)',
  'screen.advance.into': '{hex} へAdvance',
  'screen.advance.onTop': '{name}の上',
  'screen.advance.beneath': '{name}の下へAdvance',
  'screen.advance.beneathHint':
    '直ちにその下へ。敵が保持しているものも含む: 収容力は陣営ごと (ASLRB B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'Bog Checkなし(ダミースタック)',
  'screen.woodsEntry.bog': 'Bog Check {drm} DRM',
  'screen.woodsEntry.half': 'MPの半分で進入({mp} MP)',
  'screen.woodsEntry.halfHint': '{bog}。その後残り {left} MP ({rule})',
  'screen.woodsEntry.all': '全MPで進入({mp} MP)',
  'screen.woodsEntry.allHint': '{bog}。残りの全MPを使いますが、停止することもできます ({rule})',
  'screen.pushWheel.title': '{hex} へ押し進む',
  'screen.pushWheel.push': '{where}押し進む({mf} MF、DRM {drm})',
  'screen.pushWheel.lowAmmo': '{gun} に弾薬不足を置き、{where}押し進む({mf} MF、DRM {drm})',
  'screen.pushWheel.road': '道路沿いに',
  'screen.pushWheel.woods': '森の中へ',
  'screen.pushWheel.pushHint': 'このヘクスのManhandling DRを行います。',
  'screen.pushWheel.lowAmmoHint':
    'DRの前にGunに弾薬不足駒を置く: このDRと以後すべてのManhandling DRに-2。B#はX#になり、新しいB#は1つ小さくなります (ASLRB C10.3, D3.71)。',
  'screen.roadOrWoods.road': '道路沿いに({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    '道路ボーナスを維持。Defensive First Fireに対しては、このヘクスでLOSが道路上に留まる射撃者から-1 FFMO ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': '果樹園へ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'Open Groundではない: FFMOなし。道路ボーナスは失います (SK4 1.1.1 Roads, ASLRB B3.43)',
  'screen.roadOrWoods.roadRoutHint':
    'ここではInterdictionを受け得ます。敵が木々越しにヘクスを見ている場合を除く ({rule})',
  'screen.roadOrWoods.roadHint':
    '道路ボーナスを維持。Defensive First Fireに対しては森のTEMなし、-1 FFMO。射撃者が木々越しにヘクスを見ている場合を除く ({rule})',
  'screen.roadOrWoods.woods': '森へ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'ここではInterdictionを受けません ({rule})',
  'screen.roadOrWoods.woodsHint':
    'Defensive First Fireに対し森のTEM +1。道路ボーナスは失います ({rule})',
  'screen.firstFire.wireExit':
    '敵ユニットが {where} で鉄条網脱出drを行いました: {drs} (ASLRB B26.4)。',
  'screen.firstFire.mines': '{where} を移動中の敵ユニットは地雷原攻撃({attacks})を生き延びました。',
  'screen.firstFire.mineLeaving': '{hex} から出る際',
  'screen.firstFire.mineEntering': '{hex} に入る際',
  'screen.firstFire.minesJoin': 'と',
  'screen.firstFire.roadblock':
    '敵ユニットが路上障害物 {roadblock} を越えて {where} に入ろうとしています(+1 MF。Wall Advantageを持たない射撃者に対しては壁のTEM +2、ASLRB B29.3, B9.31)。',
  'screen.firstFire.goingBeneath':
    '敵ユニットが {where} の{name}の下に入ろうとしています(入れば+2 TEM、FFMOなし、ASLRB B27.3, B27.42)。',
  'screen.firstFire.climbingOut':
    '敵ユニットが {where} の{name}から出ようとしています(上ではTEMなし。Open GroundではFFMO、ASLRB B27.42)。',
  'screen.firstFire.moving': '敵ユニットが {where} を移動中です。',
  'screen.firstFire.movingBeneath':
    '敵ユニットが {where} で{name}の下を移動中です(+2 TEM、FFMOなし)。',
  'screen.firstFire.unitsMoving': { other: '敵の{units}が {where} を移動中です。' },
  'screen.firstFire.unitsMovingBeneath': {
    other: '敵の{units}が {where} で{name}の下を移動中です(+2 TEM、FFMOなし)。',
  },
  'screen.firstFire.concealedUnits': { other: '隠蔽状態のユニット {count}' },
  'screen.firstFire.hwOver':
    '人海突撃インパルス終了: HWユニットがいる各Locationごとに1つずつ射撃できます (ASLRB D14.32)。自軍のLocationに進入された場所での義務的TPBFが他より優先され (A8.312)、残りは任意の順です。現在は {hex}。ここが終わったらパス。',
  'screen.firstFire.hwOverOthers':
    '人海突撃インパルス終了: HWユニットがいる各Locationごとに1つずつ射撃できます (ASLRB D14.32)。自軍のLocationに進入された場所での義務的TPBFが他より優先され (A8.312)、残りは任意の順です。現在は {hex}。先に {hexes} を射撃するにはそのヘクスを右クリック。ここが終わったらパス。',
  'screen.firstFire.banzaiOver':
    'Banzaiインパルス終了: どのBanzaiユニットにも1ヘクスずつ射撃できます (SK4 8.1.8.6)。現在は {hex}。ここが終わったらパス。',
  'screen.firstFire.banzaiOverOthers':
    'Banzaiインパルス終了: どのBanzaiユニットにも1ヘクスずつ射撃できます (SK4 8.1.8.6)。現在は {hex}。先に {hexes} を射撃するには、射撃ユニットを宣言してそのヘクスを右クリック。ここが終わったらパス。',
  'screen.firstFire.ending':
    '敵ユニットが移動力を残して {hex} で停止しました: 他のユニットが移動する前に、そこで射撃する最後の機会です (SK1 3.3.1)。射撃ユニットを選び(Shiftクリックでヘクス、チェックでユニット)、スタックを右クリック(または長押し): {fire} またはパス。',
  'screen.firstFire.select':
    '射撃ユニットを選び(Shiftクリックでヘクス、チェックでユニット)、移動中のスタックを右クリック(または長押し): {fire} またはパスして移動を続けさせます。',
  'screen.firstFire.fire': '射撃!',
  'screen.firstFire.motionHint':
    'または車両は射撃の代わりにMotionを試みられます (SK4 3.3.2.1): 移動側がそのLOS内で消費したMP以下のdrでMotionになり、向きを変えられます。',
  'screen.firstFire.motionAttempt': 'Motion試行: {vehicle} {arrow} dr ≤ {mp}',
  'screen.firstFire.rofChoice':
    '{weapons} はROFを維持: 再度射撃する(マークされないまま)か、ROFを放棄してその攻撃のResidual FPを {hex} に残します (SK1 3.3.1)。パスすると維持します。',
  'screen.list.and': '{list}、{last}',
  'screen.beneath.enter': '{hex} に進入',
  'screen.beneath.enterMf': '{hex} に進入({mf} MF)',
  'screen.beneath.onTopHint': '{name}の上: First FireとFFMOは通常どおり',
  'screen.beneath.alongTrench': '塹壕沿いに {hex} へ({mf} MF)',
  'screen.beneath.goBeneath': '進入して{name}の下に入る({mf} MF)',
  'screen.beneath.alongTrenchHint':
    '連結した塹壕: 地形を問わず1 MF、ずっと下にいる扱い、FFNAM・FFMO・スナップショットなし (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    '1回の消費: 途中でFirst Fireなし、下に入れば+2 TEM、FFMOなし。進入時のResidual FPとスナップショットは適用されます (ASLRB B27.4)',
  'screen.minefield.enter': '{hex} に進入(地雷原攻撃)',
  'screen.minefield.enterMf': '{hex} に進入(地雷原攻撃) · {cost} MF',
  'screen.minefield.enterMp': '{hex} に進入(地雷原攻撃) · {cost} MP',
  'screen.minefield.enterHint':
    '地雷原は進入時にスタックを攻撃し、出るときにも再度攻撃します (ASLRB B28.41)',
  'screen.minefield.tb': 'TB沿いに進入(MF 2倍、攻撃なし、First Fireに−1)',
  'screen.minefield.tbCost': 'TB沿いに進入(MF 2倍、攻撃なし、First Fireに−1) · {cost}',
  'screen.minefield.tbVehicle': 'TB沿いに進入(MP 2倍、攻撃なし)',
  'screen.minefield.tbVehicleCost': 'TB沿いに進入(MP 2倍、攻撃なし) · {cost}',
  'screen.minefield.tbHint':
    'Trail Breakのヘクスサイドを越えるには通常の2倍のコスト、地雷原攻撃なし (ASLRB B28.61, B13.4212)',
  'screen.minefield.clear': '進入して除去(全MF、TI、部分TB)',
  'screen.minefield.notFromHere': 'ここからではない',
  'screen.minefield.tbToward': '{hex} 方向へTBを出す',
  'screen.minefield.tbTowardSide': 'ヘクスサイド {side} 方向へTBを出す',
  'screen.minefield.tbTowardHint': '除去できれば、{hex} ヘクスサイドからこちらへのTrail Break',
  'screen.minefield.clearHint':
    '攻撃なし: 進入に全MFを消費、TI。CCPh終了時に最終DR ≤ 2でTBを配置 (ASLRB B24.74)',
  'screen.routWheel.into': '{hex} へ敗走',
  'screen.routWheel.groundHint':
    'ヘクスの地上、トーチカの外へ: 地形に応じてInterdictionを受け得ます',
  'screen.routWheel.beneath': '{name}の下へ敗走(+{mf} MF)',
  'screen.routWheel.beneathHint':
    '進入時に追加MFを支払う: このヘクスではInterdictionなし (ASLRB B27.41)',
  'screen.routWheel.pillbox': 'トーチカへ敗走(+{mf} MF、ここではInterdictionなし)',
  'screen.routWheel.pillboxHint':
    '敗走上は建物扱い: ヘクスとトーチカへ1回の消費で入るため、このヘクスでInterdictionなし。そのMFは最寄りの建物への計算に含めません (ASLRB B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint': '{name}の上でヘクスを通過: 地形に応じてInterdictionを受け得ます',
  'screen.routWheel.intoLoc': '{loc} へ敗走',
  'screen.routWheel.connectionHint': 'このフェイズ唯一の行動: 敗走はそこで終わります (S70 SSR 2)',
  'screen.routWheel.caveHint': '洞窟Locationへ (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'トーチカから敗走 · 1 MF',
  'screen.routWheel.intoPillbox': 'トーチカへ敗走 · 1 MF',
  'screen.routWheel.outOfPillboxHint': 'ヘクスの地上へ出て、さらに先へ (ASLRB B30.4)',
  'screen.routWheel.intoPillboxHint':
    '敗走と回復では建物扱い: 内部の混乱したユニットは敗走を強制されません (ASLRB B30.5)',
  'screen.routWheel.stairsUp': '階段で{level}階へ上る · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': '階段で{level}階へ下りる · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': '階段を下りる · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    'このヘクスの別のLocationへの敗走ステップ(ASLRB A10.51: 敗走はLocation単位。B23.4: 階段)',
  'screen.routWheel.stopHere': 'ここで止まる',
  'screen.routWheel.stopHereHint': 'この建物か森のヘクスで敗走を終える',
  'screen.routWheel.endHere': 'ここで敗走終了',
  'screen.routWheel.endHereHint':
    '地雷原でHSに減少: 敗走を続けるか、ここで終えられます (ASLRB B28.413)',
  'screen.routWheel.wire': '鉄条網脱出dr(鉄条網の下に入る)',
  'screen.routWheel.wireHint':
    'ダイス1個: その数の敗走MFで下に入る。残りMFを超えれば上で引っかかる (ASLRB B26.41)',
  'screen.routWheel.intoHint': '敗走はこのヘクスへ続きます',
  'screen.routWheel.routOn': '敗走を続ける… 琥珀色のヘクスをクリック',
  'screen.routWheel.notReachedEnds':
    '終了できる建物や森のヘクス({ends}、ROUT END表示)にまだ達していません: 琥珀色のヘクスが次に行ける場所です',
  'screen.routWheel.notReached':
    '終了できる建物や森のヘクス(ROUT END表示)にまだ達していません: 琥珀色のヘクスが次に行ける場所です',
  'screen.routWheel.rout': '{unit} を敗走',
  'screen.routWheel.stay': 'ここに留まる',
  'screen.routWheel.mustRout': '敗走必須: {reason}',
  'screen.routWheel.inPillbox': '敗走は強制されません: トーチカ内 (ASLRB B30.5)。DMにはなり得ます',
  'screen.routWheel.noRout': '敗走しない',
  'screen.routWheel.noHex': '敗走先のヘクスなし',
  'screen.routWheel.noHexHint': 'このフェイズに合法な敗走はありません',
  'screen.routWheel.alone': '単独で敗走… ヘクスをクリック',
  'screen.routWheel.clickHex': '敗走… ヘクスをクリック',
  'screen.routWheel.clickHexHint':
    '選択すると琥珀色のヘクスが行き先として表示されます。1つクリックしてください',
  'screen.routWheel.withLeader': '{leader} と共に敗走… ヘクスをクリック',
  'screen.routWheel.withLeaderHint':
    'leaderも共に敗走: そのDRMはInterdictionの士気チェックを助けますが、失敗するとleaderは死亡します',
  'screen.routWheel.withLeaderWoundedHint':
    'leaderも共に敗走: そのDRMはInterdictionの士気チェックを助けますが、失敗するとleaderは死亡します。負傷しているため、2つは彼の3 MFが届く範囲までしか敗走できません (SK1 3.6)',
  'screen.routWheel.withLeaderShortHint':
    'leaderも共に敗走: そのDRMはInterdictionの士気チェックを助けますが、失敗するとleaderは死亡します。SW(または負傷)でMFが減っているため、2つは彼のMFが届く範囲までしか敗走できません (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': '{leader} と共に敗走',
  'screen.routWheel.mustRoutUnit': '{unit}(敗走必須)',
  'screen.routWheel.cannotRout': '敗走できません: {why}',
  'screen.routWheel.mayRout': '敗走しても留まってもよい',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'クリックでの敗走にLow Crawlを使う',
  'screen.routWheel.select': '敗走するユニットを選択',
  'screen.routWheel.selectHint':
    'ここで最初の混乱したユニットと、同行するleaderを選びます(SK1 3.6: ユニットは1つずつ敗走)',
  'screen.loc.cave': '{hex} の洞窟',
  'screen.loc.connection': 'Connection Location',
  'screen.loc.pillbox': 'トーチカ',
  'screen.loc.level': '{level}階',
  'screen.loc.outsidePillbox': 'トーチカの外',
  'screen.loc.ground': '地上階',
  'screen.preview.hint': 'まずパネルにFP、列、DRMを表示',
  'screen.preview.attack': '攻撃をプレビュー',
  'screen.preview.attackAt': '攻撃をプレビュー · {label}',
  'screen.preview.pillbox': 'トーチカ',
  'screen.preview.pillboxUnknown': 'トーチカ(内部不明)',
  'screen.preview.pillboxNames': 'トーチカ: {names}',
  'screen.preview.outsideNames': 'トーチカの外: {names}',
  'screen.preview.locNames': '{loc}: {names}',
  'screen.preview.pillboxOnly': 'トーチカのみに影響 (ASLRB B30.34)。{hint}',
  'screen.preview.outsideOnly': 'トーチカの外のユニットのみに影響 (ASLRB B30.34)。{hint}',
  'screen.preview.sprayLoc': '{hex}: {fp} FP → {column} 列 · DRM {drm}',
  'screen.preview.headline': '{fp} FP → {column} 列 · DRM {drm}',
  'screen.preview.residualOnly': 'ここに移動中のユニットなし: Residual FPのみ (A9.52)',
  'screen.connection.moveThese': 'この {n} ユニットを外へ移動…',
  'screen.connection.moveUnit': '{unit} を外へ移動…',
  'screen.connection.into': '{loc} へ · 全MF',
  'screen.connection.intoHint': '隠蔽状態で出現します (S70 SSR 2)',
  'screen.connection.advance': '{loc} へAdvance',
  'screen.connection.rout': '{unit} を {loc} へ敗走',
  'screen.connection.setUpHere': '{unit} をここに配置',
  'screen.connection.setUpGroup': '{n} ユニットをここに配置',
  'screen.move.end': '移動終了',
  'screen.move.cancel': '移動を取り消す',
  'screen.move.cancelHint': 'まだMFを消費していません: このフェイズ中に後で移動できます',
  'screen.scenarioChoice.fallback': 'シナリオの選択',
  'screen.scenarioChoice.resolveFirst': '先に {rule} を解決してください',
  'screen.scenarioChoice.resolveHint':
    'フェイズを続ける前に、命令パネルで「drを行う」か「このターンは行わない」を選んでください。',
  'screen.wheel.selectStack': 'スタックを選択',
  'screen.wheel.selectStackHint': 'ここの全ユニットを選択',
  'screen.gun.turnAndFire': '砲塔を旋回してこのヘクスを射撃',
  'screen.gun.fireHere': 'このヘクスを射撃',
  'screen.gun.turnAndFireHint': '目標は砲塔射界の外です: まず砲塔が旋回します(To Hit DRM)',
  'screen.gun.fireHereHint': 'このヘクスに対してTo Hitをロール',
  'screen.gun.preview': '射撃をプレビュー',
  'screen.gun.previewHint': 'まずパネルにTo Hit数とDRMを表示',
  'screen.gun.cancel': '射撃を取り消す',
  'screen.bff.fireMgs': 'このヘクスにMGを射撃',
  'screen.bff.fireMgsHint':
    'MPh中はFP半減、停止していなければ1/4。射界が目標を外れるMGは射撃しません (SK4 3.3.2.2, 7.8)',
  'screen.bff.cancel': 'MG射撃を取り消す',
  'screen.bff.group': 'Bounding First Fire…',
  'screen.bff.groupHint':
    '移動中に射撃: MAは目標のLOS内で消費したMPに応じて +{from}〜+{to}(先に停止しないと小さい方のダイスが2回数えられる)。MGはFP半減、停止していなければ1/4',
  'screen.bff.mgsHint':
    'MPh中はFP半減(停止していなければ1/4)。次に目標ヘクスをクリック。MGを射撃するとAdvancing Fire Phaseを失います。',
  'screen.bff.mgsHintMany':
    'MPh中はFP半減(停止していなければ1/4)。次に目標ヘクスをクリック。MGを射撃するとAdvancing Fire Phaseを失います。射界が目標を外れるMGは射撃しません。',
  'screen.bff.mgs': 'MG({mgs})…',
  'screen.bff.mgOnly': '{mg} のみ…',
  'screen.setupLevel.cave': '洞窟に配置',
  'screen.setupLevel.pillbox': { other: 'トーチカ内に配置(Squad {count}個分の収容力)' },
  'screen.setupLevel.level': '{level}階に配置',
  'screen.setupLevel.hill': '丘の上に配置',
  'screen.setupLevel.outsidePillbox': 'トーチカの外に配置',
  'screen.setupLevel.ground': '地上階に配置',
  'screen.setupLevel.hint': '{who} を{where}。一部だけ動かすにはスタックカードでユニットにチェック',
  'screen.setupLevel.pickedHint': '{who} を{where}。このヘクスだけが変わります。その後すべての駒の選択が解除されます。',
  'screen.setupLevel.theseUnits': 'この {n} ユニット',
  'screen.setupLevel.inCave': '洞窟Location内、洞窟駒の下へ(+2 TEM。S70 SSR 2)',
  'screen.setupLevel.inPillbox': 'トーチカ内、独立したLocationへ (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label}: {level}階',
  'screen.setup.concealGround': '{label}: 地上階',
  'screen.setupLevel.onLevel': '建物の{level}階へ(Level駒、ASLRB B23.421)',
  'screen.setupLevel.onGround': '地上階へ',
  'screen.setupHide.ssr': 'SSR',
  'screen.setupHide.fieldPhone': 'ASLRB C1.23: Field Phoneとその観測者',
  'screen.setupHide.showUnit':
    '{unit} とその兵器を公開: 隠匿ユニットは射撃・移動したとき、または敵ユニットがそのヘクスに進入するか進入を試みたときにマップ上に置かれます ({rule})',
  'screen.setupHide.hideUnit':
    '{unit} とその兵器を隠匿: 隠匿ユニットは射撃・移動したとき、または敵ユニットがそのヘクスに進入するか進入を試みたときにマップ上に置かれます ({rule})',
  'screen.setupHide.showStack':
    'このスタックとその兵器を公開: 隠匿ユニットは射撃・移動したとき、または敵ユニットがそのヘクスに進入するか進入を試みたときにマップ上に置かれます ({rule})',
  'screen.setupHide.hideStack':
    'このスタックとその兵器を隠匿: 隠匿ユニットは射撃・移動したとき、または敵ユニットがそのヘクスに進入するか進入を試みたときにマップ上に置かれます ({rule})',
  'screen.setupHide.gunHip': '{hint}。Gunはcrewと共にHIPで隠匿され (SK4 6.4)、割当には含まれません',
  'screen.setupHide.gunHipFull':
    '{hint}。EmplacedのGunは操作するcrewと共にHIPで隠匿され (ASLRB A12.34)、割当には含まれません',
  'screen.setupHide.quota': { other: '{hint}。これまでにSquad換算 {count} 中 {se} を隠匿' },
  'screen.fortSetup.inTheOpen': '{name}: 公開配置',
  'screen.fortSetup.hidden': '{name}: 隠匿配置',
  'screen.fortSetup.knownMinesHint':
    '既知地雷原・ダミー地雷原は盤上に置かれます (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint': '地雷原は記録式で、攻撃するまで盤上に置かれません (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': '誰にでも見えるように盤上に置く',
  'screen.fortSetup.hiddenHint':
    'Good Orderの敵ユニットが16ヘクス以内(Concealment Terrain外なら任意の距離)でLOSを持つか、内部のユニットが隠蔽を失うか、そのTEMが主張されるまで隠匿 (ASLRB A12.33)',
  'screen.fortSetup.roadblockSide': '路上障害物: ヘクスサイドを選ぶ…',
  'screen.fortSetup.roadblockSideHint':
    '塞ぐ道路ヘクスサイド: マップ上で1つ選んでください (ASLRB B29.1)',
  'screen.fortSetup.pillboxFace': 'トーチカ: 向き…',
  'screen.fortSetup.pillboxFaceHint': '射界: {arc} · マップ上でヘクススパインを選択 (ASLRB B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    '射界: 未設定 · マップ上でヘクススパインを選択 (ASLRB B30.1)',
  'screen.fortSetup.takeBack': '{name} を取り消す',
  'screen.fortSetup.takeBackHint': 'トレイに戻す',
  'screen.setupBeneath.onTopWire': '鉄条網の上に配置',
  'screen.setupBeneath.onTop': '{name}の上に配置',
  'screen.setupBeneath.beneathWire': '鉄条網の下に配置',
  'screen.setupBeneath.inFoxhole': { other: 'タコツボ内に配置(Squad {count}個分の収容力)' },
  'screen.setupBeneath.beneath': '{name}の下に配置',
  'screen.setupBeneath.whereOnTopWire': '駒の上、その外側へ (ASLRB B26.4)',
  'screen.setupBeneath.whereBeneathWire': '鉄条網の下へ (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole': '駒の上、その外側へ (ASLRB B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    other: 'タコツボ内へ(Squad {count}個分の収容力) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': '駒の上、その外側へ (ASLRB B27.51)',
  'screen.setupBeneath.whereBeneath': '{name}の下へ (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle}: {name}の上',
  'screen.setupBeneath.vehicleBeneath': '{vehicle}: {name}の下',
  'screen.setupBeneath.vehicleOnTopHint':
    '上に戻す: 移動できますが、塹壕ヘクスでVCAを変える装軌車両はBog Checkを行います (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    '{name}の下: ハルダウンで、移動しません(Start MP、VCA変更、Motionなし)。歩兵の収容力には含まれません (ASLRB B27.51, B27.52)',
  'screen.dummy.add': 'ダミー「?」を追加(「?」残り {left}/{total})',
  'screen.dummy.addStack': 'ダミースタックを追加(「?」2個)(「?」残り {left}/{total})',
  'screen.dummy.notTerrain':
    'Terrain Chartに赤で記載された地形ではありません: OBの「?」は置けません (ASLRB A12.12)',
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here':
    'ここには⅝"ダミースタックがあります: ½"の「?」は置けません (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': '「?」が足りません: OBは {total} 個です',
  'screen.dummy.notEnoughObStack':
    '「?」が足りません: OBは {total} 個で、ダミースタックには2個必要です(A12.1 脚注18)',
  'screen.dummy.addHint':
    '下に何もない「?」: 敵に見破られるまで実ユニットがいるかのように移動します (ASLRB A12.11)',
  'screen.dummy.takeBack': 'ダミー「?」を取り消す',
  'screen.dummy.loneBack': '「?」は単独では置けません: 両方とも戻ります(A12.1 脚注18)',
  'screen.dummy.oneBackTray': '「?」を1つトレイに戻す',
  'screen.dummy.oneBack': '「?」を1つ戻す',
  'screen.dummy.notEnoughEntering': '「?」が足りません: 進入する部隊が持つのは {total} 個です',
  'screen.dummy.notEnoughEnteringStack':
    '「?」が足りません: 進入する部隊が持つのは {total} 個で、ダミースタックには2個必要です(A12.1 脚注18)',
  'screen.dummy.addEnteringHint':
    '下に何もないOBの「?」。このターンのみ、これらの増援と共に進入します (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    '⅝"ダミースタックのLocationには、他の「?」もその下のユニットも置けません (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    '車両として⅝"ダミースタック(「?」2個)を追加(「?」残り {left}/{total})',
  'screen.dummy.add58VehicleHint':
    '下に何もない⅝"の「?」2個で、車両であると主張します。このターンのみ、これらの増援と共に進入します (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'ダミースタックに⅝"の「?」を追加',
  'screen.dummy.noneLeftEntering': '「?」が残っていません: 進入する部隊が持つのは {total} 個です',
  'screen.dummy.add58Hint': 'スタックに⅝"の「?」をもう1つ (ASLRB A12.11)',
  'screen.dummy.takeBack58': '⅝"の「?」を取り消す',
  'screen.dummy.oneBack58': '⅝"の「?」を1つ戻す',
  'screen.vehicleSetup.faceVehicle': '{vehicle} の向き…',
  'screen.vehicleSetup.face': '向き…',
  'screen.vehicleSetup.vcaHint': '車両射界: {spine} · マップ上でヘクススパインを選択',
  'screen.vehicleSetup.tcaHint': '砲塔射界: {spine} · マップ上でヘクススパインを選択',
  'screen.vehicleSetup.ceHint':
    'CE: crewの視界と射撃が向上する(BUのTo Hit +1なし、道路移動率½ MP)が、被弾し得る(+2 DRM)。BU: AFVと同じ場合を除き射撃から安全 (SK4 7.7)',
  'screen.vehicleSetup.notDugIn': '非壕内',
  'screen.vehicleSetup.digIn': '壕に入れる',
  'screen.vehicleSetup.digInHint':
    '壕に入ったAFVは初期配置ヘクスから移動せず、VCAも変えません。それに対するTo Hitは +{drm}、車体命中はすべて外れ扱い ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'ここにSmoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'DR ≤ {n}(BU +1、停止していなければ +2、経路上のHindranceも加算)で1 MPを使いここにDispersed Smoke (+2) を配置。失敗してもコストなし ({rule})',
  'screen.vehicleMove.moveWaiter': '{vehicle} を移動',
  'screen.vehicleMove.stillMoving': {
    other: '{mover} はまだ移動中です: 先にその移動を終えてください',
  },
  'screen.vehicleMove.endMovers': '{mover} の移動を終了',
  'screen.vehicleMove.endMoversHint': '{mover} が移動を終え、その後この車両が移動できます',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} は残りMPをここでDelayとして消費して移動を終え、その後この車両が移動できます',
  'screen.vehicleMove.movesAs': '…として移動',
  'screen.vehicleMove.movesAsHint':
    '車両を主張する5/8"ダミースタックは、まだプレイ中の自陣営の車両タイプ1つとして走行します (ASLRB A12.11)',
  'screen.vehicleMove.start': '発進 (1 MP)',
  'screen.vehicleMove.startAgain': '再発進 (1 MP)',
  'screen.vehicleMove.carryOn': '続行(Motion中)',
  'screen.vehicleMove.startLower': '発進 (1 MP)',
  'screen.vehicleMove.bogHint':
    'Bog脱出の試み: 色付き×白のdrのMPで発進。色付き5でMire、6でImmobilized (SK4 7.6)',
  'screen.vehicleMove.redMpHint': '赤MP: 発進のたびにMechanical Reliability DR (SK4 3.3.2)',
  'screen.vehicleMove.startHint': '次に前方の緑のヘクスをクリック。別方向へ行くには車体を旋回',
  'screen.vehicleMove.stayPut': 'その場に留まる(発進MPなし)',
  'screen.towing.withSmc': '({units} と共に)',
  'screen.towing.limber': '{gun} をリンバーに連結',
  'screen.towing.limberHint':
    'crewが牽引のためにリンバーに連結します (ASLRB C10.2): どちらもこのプレイヤーターンの残りは射撃不可。その後マップ上で射界を選択(現在のスパインならそのまま)',
  'screen.towing.unlimber': '{gun} をリンバーから外す',
  'screen.towing.unlimberHint':
    'crewがリンバーから外して再び通常射撃できるようにします (ASLRB C10.2): どちらもこのプレイヤーターンの残りは射撃不可。その後マップ上で射界を選択',
  'screen.towing.hook': '{gun} を連結',
  'screen.towing.hookLoad': '{gun} を連結してcrewを乗せる',
  'screen.towing.hookHint':
    '車両のMPの半分、丸囲みM#なら2/3 (ASLRB C10.11)。Defensive First Fireの後、crewがまだpinnedでなくGood Orderなら実行。Gun、crew、車両はTIになります。マップ上でGunの射界を選択',
  'screen.towing.unhook': '{gun} を切り離す',
  'screen.towing.unhookHint':
    '車両のMPの半分、丸囲みM#なら2/3 (ASLRB C10.12): 乗っているcrewまたはHSはGunと共に降ります。GunはTIで、このプレイヤーターンは押せません。マップ上で射界を選択',
  'screen.towing.abandon': '{vehicle} を放棄',
  'screen.towing.abandonHint':
    'Inherent crewはGood Orderで脱出し、車両はAbandonedになります (ASLRB D5.41)。Passengerはその下に降ります',
  'screen.towing.abandonUnhook': '放棄して {gun} を切り離す',
  'screen.towing.abandonUnhookHint':
    'crewは脱出しつつ牽引中のGunを切り離します (ASLRB D5.41, C10.12)。マップ上でGunの射界を選択',
  'screen.towing.portee': '{gun} を {vehicle} にen porteeで搭載',
  'screen.towing.porteeHint':
    'crewはMPh全体を消費します (ASLRB C10.51)。まだpinnedでなくGood Orderなら、Gunは車両に前面向きで搭載され、crewと車両はTIになります',
  'screen.towing.porteeRear': '{gun} を {vehicle} にen porteeで後ろ向きに搭載',
  'screen.towing.porteeRearHint':
    'en porteeでの搭載と同じで、Gunは車両の後面を向きます (ASLRB C10.53)',
  'screen.towing.unportee': '{gun} を {vehicle} から降ろす',
  'screen.towing.unporteeHint': 'crewはMPh全体を消費して (ASLRB C10.51)、Gunを車両の横に降ろします',
  'screen.towing.reenter': 'crewとして {vehicle} に乗り込む',
  'screen.towing.reenterHint':
    'crewはMPh全体を消費して車両のInherent crewになります (ASLRB D5.42)。車両は次のプレイヤーターンに移動できます',
  'screen.towing.reenterHook': '{vehicle} に乗り込み {gun} を連結',
  'screen.towing.reenterHookHint':
    '乗り込みと同時にGunも連結します (ASLRB D5.42, C10.11)。マップ上でGunの射界を選択',
  'screen.passengers.board': '{vehicle} に乗車',
  'screen.passengers.boardHint':
    '乗車に1 MF (ASLRB D6.4): 移動終了時にまだpinnedでなくGood Orderなら乗車済みになります。車両は彼らの残りMF 1につきMPの1/4を保持します',
  'screen.passengers.unload': 'Passengerを降ろす',
  'screen.passengers.unloadHint':
    '{units} を車両の下に降ろす (ASLRB D6.5): 車両のMPの1/4。彼らは他のユニットが移動する前に、4 MFの残りで移動を続けられます',
  'screen.passengers.routBeneath': '{unit} を車両の下へ敗走',
  'screen.passengers.routBeneathHint':
    '混乱したPassengerは敗走要件なしに乗車したままでいるか、停止中の車両の下へ敗走できます(これで敗走のすべてとなります) (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'その場で停止した状態でMPhを開始: Delay、砲塔旋回、Bounding First Fire、発煙装置の使用を行い、その後発進(1 MP)するか移動を終えます (ASLRB D3.3; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'その場で停止した状態でMPhを開始: Delay、砲塔旋回、Bounding First Fire、発煙装置の使用を行い、その後発進(1 MP)するか移動を終えます (ASLRB D3.3)',
  'screen.vehicleMove.wreck': 'Wreckに裏返す',
  'screen.vehicleMove.wreckHint':
    'MPh終了時に1ヘクスにいられるのは各陣営1両のみ: 1両を移動させるか、1両をWreckにしてください (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': '全MPで進入({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    '停止せずにこのヘクスへの進入に残りの全MPを使い、車両がMotionで移動を終えられるようにします ({rule})',
  'screen.vehicleMove.stopFree': '停止(無料)',
  'screen.vehicleMove.stop': '停止 (1 MP)',
  'screen.vehicleMove.stopHint': '停止した車両はDelayでき、1 MPで再発進します',
  'screen.vehicleMove.delayHint':
    '静止したままMPを消費: Delay全体でDefensive First Fireの機会は1回。そのMPはBounding First FireのDRMに数えます (SK4 3.3.2.2)。Sで1 MPのDelay。サイドパネルでは任意の数を指定できます。',
  'screen.vehicleMove.delay': 'Delay…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'ここで {n} MP Delay(残り {left})',
  'screen.vehicleMove.delayAll': '全 {n} MP',
  'screen.vehicleMove.delayAllHint': '残りのMPをここでDelayし、移動を終了',
  'screen.vehicleMove.hullNote': 'ヘクススパイン1つにつき1 MP(森か建物では2 MPとBog Check)',
  'screen.vehicleMove.turretNote': 'MPを消費するたびに無料',
  'screen.vehicleMove.vcaHint': 'VCA: {spine} · マップ上でヘクススパインを選択',
  'screen.vehicleMove.tcaHint': 'TCA: {spine} · マップ上でヘクススパインを選択',
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'AFVのLOS内かつ砲塔射界内で1〜3ヘクス離れたヘクスを右クリックし、「ここにSmoke Mortar」を選んでください ({rule})',
  'screen.vehicleMove.smokeDispenser': '発煙装置 ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'DR ≤ {n}(BU +1)で1 MPを使いこのヘクスにDispersed Smoke (+2) を配置。失敗してもコストなし ({rule})',
  'screen.vehicleMove.exit': 'マップから退出',
  'screen.vehicleMove.exitHint': 'マップを離れる',
  'screen.vehicleMove.exitMp': 'マップから退出 · {mp} MP',
  'screen.vehicleMove.exitEdgeHint': 'この端からマップを離れる(その先のヘクスをクリックしても可)',
  'screen.vehicleMove.endStopped': '移動終了(停止)',
  'screen.vehicleMove.endInMotion': '移動終了(Motion)',
  'screen.vehicleMove.endStoppedHint': '残りMPはここでDelayとして消費されます',
  'screen.vehicleMove.endInMotionHint': '停止しない車両はMotionのままです',
  'screen.vehicleMove.endShortOf': '{hex} の手前でMotionのまま移動終了',
  'screen.vehicleMove.endShortOfHint':
    '{why}。進入したいヘクスに入るMPがない場合、車両はMotionで移動を終えられます ({rule})',
  'screen.vehicleMove.cancelHint':
    'まだ何も消費していません: 車両はこのフェイズ中に後で行動できます',
  'screen.dcCharge.group': 'DC突撃…',
  'screen.dcCharge.entry': '{unit} → {hex} の {vehicle}',
  'screen.dcCharge.entryHint':
    'AFVへの単独のBanzai Charge。Defensive First Fire後にそのヘクスで混乱していなければ、CCV 5・-3 DRMでCC攻撃し、DCは消費されます (SSR 2)。ユニットはAFVを視認している必要があり、宣言時に判定します',
  'screen.dcCharge.groupHint': 'DCを所持するユニットによる敵AFVへの単独のBanzai Charge (SSR 2)',
  'screen.infantryMove.manhandle': '{gun} をManhandle',
  'screen.infantryMove.manhandleMany': '{gun} をManhandle ({n})',
  'screen.infantryMove.manhandleHint':
    'Gunを1ヘクスずつ押す: MF 2倍、各ヘクスでM{m}に対するDR。Hazardous Movement',
  'screen.infantryMove.ewdHint': '{ewd}。{hint}',
  'screen.infantryMove.move': '移動',
  'screen.infantryMove.moveMany': '移動 ({n})',
  'screen.infantryMove.moveAs': '移動方法…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': '追加MF。ユニットはCXになります',
  'screen.infantryMove.assault': 'Assault Move',
  'screen.infantryMove.assaultHint': '1ヘクスのみ。これに対するDefensive First Fireのボーナスなし',
  'screen.infantryMove.dashNoRoad': 'このスタックの隣に道路ヘクスがありません (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Dash…',
  'screen.infantryMove.dashHint':
    '道路を横切って向こう側のLocationへ。2ヘクス分の進入がどちらもMF内であること: その後、琥珀色の終点ヘクスをクリック。道路上のスタックへのFirst Fireは、両端がOpen Groundでない射撃者にとってArea Fire、兵器は+2 (Case J) (ASLRB A4.63)',
  'screen.infantryMove.removeMines': 'A-T地雷を除去(1 MF。MPh終了時に除去)',
  'screen.infantryMove.removeMinesHint':
    'その時点でpinnedでも混乱もしていない歩兵が、MPh終了時に除去します (ASLRB B28.53)',
  'screen.infantryMove.wire': '鉄条網の下に入る(鉄条網脱出dr)',
  'screen.infantryMove.wireHint':
    '上にいる各ユニットはダイスを1個振り、その数のMFを消費して下に入ります(リーダーシップDRMなし)。残りMFを超えるdrなら、このMPh中は上で引っかかります。防御側は射撃前にdrを見ることができます (ASLRB B26.4)',
  'screen.infantryMove.lateDoubleTime': '今Double Time…',
  'screen.infantryMove.lateDoubleTimeHint':
    'MFが1増え、直ちにCX駒が置かれます(IPCは1減少)。移動の残りに適用 (ASLRB A4.5)',
  'screen.infantryMove.stillMovingIn': {
    other: '{hex} の {units} はまだ移動中です: 先にその移動を終えてください',
  },
  'screen.infantryMove.stillMoving': {
    other: '{units} はまだ移動中です: 先にその移動を終えてください',
  },
  'screen.infantryMove.endMoveIn': '{hex} で移動終了',
  'screen.infantryMove.endOthersHint': '{units} が停止し、その後このスタックが移動できます',
  'screen.infantryMove.stopTicked': '{units} をここで停止',
  'screen.infantryMove.stopTickedHint':
    'このフェイズの移動を終了します。残り({rest})は移動を続けます',
  'screen.infantryMove.goOnWith': '先に {units} で進む',
  'screen.infantryMove.goOnWithHint': '{rest} はここで待ち、残りMFを保持して次に移動します',
  'screen.infantryMove.endGroup': '移動終了(このグループ)',
  'screen.infantryMove.endResumedHint':
    '{units} は残りMFを持ったままこのフェイズはここで停止します。移動を続けるにはヘクスをクリック',
  'screen.infantryMove.stopHere': 'ここで停止…',
  'screen.infantryMove.stopHereHint':
    '1ユニットのこのフェイズの移動を終了します。残りは移動を続けます',
  'screen.infantryMove.cancelIn': '{hex} の移動を取り消す',
  'screen.infantryMove.cancelHint':
    'まだMFを消費していません: {units} はこのフェイズ中に後で移動できます',
  'screen.infantryMove.exitHint': '退出VPのためにマップを離れる',
  'screen.split.ownNew': '新しい自分の「?」で',
  'screen.split.withN': '「?」{n}個と共に',
  'screen.split.ownNewHint':
    '新たに作った「?」の下で離れます (A12.11)。スタックは自分の「?」を保持します',
  'screen.split.withNHint':
    'スタックの「?」を {n} 個持っていき、自分の新しい「?」が追加されます (A12.11)',
  'screen.split.unitHint': 'このユニットを隠蔽状態のスタックから分離 (A12.11)',
  'screen.split.dummies': '「?」{n}個',
  'screen.split.dummiesFirstHint':
    '「?」{n}個のダミースタックが離れます。{stay} 個は残り、新しい自分の「?」を得ます(A12.11。Q&A: 3を2+2に)',
  'screen.split.dummiesHint':
    '「?」{n}個のダミースタックが離れます。{stay} 個は残ります(A12.11。Q&A: 3を2+2に)',
  'screen.split.group': '分離…',
  'screen.split.groupHint':
    'この隠蔽状態のスタックの一部が移動します。各部分は「?」を保持します (A12.11)',
  'screen.split.asLeader': 'leader同伴として移動 (6 MF)',
  'screen.split.asLeaderHint':
    'ダミースタックは実ユニットがいるかのように、leaderボーナスも含めて移動します (A12.11)。敵に見えるのは消費MFで、残りMFは見えません (A12.16)',
  'screen.entrenchMove.into': '{name}に入る({mf} MF)',
  'screen.entrenchMove.outOf': '{name}から出る({mf} MF)',
  'screen.entrenchMove.intoHint':
    '防御側が先に射撃できる別個のMF (ASLRB A8.12)。下では+2 TEM、FFMOなし (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    '防御側が先に射撃できる別個のMF (ASLRB A8.12)。下では+2 TEM、FFMOなし (B27.3, B27.42)。駒が隠匿中は無料 (A12.33)',
  'screen.entrenchMove.outOfHint':
    '防御側が射撃できる別個のMF (ASLRB A8.12, B27.4)。上ではヘクスのTEMが適用され、Open GroundではFFMO',
  'screen.pillboxMove.out': 'トーチカから出る({mf} MF)',
  'screen.pillboxMove.into': 'トーチカに入る({mf} MF)',
  'screen.pillboxMove.outHint':
    '独立した1 MFでヘクスの地上へ。そこで防御側はスタックを射撃できます (ASLRB B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    'ヘクスへのFirst Fireの後に独立した1 MF (ASLRB B30.4 EX, B30.33)。内部ではトーチカのCAまたはNCAのDefense Modification、外へのLOSは射界を通してのみ (B30.112, B30.113, B30.2)',
  'screen.pillboxMove.intoFreeHint':
    'ヘクスへのFirst Fireの後に独立した1 MF (ASLRB B30.4 EX, B30.33)。内部ではトーチカのCAまたはNCAのDefense Modification、外へのLOSは射界を通してのみ (B30.112, B30.113, B30.2)。隠匿中は無料 (A12.33)',
  'screen.pillboxMove.trench': '塹壕に入る({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'バンカーからそのヘクスの塹壕の下へ。バンカーを塹壕とみなす: トーチカのMFのみ、塹壕のMFなし (ASLRB B30.8)',
  'screen.stairs.level': '{level}階 · {mf} MF',
  'screen.stairs.ground': '地上階 · {mf} MF',
  'screen.stairs.upHint': '{hex} の階段を上る (ASLRB B23.4)。防御側はそこでスタックを射撃できます',
  'screen.stairs.downHint':
    '{hex} の階段を下りる (ASLRB B23.4)。防御側はそこでスタックを射撃できます',
  'screen.caveMove.into': '{loc} へ · {mf} MF',
  'screen.caveMove.connectionHint':
    '視界外で秘密裏に記録。そこへの進入はこのフェイズのユニット唯一の行動です (S70 SSR 2)',
  'screen.caveMove.intoHint': '洞窟駒の下: +2 TEM、丘へのLOSなし (S70 SSR 2)',
  'screen.caveMove.hill': '丘の上へ · {mf} MF',
  'screen.caveMove.hillHint': '{hex} そのもの、洞窟の上へ',
  'screen.placeDc.none': 'DCを配置できる隣接ヘクスがありません',
  'screen.placeDc.label': 'DCを配置…',
  'screen.placeDc.hint':
    '次に琥珀色のヘクスをクリック: 敵が占拠しているものを含む隣接ヘクス。配置にはそこへ進入するのと同じMFをこのヘクスで消費するので、スタックのMFが尽きる前か移動を終える前に配置してください(SK1 4.3。そこに敵AFVがいればそれが目標: 先にPAATC、SK4 4.3)',
  'screen.locTask.where': '({level}階)',
  'screen.locTask.labelWhere': '{label}{where}',
  'screen.kindle.notBurnable': '{terrain} はBurnable Terrainではありません (ASLRB B25.1)',
  'screen.kindle.ablaze': 'このLocationは既に炎上しています',
  'screen.kindle.needsLeader':
    '着火できるのは、Good Orderのleaderとスタックしたユニットか、単独のSMCのみです (ASLRB B25.11)',
  'screen.kindle.noInfantry':
    'このフェイズに射撃しておらず、pinnedでないGood Orderの歩兵がここにいません',
  'screen.kindle.label': '着火…{where}',
  'screen.kindle.hint':
    '{terrain} に炎を起こす試み: 着火値{n}。ここでの試みはすべて直ちに事前指定されます (ASLRB B25.11)',
  'screen.entrench.alreadyBeneath': '既に{name}の下にいます (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': '既に塹壕の下にいます (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'このフェイズに射撃も任務の割り当てもされておらず、pinnedでないGood OrderのMMCがここにいません (ASLRB B27.11)',
  'screen.entrench.label': '塹壕掘り…',
  'screen.entrench.hint':
    'チェックした各SquadまたはHSが個別にDR: 最終DR ≤ 5で1Sのタコツボ。参加者は全員このプレイヤーターン中TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'チェックした各SquadまたはHSが個別にDR: 最終DR ≤ 5で1Sのタコツボ ({drms})。参加者は全員このプレイヤーターン中TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'チェックした各SquadまたはHSが個別にDR: 最終DR ≤ 5で1Sのタコツボとなり、ここの{name}を1サイズ拡大。参加者は全員このプレイヤーターン中TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'チェックした各SquadまたはHSが個別にDR: 最終DR ≤ 5で1Sのタコツボ ({drms}) となり、ここの{name}を1サイズ拡大。参加者は全員このプレイヤーターン中TI (ASLRB B27.11, A4.8)',
  'screen.rallyName.in': '{hex} の {unit}',
  'screen.rallyName.inDm': '{hex} の {unit} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',
  'screen.rallyWheel.rallyAll': '{leader} が全員を回復',
  'screen.rallyWheel.selfRally': '{unit} を自己回復',
  'screen.rallyWheel.rally': '{leader} が {unit} を回復',
  'screen.rallyWheel.rallyBroken': '{leader} が混乱したユニット {n} を回復',
  'screen.rallyWheel.group': '回復',
  'screen.usmc.deploy': '{unit}を分割 (NTC)',
  'screen.usmc.deployHint':
    'Normal タスクチェックに成功するとSquadを3-4-8 Half-Squad 2つに分割: Rally Phase唯一の行動 (SK4 8.4)',
  'screen.usmc.recombine': '7-6-8に再結合 ({leader})',
  'screen.usmc.recombineHint':
    'Good Orderの3-4-8 Half-Squad 2つとGood Orderのleaderで7-6-8になります: Rally Phase唯一の行動 (SK4 8.4.1)',
  'screen.usmc.deployNtc': '分割 (NTC)',
  'screen.dm.entry': '{label}: {unit}',
  'screen.dm.group': 'DM…',
  'screen.fireWheel.atHex': 'このヘクスを射撃',
  'screen.fireWheel.banzaiHint':
    'Banzaiインパルス終了: 防御側はどのBanzaiヘクスにも射撃できます (SK4 8.1.8.6)。この後 {hex} が再び回ってきます',
  'screen.fireWheel.banzaiNow': '今このBanzaiヘクスを射撃',
  'screen.fireWheel.banzaiNowHint':
    '先にこのBanzaiヘクスに向かい、射撃ユニットを選びます。この後 {hex} が再び回ってきます (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'このヘクスを射撃(敵は見えない)',
  'screen.fireWheel.blindHint':
    '敵が見えないヘクスへのArea Fire: そこに隠匿されたものはFP半減で攻撃され、影響を受ければ明らかになります ({rule})。いなければ射撃は無駄になります',
  'screen.fireWheel.ftAfvHint':
    'AFVを事前指定: HE & 炎表でTo Killロール(TK 8、2ヘクスで½、CE +1、オープントップ +2)、装甲は無視。TK以下で撃破 (ASLRB C7.5)、そうでなければCEのcrewが付随攻撃を受けます (SK4 4.2, 7.12)',
  'screen.fireWheel.ftAt': '{vehicle} に火炎放射器',
  'screen.fireWheel.ftHexHint':
    'ヘクスへのIFT攻撃: ハッチ閉鎖のAFVには害がなく、CEのcrewのみに効きます (SK4 4.2, 7.7)',
  'screen.fireWheel.atHexHint': '宣言した射撃をこのヘクスに対して解決',
  'screen.fireWheel.atPillbox': 'トーチカを射撃',
  'screen.fireWheel.atPillboxUnknown': 'トーチカを射撃(内部不明)',
  'screen.fireWheel.atPillboxUnits': 'トーチカを射撃: {units}',
  'screen.fireWheel.atLoc': '{loc} を射撃: {units}',
  'screen.fireWheel.pillboxHint': 'トーチカのみに影響 (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint': 'トーチカの外のユニットのみに影響 (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': '宣言した射撃を {hex} のみに対して解決',
  'screen.fireWheel.fire': '射撃',
  'screen.fireWheel.fireN': '射撃 ({n})',
  'screen.fireWheel.noLeader': 'leaderなし',
  'screen.fireWheel.fireHint': 'これらのユニットを射撃中としてマークし、次に目標を選びます',
  'screen.fireWheel.rofAgain': '{weapons} を再射撃 (ROF)',
  'screen.fireWheel.rofHint':
    '維持したROFで兵器のみが射撃。それを指揮したleaderは再び指揮できます (SK4 1.2.3)',
  'screen.fireWheel.ftPinned': 'pinnedのユニットはFTを射撃できません ({rule})',
  'screen.fireWheel.ftBy': '火炎放射器を射撃 ({unit})',
  'screen.fireWheel.ft': '火炎放射器を射撃',
  'screen.fireWheel.ftHint':
    'FTはFire Groupもleaderもなしに単独で射撃します ({rule}): 目標を選んでください。1ヘクスで24 FP、2ヘクスで12',
  'screen.fireWheel.addToGroup': 'Fire Groupに追加',
  'screen.fireWheel.noLeaderUndirected': 'leaderなし(指揮なし)',
  'screen.fireWheel.addToGroupHint': '宣言済みのユニットと一緒に射撃(隣接ヘクスのみ)',
  'screen.fireWheel.addNoLeaderHint':
    'ここにleaderがいません: 指揮されたFire Groupには全ヘクスにleaderが必要です',
  'screen.fireWheel.cancel': '射撃を取り消す',
  'screen.fireWheel.cancelHint': '射撃マーカーを外す',
  'screen.fireWheel.cancelGun': 'Gunの射撃を取り消す',
  'screen.fireWheel.directedBy': '{leader} が指揮',
  'screen.pf.hint':
    'PFチェック: {need} が必要、最終1-3。次にTo Hit {toHit}。HEAT To Kill 31、または建物内の1ユニットに16 FP。オリジナル6でpinned',
  'screen.pf.toHitAt': '射程 {range} で {th}',
  'screen.pf.fireAtVehicle': '{vehicle} にPanzerfaustを射撃',
  'screen.pf.fireAtHex': 'このヘクスにPanzerfaustを射撃',
  'screen.pf.cancel': 'Panzerfaustを取り消す',
  'screen.gunShot.fireAtVehicle': '{vehicle} を射撃',
  'screen.gunShot.turnFireAtVehicle': 'Gunを旋回して {vehicle} を射撃',
  'screen.gunShot.atVehicleHint':
    '{vehicle} に対してTo Hitをロール。{n} 未満の差で外れた場合、ヘクス内の別の車両に命中することがあります (ASLRB A5.132)',
  'screen.gunShot.previewVehicle': '{vehicle} への射撃をプレビュー',
  'screen.gunShot.previewHint': 'まずパネルにTo Hit数とDRMを表示',
  'screen.gunShot.turnFireAtHex': 'Gunを旋回してこのヘクスを射撃',
  'screen.gunShot.turnHint': '目標は射界の外です: まずGunが旋回します(To Hit DRM)',
  'screen.gunShot.atHexHint': 'このヘクスに対してTo Hitをロール',
  'screen.gunShot.preview': '射撃をプレビュー',
  'screen.reaction.kindSquad': 'Squad',
  'screen.reaction.kindHs': 'HS',
  'screen.reaction.kindCrew': 'crew',
  'screen.reaction.label': '{unit}: CC Reaction Fire',
  'screen.reaction.labelSff': '{unit}: CC Reaction Fire(Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit}: CC Reaction Fire(Final Protective Fire)',
  'screen.reaction.ccvFired': '{ccv} −1(射撃済み)',
  'screen.reaction.hint':
    '先にPAATC(DR ≤ 士気)、次にCCV {ccv}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1',
  'screen.reaction.hintFpf':
    '先にPAATC(DR ≤ 士気)、次にCCV {ccv}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1。FPF: そのDRでNMC',
  'screen.reaction.hintLeader':
    'CCV {ccv}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1。FPF: そのDRでNMC',
  'screen.reaction.withLabel': '{unit} と {leader}: CC Reaction Fire',
  'screen.reaction.atmmLabel': '{unit}: ATMMでCC Reaction Fire',
  'screen.reaction.withAtmmLabel': '{unit} と {leader}: ATMMでCC Reaction Fire',
  'screen.reaction.atmmHint':
    '先にATMMチェックのdr (ASLRB C13.7): HS/crew +1、CX +1、非装甲車両 +1。1-3で攻撃に-3(オリジナル12には無効)、オリジナル6でpinned(CCV -1)',
  'screen.reaction.ccvLeader': '{ccv}(leaderで+1)',
  'screen.reaction.ccvLeaderFired': '{ccv}(leaderで+1)−1(射撃済み)',
  'screen.reaction.withHint':
    '1回の共同攻撃: 先に{kind}がPAATC、次にCCV {ccv}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1。両方とも射撃済みとしてマークされます (SK4 3.3.4, 3.8)',
  'screen.reaction.withHintLead':
    '1回の共同攻撃: 先に{kind}がPAATC、次にCCV {ccv}、リーダーシップ {lead}: DR < CCVで車両を撃破、=でImmobilized。Non-Stopped中は+2、CEなら−1。両方とも射撃済みとしてマークされます (SK4 3.3.4, 3.8)',
  'screen.pfWay.notFirePhase': '射撃フェイズではありません',
  'screen.pfWay.vehicleNoBackblast': '車両に · To Hit +2(Backblastなし)',
  'screen.pfWay.vehicleBackblast': '車両に · Backblastを受ける',
  'screen.pfWay.vehicle': '車両に',
  'screen.pfWay.infantryNoBackblast': '建物内の歩兵またはGunに · To Hit +2',
  'screen.pfWay.infantryBackblast': '建物内の歩兵またはGunに · Backblast',
  'screen.pfWay.infantry': '建物内の歩兵またはGunに',
  'screen.pfWay.desperationOnly':
    'ここからはDesperationペナルティ付きでのみ可: Location内の全員へのBackblast攻撃 (ASLRB C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast': 'pinnedの射撃者はBackblastの代わりに+2を選べません (ASLRB C13.8)',
  'screen.pfWay.directed': '{label} · {leader} が指揮',
  'screen.pfWay.directedHint':
    'このleaderのリーダーシップDRMがTo Hit DRを修正します。このフェイズ中、他の射撃は指揮しません',
  'screen.pfWay.unit': 'Panzerfaust: {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust: {unit}…',
  'screen.pfWay.left': {
    other: 'このシナリオの残りPF射撃 {count}。先にPFチェック dr ≤ 3 ({rule})、次に目標ヘクスを選択',
  },
  'screen.gunFire.atVehicle': '{name} で車両を射撃',
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    '{sw} はこのフェイズに射撃済みです(SWはIntensive Fireを使えません)。保持するユニットは自身のFPでまだ射撃できます',
  'screen.gunFire.swFiredOwnFpToo':
    '{sw} はこのフェイズに射撃済みです(SWはIntensive Fireを使えません)。保持するユニットもこのフェイズに自身のFPで射撃済みです',
  'screen.gunFire.swHolderFirstFire':
    '{sw} を保持するユニットはFirst Fireマーク済みで、{sw} も同様です ({rule})。SWはIntensive Fireを使えません',
  'screen.gunFire.ifeAdjacent': '{name}: 隣接ユニットへ{ife}',
  'screen.gunFire.ifeFpf': '{name}: FPFとして{ife}',
  'screen.gunFire.ifeSff': '{name}: Subsequent First Fireとして{ife}',
  'screen.gunFire.fire': '{name} を射撃',
  'screen.gunFire.rclPair': '射撃({pair}、ペナルティなし)',
  'screen.gunFire.rclPairHint':
    '同じ国籍のSMC 2人は無反動砲をペナルティなしで射撃できます。どちらもこのプレイヤーターンは他の射撃を指揮できず、leaderはこの射撃を指揮しません (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire: {name}',
  'screen.gunFire.intensiveHint': 'ROFを失った後にもう1発: To Hit +2、B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl': 'ROFを失った後にもう1発: To Hit +2、B# -2 (ASLRB C5.6)',
  'screen.gunFire.noIntensive': 'Intensive Fireは使えません: 駒に「No IF」(SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl': 'Intensive Fireは使えません: 駒に「No IF」(ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'crewはFirst Fireマーク済み: 隣接ヘクスへIntensive Fireとして1発、To Hit +2、B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'crewはFirst Fireマーク済み: 隣接ヘクスへIntensive Fireとして1発、To Hit +2、B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'First Fireマーク済み: IFEで隣接ユニットにFP半減(PBFで2倍)で射撃、B# -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} を再度(Intensive)',
  'screen.gunFire.againIntensiveHint':
    'First FireマークのGunはIntensive Fireとしてのみ再射撃できます ({rule})',
  'screen.gunFire.ifeFpfHint':
    'MGと同様のFinal Protective Fire: FP半減(PBFで2倍)、B# -2。その後crewはオリジナルDRでNMC ({rule})',
  'screen.gunFire.ifeSffHint':
    'MGと同様のSubsequent First Fire: FP半減、B# -2。Intensive Fireではありません ({rule})',
  'screen.gunFire.fireHint': 'Gunの射撃方法を選び、次に目標を選びます',
  'screen.gunFire.fireHintSw': '{sw} の射撃方法を選び、次に目標を選びます',
  'screen.street.label': '{unit}: {hex} でStreet Fight (A11.8)',
  'screen.street.vehicle': '車両',
  'screen.street.hint':
    '{vehicle} へのCC Reaction Fire: 先にPAATC、次に市街戦Ambushの-1でCC攻撃(Non-Stopped中は+2)。車両は反撃せず、ユニットは {hex} に戻ります (ASLRB A11.8, D7.211)',
  'screen.street.hintLeader':
    '{vehicle} へのCC Reaction Fire: 市街戦Ambushの-1でCC攻撃(Non-Stopped中は+2)。車両は反撃せず、ユニットは {hex} に戻ります (ASLRB A11.8, D7.211)',
  'screen.defVehicle.motion': 'Motion試行',
  'screen.defVehicle.motionHint':
    'dr ≤ {mp}(移動側がこの車両のLOS内で消費したMP/MF)。成功するとMotionになり(射撃マーカー不要)、VCA/TCAを自由に変えられます',
  'screen.defVehicle.motionHintInMotion':
    'dr ≤ {mp}(移動側がこの車両のLOS内で消費したMP/MF)。成功するとMotionになり、VCA/TCAを自由に変えられます',
  'screen.defVehicle.smoke': '発煙装置 ({kind}{n})',
  'screen.defVehicle.smokeHint':
    'DR ≤ その数値(BU +1)で自ヘクスにDispersed Smoke。兵器ではないため、射撃もできます',
  'screen.vehicleTurn.afterPfph':
    'このフェイズはもう射撃せず、このプレイヤーターンは移動しません (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'このフェイズはもう射撃しません',
  'screen.vehicleTurn.partHull': '車体',
  'screen.vehicleTurn.partTurret': '砲塔',
  'screen.vehicleTurn.partBoth': '車体と砲塔',
  'screen.vehicleTurn.turnHull': '車体を旋回',
  'screen.vehicleTurn.turnTurret': '砲塔を旋回',
  'screen.vehicleTurn.turnBoth': '車体と砲塔を旋回',
  'screen.vehicleTurn.note': 'MPなし。{after}',
  'screen.vehicleTurn.hint':
    '射撃の代わりにフェイズ終了時にMPなしで旋回 ({rule})。{after}。マップ上でヘクススパインを選んでください。',
  'screen.vehicleTurn.hullFirst': '先に車体を選択',
  'screen.vehicleTurn.bothHint':
    '射撃の代わりにフェイズ終了時にMPなしで車体と砲塔を一緒に旋回 ({rule})。{after}。車体のヘクススパイン、次に砲塔のヘクススパインを選んでください。',
  'screen.vehicleTurn.withoutFiring': '射撃せずに旋回',
  'screen.vehicleFire.mg': '{mg} を射撃',
  'screen.vehicleFire.mgs': 'MGを射撃 ({mgs})',
  'screen.vehicleFire.mgsHint':
    'BMGは車体射界、CMGは砲塔射界、AAMGはCEのみ。次に目標を選択。射界外の目標には、まずBMGのために車体が(砲塔も一緒に)、CMGのために砲塔が旋回します。一緒に射撃する場合、攻撃には最も不利な射界DRMが適用されます ({rule})',
  'screen.vehicleFire.ife': 'MA IFE + MGで射撃 ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'FPを合算してIFTで1回の攻撃。目標はMAとすべてのMGの射界内になければなりません。その後、目標を選んでください',
  'screen.vehicleFire.oneMg': 'MGを1挺で射撃…',
  'screen.gunTurn.turn': '{gun}を旋回',
  'screen.gunTurn.note':
    '射撃せずに旋回: Gunとcrewはこのフェイズの射撃を終え、このプレイヤーターンは移動できません',
  'screen.gunTurn.hint':
    '射界: {spine} · 射撃せずに旋回: Gunとcrewはこのフェイズの射撃を終え、このプレイヤーターンは移動できません (SK4 3.2.4)。',
  'screen.gunTurn.hintFull':
    '射界: {spine} · crewがまだ射撃できる状態で、この射撃フェイズの終わりに射撃せず旋回: Gunとcrewはこのフェイズの射撃を終えます。PFPhの場合、このプレイヤーターンは移動できませんが、GunはAFPhにまだ射撃できます (ASLRB C3.22)。',
  'screen.motionFacing.vcaHint': 'VCA: {spine} · マップ上でヘクススパインを選択 (Q/E)',
  'screen.motionFacing.tcaHint': 'TCA: {spine} · マップ上でヘクススパインを選択 (A/D)',
  'screen.motionFacing.done': '旋回終了',
  'screen.motionFacing.doneHint': 'この向きのままDefensive First Fireに戻る',
  'screen.motionFacing.hint':
    '{vehicle}はMotion状態にあり、車体と砲塔を自由な向きに変えられます (SK4 3.3.2.1)。右クリックでそれぞれのヘクススパインを選ぶか、車体はQ/E、砲塔はA/Dを使ってください。森林または建物内では、最初の車体旋回でBog Checkを行います。',
  'screen.routWire.lowCrawl': '鉄条網の下へLow Crawl',
  'screen.routWire.withLeaders': '鉄条網脱出dr、その後{leaders}と共に敗走',
  'screen.routWire.alone': '鉄条網脱出dr、その後敗走',
  'screen.routWire.lowCrawlHint':
    '敗走全体: 鉄条網の下に潜り込むためにdrを使い、それ以上は進みません (ASLRB B26.4)',
  'screen.routWire.hint':
    'ダイス1個: その数の敗走MFで下に潜り込み、残りで敗走を続けます。残りMFを超えた場合、鉄条網の上で立ち往生します (ASLRB B26.41)',
  'screen.routWire.mustHint':
    'ダイス1個: その数の敗走MFで下に潜り込み、残りで敗走を続けます。残りMFを超えた場合、鉄条網の上で立ち往生し、敗走失敗で除去されます (ASLRB B26.41)',
  'screen.routWire.leadersHint':
    '各ユニットにダイス1個 (leaderも上にいれば同様): その数の敗走MFで下に潜り込み、残りで敗走を続けます。残りMFを超えた場合、鉄条網の上で立ち往生します (ASLRB B26.41。leaderは共に敗走、A10.711)',
  'screen.routWire.leadersMustHint':
    '各ユニットにダイス1個 (leaderも上にいれば同様): その数の敗走MFで下に潜り込み、残りで敗走を続けます。残りMFを超えた場合、鉄条網の上で立ち往生し、敗走失敗で除去されます (ASLRB B26.41。leaderは共に敗走、A10.711)',
  'screen.volBreak.label': '自発的に混乱: {unit}',
  'screen.volBreak.hint':
    'このRtPhに敗走するため、今DM付きで混乱します。こうして混乱したleaderはLLTCを引き起こします (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': '混乱終了',
  'screen.volBreak.doneHint': '自発的混乱ステップを終了: 敗走が始まります (ASLRB A10.41)',
  'screen.prisoner.noRoom': '誰も収容する余地がありません (ASLRB A20.51)',
  'screen.prisoner.take': '捕虜にする: {unit}',
  'screen.prisoner.takeHint': 'このユニットへの降伏を受け入れる (ASLRB A20.21)',
  'screen.prisoner.massacre': '虐殺',
  'screen.wa.forfeit': 'Wall Advantageを放棄 ({unit})',
  'screen.wa.claim': 'Wall Advantageを主張 ({unit})',
  'screen.wa.forfeitHint':
    'ヘクス内のTEMに戻ります。向こう側の敵がWAを主張できるようになります (ASLRB B9.31, B9.322)',
  'screen.wa.claimHint':
    'そのヘクスサイド越しの射撃に対して壁のTEMを得て、ヘクス内のTEMはなし。向こう側の敵のWAを阻止します (ASLRB B9.31, B9.321)',
  'screen.advanceWheel.advance': '前進…',
  'screen.advanceWheel.clickHex': '前進… ヘクスをクリック',
  'screen.advanceWheel.clickHexHint':
    'これらのユニットを選択します。緑のヘクスが前進可能な場所です。1つクリックしてください',
  'screen.advanceWheel.clickHexExitHint':
    'これらのユニットを選択します。緑のヘクスが前進可能な場所です。1つクリックしてください (マップ端の外の緑のヘクスで退出します)',
  'screen.advanceWheel.intoPillbox': 'トーチカ内へ前進',
  'screen.advanceWheel.outOfPillbox': 'トーチカから出て前進',
  'screen.advanceWheel.intoPillboxHint': 'このヘクスのトーチカ内へ: 1 Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'トーチカから出て、敵に隣接していてもそのヘクスで停止 (ASLRB B30.6)',
  'screen.advanceWheel.up': 'レベル{level}へ上って前進',
  'screen.advanceWheel.down': '地上へ下りて前進',
  'screen.advanceWheel.downTo': 'レベル{level}へ下りて前進',
  'screen.advanceWheel.stairsHint':
    'このヘクスの階段を上り下り: 1 Locationの前進 (ASLRB A4.7, B23.422)',
  'screen.advanceWheel.bunker': '塹壕に沿って{hex}の掩蔽壕へ前進',
  'screen.advanceWheel.bunkerHint': '掩蔽壕を塹壕とみなす (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': '視界外、秘密裏に記録 (S70 SSR 2)',
  'screen.advanceWheel.caveHint': '洞窟駒の下: TEM +2 (S70 SSR 2)',
  'screen.ccWheel.begin': '白兵戦開始',
  'screen.ccWheel.beginHint': 'このヘクスで今戦闘します。他のヘクスは後に続きます',
  'screen.sw.pass': '装備を渡す…',
  'screen.sw.passHint': 'ここにいる別のユニットにSWを移譲 (RPh/APh)',
  'screen.sw.drop': '捨てる…',
  'screen.sw.assemble': '{sw}を組み立て',
  'screen.sw.assembleHint':
    '機能面に裏返します: このフェイズのSW使用となり、次の射撃フェイズから射撃できます',
  'screen.sw.destroy': '破壊…',
  'screen.sw.destroyHint':
    '敵に使われないようSWまたはGunを破壊します。武器の使用とみなされます (SK1 4.0。SWとしてのGun、SK4 1.2.6)',
  'screen.sw.repair': '修理…',
  'screen.obaCall.label': '{mission}射撃を要請 (残り{left})',
  'screen.obaCall.hint':
    'dr ≤ {contact}でContact。斉射はAFPhの開始時に着弾し、目標から外れることもあります。観測者にはPrep Fireマーカーが置かれます。ヘクスへのLOSは要請時に判定され、LOSがなければこのフェイズの試みは失われます。',
  'screen.obaCall.oneObserver': '{label}: {hex}の{observer}が観測',
  'screen.obaCall.observer': '{hex}の{observer}が観測',
  'screen.obaContact.contact': '無線Contact ({battery})',
  'screen.obaContact.phone': 'Field Phone Contact ({battery})',
  'screen.obaContact.maintain': 'Contact維持 ({battery})',
  'screen.obaContact.offboard': '盤外観測者: {battery}を要請',
  'screen.obaContact.hint':
    'DR ≤ {need}{drm}。成功すると、両プレイヤーの前でBattery Accessチットを引きます。オリジナル12で無線が故障します。観測者はこのフェイズ他に何もできません{noMove} (C1.2, C1.6)。',
  'screen.obaContact.hintMission':
    'DR ≤ {need}{drm}。成功しても、砲兵中隊のSRまたはFFEが盤上にあるため、Battery Accessチットは引きません。オリジナル12で無線が故障します。観測者はこのフェイズ他に何もできません{noMove} (C1.2, C1.21, C1.6)。',
  'screen.obaContact.hintPhoneMission':
    'DR ≤ 11{drm}。成功しても、砲兵中隊のSRまたはFFEが盤上にあるため、Battery Accessチットは引きません。オリジナル12でField Phoneは除去されます。観測者はこのフェイズ他に何もできません{noMove} (C1.21, C1.23, C1.6)。',
  'screen.obaContact.hintPhone':
    'DR ≤ 11{drm}。成功すると、両プレイヤーの前でBattery Accessチットを引きます。オリジナル12でField Phoneは除去されます。観測者はこのフェイズ他に何もできません{noMove} (C1.23, C1.6)。',
  'screen.obaContact.hintOffboard':
    'Contactは自動 (C1.63)。両プレイヤーの前でBattery Accessチットを引きます。',
  'screen.obaContact.noMove': '。MPhに移動もできません',
  'screen.obaContact.drm': ' ({drm} Maintenance)',
  'screen.obaContact.plane': 'Observation Plane: {battery}を要請',
  'screen.obaContact.hintPlane':
    'DR ≤ {need}{drm}。成功すると、両プレイヤーの前でBattery Accessチットを引きます。観測機はまず目標を視認しなければなりません (E7.61)。',
  'screen.obaContact.ir': 'IR Fire MissionのためのContact ({battery})',
  'screen.obaContact.irHint':
    'Contact DR ≤ {need}{drm}、IR Fire Missionを宣言: Accessがあれば、観測者はARの代わりにIRを発射します。計3発、1フェイズに1発 (E1.931)。',
  'screen.ir.mortar': 'IRを発射 ({mortar})…',
  'screen.ir.mortarHint':
    'IR Usage dr ≤ 4、次にTo Hit DR: マップ上でヘクスを選び、続いて方法を選びます (E1.931, E1.932)。',
  'screen.ir.oba': 'IRを発射…',
  'screen.ir.obaHint':
    'IR Fire Missionの3発中{n}発目のIR: マップ上でヘクスを選び、続いて方法を選びます (E1.931, E1.932)。',
  'screen.plane.sight': 'Observation Plane ({battery})…',
  'screen.plane.sightHint':
    'Sighting TC: Friendly Board Edgeヘクスを選び、次に予定するBlast Areaのヘクスを選びます (E7.61)。',
  'screen.plane.sightHereHint':
    'この盤端ヘクスからのSighting TC: 予定するBlast Areaのヘクスを選びます (E7.61)。',
  'screen.planeMistake.hint':
    '{battery}: Mistaken Attackは観測機のLOS内で最も近いユニットのいずれかに落ちます。マップ上でそのヘクスをクリックするか、ここで選んでください (E7.62)。',
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Fire Mission ({battery})',
  'screen.obaMission.groupHint': 'Artillery Request、Spotting Round、Fire for Effect (C1.3-C1.4)',
  'screen.obaMission.choiceHint':
    'SRまたはFFEが盤上にある場合、その陣営が射撃するかフェイズを終える前に、このうち1つを選ばなければなりません (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    '観測者からはそのBlast Heightも隣接する既知の敵ユニットも見えません: 修正するか取り消してください (C1.335)',
  'screen.obaMission.rocketAr': 'Rocket FFE…',
  'screen.obaMission.rocketArHint':
    '観測者から見えるヘクスをクリック: ARはAccuracy判定をせず、誤差は自動、終点にFFE:1が着弾し、Harassing Fireの19ヘクスのBlast Areaを全FPで攻撃します (C1.9)',
  'screen.obaMission.rocketMissions': 'その他のFire Mission',
  'screen.obaMission.rocketMissionsHint': 'Rocket OBAはHE Concentrationのみ射撃します (C1.9)',
  'screen.obaMission.ar': 'ARを置く…',
  'screen.obaMission.arHint':
    'マップ上の任意のヘクスをクリック。ARを置いてからLOSを判定し、Accuracy dr (≤ {need}) またはError DRを経てSRが着弾します。このフェイズの観測者のOBA行動は終了します (C1.3, C1.31, C1.322)。',
  'screen.obaMission.leaveSr': 'SRをそのままにする',
  'screen.obaMission.leaveSrHint':
    'SRはその場に残り、砲兵中隊はこのフェイズこれ以上何もしません (C1.331)。',
  'screen.obaMission.leaveFfe': 'FFEをそのままにする',
  'screen.obaMission.leaveFfeHint': 'FFEは残り、このフェイズに解決されます (C1.334, C1.5)。',
  'screen.obaMission.ffeNow': 'ContactなしでFFEを射撃',
  'screen.obaMission.ffeNowHint':
    'このフェイズはContactを試みません: FFEを今解決し、保持していたContactは失われます (C1.5, C1.22)。',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint':
    'FFEはこのフェイズの開始時に解決されます: 先にContactを試みるか、Contactなしで射撃してください (C1.5, C1.22)。',
  'screen.obaMission.correctSr': 'SRを修正…',
  'screen.obaMission.correctSrHint':
    '新しいARとしてSRから18ヘクス以内のヘクスをクリック。Errorは修正3ヘクスごとに最大1ヘクスずれます (C1.4)。',
  'screen.obaMission.correctFfe': 'FFEを修正…',
  'screen.obaMission.correctFfeHint': '新しいARとしてFFEから3ヘクス以内のヘクスをクリック (C1.4)。',
  'screen.obaMission.correctMistaken': 'Mistaken AttackのFFEを修正…',
  'screen.obaMission.correctMistakenHint':
    'FFEから3ヘクス以内で、それが落ちたユニットまたは元のARにより近いヘクスをクリック (E7.62, C1.4)。',
  'screen.obaMission.movePlane': 'Observation Planeを移動…',
  'screen.plane.move': 'Observation Planeを移動 ({battery})…',
  'screen.plane.moveHint':
    '観測を行うFriendly Board Edgeヘクスをクリック: 以後、Aerial LOS Checkはそこから行います。すでに視認した目標は視認されたままです (E7.61)。',
  'screen.obaMission.movePlaneHint':
    'このFire Missionでは観測機をあなたが操作します: 観測を行う所有者側のFriendly Board Edgeヘクスをクリック。あなたのCorrection ARにはそこからのLOSが必要です (E7.61, E7.62, C1.3)。',
  'screen.obaMission.mistakenHint':
    '正確に置かれなかったMistaken AttackのFFE: 攻撃する前に、それが落ちたユニットか元のARの方へ修正しなければなりません (E7.62)',
  'screen.obaMission.correctConvert': '修正してからConvert…',
  'screen.obaMission.correctConvertHint':
    'Predesignate Conversion: SRを修正 (7-12ヘクスでAccuracy drm +1、13-18で+2) し、その後ここで指定するFire MissionのFFE:1になります (C1.332, C1.7)。',
  'screen.obaMission.convert': 'FFE:1にConvert',
  'screen.obaMission.convertHint':
    'SRはそのヘクスでFFE:1になり、このフェイズに解決されます。Fire Missionはここで宣言します (C1.333, C1.5, C1.7)。',
  'screen.obaMission.missionHint.he':
    'HE Concentration: そのヘクスと周囲6ヘクスを砲兵中隊のFPで攻撃 (C1.5)。',
  'screen.obaMission.missionHint.harass':
    'Harassing Fire: 19ヘクスをHarassing欄で攻撃、青のFFE。LOS Hindranceなし (C1.72)。',
  'screen.obaMission.missionHint.smoke':
    'SMOKE: HE攻撃なし。Blast Areaの各ヘクスにSMOKE駒を置き、DFPhにDispersed (C1.71)。',
  'screen.obaMission.missionHint.wp':
    'WP: Blast Areaの各ヘクスにWP。そこにいる影響を受けるユニットはすべてNMC (C1.71, C3.76)。',
  'screen.obaMission.missionHint.barrage':
    'Barrage: Pre-Registered Hex Grainに沿った9ヘクスをBarrage FP欄で攻撃。Hindrance +1。Barrage可能なヘクスからのみ (E12.1, E12.5)。',
  'screen.obaMission.missionHint.smokeBarrage':
    'SMOKE Barrage: 9つのBarrageヘクスそれぞれにSMOKE駒。Barrage可能なヘクスからのみ (E12.6)。',
  'screen.obaMission.missionHint.wpBarrage':
    'WP Barrage: 9つのBarrageヘクスそれぞれにWP。Barrage可能なヘクスからのみ (E12.6, C1.71)。',
  'screen.obaMission.preRegDirect': 'Pre-RegisteredヘクスにFFE:1',
  'screen.obaMission.preRegDirectHint':
    'SRなし: Pre-RegisteredヘクスのARが、指定したFire MissionのFFE:1になります。dr ≤ 4で正確 (C1.731, C1.732)。',
  'screen.obaMission.preRegNone':
    'この砲兵中隊に残っているPre-Registeredヘクスはありません (C1.73)',
  'screen.obaMission.cancelSr': 'SRをキャンセル',
  'screen.obaMission.cancelSrHint': 'SRを取り除きます。ARを再び置くことができます (C1.336)。',
  'screen.obaMission.cancelFfe': 'FFEをキャンセル',
  'screen.obaMission.cancelFfeHint':
    'FFEを取り除き、Fire Missionは終了します。Battery Accessを再び引き直す必要があります (C1.337, C1.35)。',
  'screen.obaMission.ffeCSr': 'FFE:CをSRに置き換え',
  'screen.obaMission.ffeCSrHint': 'SRがその場所に置かれ、そのままにするかCorrectします (C1.341)。',
  'screen.obaMission.ffeCConvert': 'FFE:CをFFE:1にConvert',
  'screen.obaMission.ffeCConvertHint':
    'そのヘクスに新しいFFE:1。Fire Missionはここで宣言します (C1.342, C1.7)。',
  'screen.obaMission.ffeCRemove': 'FFE:Cを除去',
  'screen.obaMission.ffeCRemoveHint': '取り除かれます。ARを置くことができます (C1.343)。',
  'screen.obaMission.done': 'このフェイズは終了',
  'screen.obaMission.doneHint':
    'この砲兵中隊と観測者のOBA行動はこのフェイズ終了です (C1.21, C1.3, C1.322)。',
  'screen.obaMission.stopPick': 'ヘクス選択をやめる',
  'screen.obaMission.stopPickHint': 'ARをいったんしまう (Esc)',
  'screen.obaCancel.hint':
    '{hex}の{battery}のARは観測者からのLOSがありませんでした。その砲兵中隊の現在のFire MissionをCancelできます: SRまたはFFEは取り除かれ、Battery Accessは失われます (C1.3)。',
  'screen.obaCancel.cancel': 'Fire Missionをキャンセル',
  'screen.obaCancel.keep': 'そのままにする',
  'screen.obaPreReg.hint':
    '両陣営の配置前に、Pre-Registered砲兵中隊が把握するヘクスをマップ上でクリックしてください。Fire Missionで使われるまで秘密です (C1.73)。選んだヘクスをもう一度クリックすると取り消します。',
  'screen.obaPreReg.battery': '{battery}: {hexes} ({of}中{n})',
  'screen.obaPreReg.clear': 'クリア',
  'screen.obaPreReg.record': '記録',
  'screen.obaPreReg.recordHint': 'これらのヘクスを秘密裏に記録 (C1.73)',
  'screen.obaPreReg.recordNotYet': '先にすべての砲兵中隊のPre-Registeredヘクスを選んでください',
  'screen.obaPreReg.barrage': '{hex}: Barrageヘクス (2中{n})',
  'screen.obaPreReg.barrageHint':
    'このヘクスをBarrage可能にする: マップ上で、このヘクスに隣接し互いには隣接しない2ヘクスをクリック (E12.2)。もう一度クリックで中止。',
  'screen.obaPreReg.barrageRocket':
    'Rocket OBA砲兵中隊はいかなる種類のBarrageにも使えません (E12.1)',
  'screen.obaPreReg.barragePicking':
    '{hex}に隣接し互いには隣接しない2ヘクスをクリック: そのBarrageの配列です (E12.2)。1つの砲兵中隊のBarrage可能ヘクスはすべて同じ配列になります。',
  'screen.obaPreReg.barrageNotAdjacent': 'BarrageヘクスはPre-Registeredヘクスに隣接します (E12.2)',
  'screen.obaPreReg.barrageTwo':
    'Barrageヘクスは2つ: 先にどちらかをもう一度クリックして外してください (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair': '2つのBarrageヘクスは互いに隣接できません (E12.2)',
  'screen.obaPreReg.barrageHalf': '2つ目のBarrageヘクスを選ぶか、1つ目を外してください (E12.2)',
  'screen.creepRecord.hint':
    '何も配置する前に、Creeping Barrageをマップ上に秘密裏に記録してください: Pre-Registeredヘクス、自軍ユニットが進入する盤端と平行なBarrage配列、そのヘクスのHex Grainに沿った反対側の盤端のAiming Hex、Correctのタイミング、使用するゲームターン数です (E12.71)。',
  'screen.creepRecord.battery': '{battery}: {hex}から{aim}方向、{turns}ゲームターン',
  'screen.creepRecord.pickHex': 'Pre-Registeredヘクス',
  'screen.creepRecord.pickHexHint':
    '最初に着弾するヘクスをクリック。Aiming Hexは取り得る最も近いヘクスに移動します (E12.71)',
  'screen.creepRecord.pickGrain': 'Barrage配列',
  'screen.creepRecord.pickGrainHint':
    'Pre-Registeredヘクスに隣接し互いには隣接しない2ヘクスを、自軍の進入盤端と平行な線上でクリック (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Aiming Hex',
  'screen.creepRecord.pickAimHint':
    'Pre-RegisteredヘクスのHex GrainまたはAlternate Hex Grainに沿った反対側の盤端のヘクスをクリック (E12.71)',
  'screen.creepRecord.pickingHex': 'マップ上でPre-Registeredヘクスをクリックしてください。',
  'screen.creepRecord.pickingGrain':
    'Pre-Registeredヘクスの横のBarrageヘクスをクリックしてください (2中{n})。',
  'screen.creepRecord.pickingAim': '反対側の盤端のAiming Hexをクリックしてください。',
  'screen.creepRecord.noAim':
    'このヘクスのHex Grainに沿った反対側の盤端のヘクスはありません (E12.71)',
  'screen.creepRecord.notParallel':
    'Barrage配列は自軍ユニットが進入する盤端と平行でなければなりません (E12.71)',
  'screen.creepRecord.modeFfe12': 'PFPhとDFPhにCorrect (「FFE:1-2」)',
  'screen.creepRecord.modeFfe1': 'PFPhのみCorrect (「FFE:1」)',
  'screen.creepRecord.modeHint':
    '自軍PFPhのみのCorrectionと、PFPhとDFPhのCorrectionを切り替え (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n}ゲームターン',
  'screen.creepRecord.turnsHint':
    '使用するゲームターン数、ゲーム開始前のターンを含む (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': '少なくとも1ゲームターンは使用します (E12.71)',
  'screen.creepRecord.turnsMax': 'シナリオのゲームターン数を超えられません',
  'screen.creepRecord.record': '記録',
  'screen.creepRecord.recordHint': 'Creeping Barrageを秘密裏に記録 (E12.71)',
  'screen.creepCorrect.hint':
    '{battery}はHex Grainに沿ってAiming Hexの方へ2ヘクスCorrectします。該当するヘクスが2つあります: マップ上で1つクリックしてください (E12.74)。',
  'screen.obaMission.notNow': '今はできません: 自分の判断の番を待ってください',
  'screen.chit.deselect': '選択解除',
  'screen.chit.select': '選択',
  'screen.chit.passTo': '渡す…',
  'screen.chit.drop': '捨てる',
  'screen.chit.dropHint': 'このヘクスに置いていく',
  'screen.chit.destroy': '破壊',
  'screen.chit.destroyHint':
    '敵に使われないよう破壊します。武器の使用とみなされます (SK1 4.0。SWとしてのGun、SK4 1.2.6)',
  'screen.chit.repair': '修理',
  'screen.chit.selfRallyMust': '自己回復 (必須)',
  'screen.chit.selfRallyMustHint':
    '混乱したCommissarは常に自己回復を試みなければなりません: 行わなければ自軍RPhの終わりにロールされます (ASLRB A25.221)',
  'screen.chit.selfRally': '自己回復',
  'screen.chit.volBreak': '自発的に混乱',
  'screen.chit.ralliedBy': '{leader}が回復',
  'screen.chit.routed': 'このフェイズに敗走済み',
  'screen.chit.routedHint': 'このRout Phaseは完了',
  'screen.chit.stays': '留まる (敗走なし)',
  'screen.recover.byHint': '{unit}が回収',
  'screen.recover.by': '{unit}が回収',
  'screen.recover.pickHint': '携行するユニットを選択',
  'screen.recover.group': '回収',
  'screen.deploy.group': '分割…',
  'screen.deploy.recombineGroup': '再結合…',
  'screen.wheelEmpty.over': 'ゲームは終了しました。',
  'screen.wheelEmpty.resolving': '最後の結果をまだ表示中です。',
  'screen.wheelEmpty.waiting': '{side}を待っています。',
  'screen.wheelEmpty.endPhase': '終わったら、上部バーに{label}があります。',
  'screen.wheelEmpty.answer': '右のパネルで回答してください。',
  'screen.wheelEmpty.answerOnMap': 'マップ上の琥珀色の枠で囲まれた{hex}で回答してください。',
  'screen.readout.offboard': '盤外',
  'screen.readout.control': '{side}支配',
  'screen.bypassConfirm.label': 'Bypassを確定',
  'screen.bypassConfirm.bypass': 'Bypass',
  'screen.bypassConfirm.dash': 'Dash',
  'screen.pointPick.label': '地点を選択',
  'screen.pointPick.text': '{hex}: ヘクスの中心または番号付きの角へLOSを引きます (ASLRB A4.34)',
  'screen.pointPick.centre': 'ヘクス中心',
  'screen.dialog.cancel': 'キャンセル',
  'screen.dialog.goBack': '戻る',
  'screen.czSettings.title': '隠蔽',
  'screen.czSettings.ask': '毎回確認する',
  'screen.czSettings.askHelp':
    'オフ (「確認しない」): 各スタックのホイールで設定した常備命令が、対戦相手が待つ間に「?」や隠匿ユニットが直面する選択に答え、スナイパーは再配置のために放棄せず有効なdrをそれぞれ使います (A14.2)。オン: マップ上で確認されます。敵スナイパーの攻撃後のスナイパーチェック (A14.4) はどちらのモードでも確認され、未回答なら行われません。いずれの場合も対戦相手は同じ数秒間待つので、待ち時間から何もわかりません (A12.1 脚注18)。',
  'screen.czSettings.searchCasualty': '捜索損害をロールする',
  'screen.czSettings.searchCasualtyHelp':
    '敵が捜索または掃討を行い、あなたが捜索損害drを得られる場合の常備命令: オンなら行い、オフなら行いません (ASLRB A12.154「may」)。どちらでも確認ウィンドウは開くので、対戦相手には何もわかりません。',
  'screen.integrity.attempt': '試みる',
  'screen.integrity.decline': '辞退',
  'screen.wreckAsk.title': '{hex}に車両2両',
  'screen.wreckAsk.text':
    'Movement Phase終了時、各陣営は1ヘクスに車両を1両しか置けません。どちらかを残骸面に裏返さなければなりません (SK4 3.3.2)。',
  'screen.wreckAsk.moveOnText': 'または、まだ移動していない方をヘクスの外へ移動させてください。',
  'screen.wreckAsk.wreck': '{vehicle}を残骸にする',
  'screen.wreckAsk.wreckMoved': '{vehicle}を残骸にする (このフェイズ移動済み)',
  'screen.wreckAsk.wreckThere': '{vehicle}を残骸にする (元からいた車両)',
  'screen.wreckAsk.moveOn': '1両を移動させる',
  'screen.blaze.title': '大火: 離れるか留まるか?',
  'screen.blaze.text':
    '大火の中の歩兵はこのRout Phaseの終わりまでに離れなければ除去されます (ASLRB B25.4)。pinnedユニットと乱戦中のユニットは離れられません。',
  'screen.blaze.at': '{hex} · 大火',
  'screen.blaze.atLevel': '{hex} レベル{level} · 大火',
  'screen.blaze.break': '混乱して敗走で脱出',
  'screen.blaze.moveOut': '{hex}へ移動して脱出',
  'screen.blaze.stay': '留まる (RtPh終了時に除去)',
  'screen.deploySplit.title': '{unit}を分割: 武器の分配',
  'screen.deploySplit.kicker': 'Rally Phase',
  'screen.deploySplit.text':
    'Squadが分割する際、その所持品はHalf-Squad間で自由に配分し直せます (ASLRB A1.31)。各武器をどちらのHalf-Squadが持つか選んでください。これはNTCに成功した場合のみ適用されます。',
  'screen.deploySplit.first': 'Half-Squad 1',
  'screen.deploySplit.second': 'Half-Squad 2',
  'screen.deploySplit.roll': 'NTCをロール',
  'screen.fortConfirm.title': '未使用の陣地駒',
  'screen.fortConfirm.kicker': '初期配置',
  'screen.fortConfirm.text':
    '今確定すると、トレイに残っているものは失われます ({rule})。シナリオ開始時に配置されなかった駒は後から置けません。',
  'screen.fortConfirm.confirm': 'それでも確定',
  'screen.fortConfirm.back': 'トレイに戻る',
  'screen.routAsk.title': '{hex}へ敗走しますか?',
  'screen.routAsk.warn':
    '{unit}は{hex}で敗走を終えることになります: そこから先へは進めず、{hex}は{enemy}に隣接しています。',
  'screen.routAsk.warnIn':
    '{unit}は{hex}で敗走を終えることになります: そこから先へは進めず、{hex}は{enemyHex}の{enemy}に隣接しています。',
  'screen.routAsk.rule':
    '未混乱の既知の敵ユニットに隣接してRout Phaseを終えた混乱ユニットは、敗走失敗で除去されます (SK1 3.6)。',
  'screen.routAsk.confirm': 'そこへ敗走して除去される',
  'screen.endAsk.offBoard': '盤外',
  'screen.endAsk.anyway': 'それでも{label}',
  'screen.side.showWaiting': '命令パネルを表示: ゲームはあなたを待っています',
  'screen.side.show': '命令パネルを表示',
  'screen.side.orders': '命令',
  'screen.side.lobby': '← ロビー',
  'screen.side.undo': '元に戻す',
  'screen.side.askUndo': '直前の行動を取り消すよう対戦相手に頼む',
  'screen.side.hideHint': '命令パネルを隠してマップを広く表示',
  'screen.side.hide': '命令パネルを隠す',
  'screen.result.win': '{side}の勝利',
  'screen.result.draw': '引き分け',
  'screen.resolving.who': '解決中',
  'screen.resolving.title': 'ダイスロール中',
  'screen.resolving.hint':
    'ロールが公開されるにつれて盤面が更新されます。最後のロールが表示されると命令を再開できます。',
  'screen.resolving.skipHint': '結果を今すぐ表示 (ロールはダイスログに残ります)',
  'screen.resolving.skip': '結果へスキップ ▸',
  'screen.panel.theirOrders': '{side} — 相手の命令',
  'screen.panel.waitingOrders': '{side} — 相手の命令を待っています',
  'screen.panel.yourOrders': '{side} — あなたの命令',
  'screen.panel.czAnswerOnMap':
    '{title}。マップ上の{hex}で回答してください: 選択肢はそのヘクス上に琥珀色の枠で表示されています。',
  'screen.panel.theirPlaced':
    '現在{placed}を配置済み。相手の駒は置かれるたびに表示され、確定するまで薄く表示されます。',
  'screen.panel.theirTray': '相手の配置予定ユニット',
  'screen.panel.theirTrayHint':
    '相手がまだ置いていないもの。配置済みの駒は暗く表示され、そのヘクスが示されます。',
  'screen.panel.theirFortifyLocations':
    '相手はユニットを配置する前に陣地化するLocationを選びます。選択は秘密です: 選んだものはここには表示されず、陣地は意味を持つときに初めて公開されます。',
  'screen.panel.theirFortifyBuildings':
    '相手はユニットを配置する前に陣地化する建物を選びます。選択は秘密です: 選んだものはここには表示されず、陣地は意味を持つときに初めて公開されます。',
  'screen.panel.watching': 'この対局を観戦中です。',
  'screen.panel.theyAct': '相手が行動するとすぐに盤面が更新されます。',
  'screen.panel.nowMoving':
    '移動中: {hex}の{units}。スタックが分かれたときにそこで待機していたユニットで、残りのMFで移動します (SK1 3.3)。ヘクスをクリックして移動を続けてください。「移動終了」でこのフェイズの移動を止めます。',
  'screen.panel.goingOn':
    '{units}のみが進みます: 次の一歩で移動し、{waiting}は{hex}で待機し、残りのMFで次に移動します (SK1 3.3)。スタックをまとめるには全ユニットにチェックを入れてください。',
  'screen.hwDraft.title': '人海突撃',
  'screen.hwDraft.hint':
    '{leader}が率います。マップ上の自分のヘクスをクリックしてユニットにチェックを入れ (隣接する3ヘクス以上の連鎖、1ヘクス平均2 MMC)、敵ヘクスをクリックして目標に (いずれかのユニットが8ヘクス以内で視認できること)、最後にHW Direction駒でHex Grainを選びます。leaderのホイールで宣言してください (ASLRB A25.23, A25.231)。',
  'screen.hwDraft.mmc': { other: '{count}ヘクスに{mmc} MMC (平均{average})。' },
  'screen.hwDraft.target': '目標: {hex}。',
  'screen.hwDraft.noTarget': '目標: 未選択。',
  'screen.hwDraft.grainChosen': { other: 'Hex Grain: 選択済み (候補{count})。' },
  'screen.hwDraft.grainDrawn': { other: 'Hex Grain: 候補{count}をマップ上に表示。' },
  'screen.hwDraft.noGrain': 'Hex Grain: 未選択。',
  'screen.hwImpulse.title': '人海突撃 — インパルス{n}',
  'screen.hwImpulse.hint':
    '{hex}へ。各HWユニットは1 インパルスに1つの行動を行います: 緑のLocationは前方、琥珀色は敵ユニットのいる側方のLocation、赤い輪は進入しなければならない場所です (ASLRB A25.233)。ヘクス内の行動 (上下移動、鉄条網、壕) とSWの放棄はそのユニットのホイールにあります。選択肢が1つしかないユニットは自動で移動します。その後、防御側は各HW Locationに射撃できます (ASLRB D14.32)。',
  'screen.hwImpulse.progress': 'このインパルスで{total}中{done}完了。',
  'screen.hwImpulse.progressNow':
    'このインパルスで{total}中{done}完了。現在{unit} (別のHWヘクスをクリックすると別のユニットを選べます)。',
  'screen.hwImpulse.mfLeft': '残り{mf} MF',
  'screen.hwImpulse.done': '完了',
  'screen.hwImpulse.stays': '留まる',
  'screen.banzaiDraft.clickTarget': '突撃目標の敵ヘクスをクリック',
  'screen.banzaiDraft.title': 'Banzai突撃',
  'screen.banzaiDraft.hint':
    '{leader}が率います。目標: {hex}。突撃するユニットにチェックを入れるか、マップ上のヘクスをクリックしてください: 隣接し、Good Orderで、未移動の日本軍歩兵の連鎖です。目標を8ヘクス以内で視認できるのは1ユニットだけで構いません (SK4 8.1.8.6)。',
  'screen.banzaiDraft.hintNoTarget':
    '{leader}が率います。目標: マップ上の敵ヘクスをクリック。突撃するユニットにチェックを入れるか、マップ上のヘクスをクリックしてください: 隣接し、Good Orderで、未移動の日本軍歩兵の連鎖です。目標を8ヘクス以内で視認できるのは1ユニットだけで構いません (SK4 8.1.8.6)。',
  'screen.banzaiDraft.declare': 'Banzai!',
  'screen.banzaiImpulse.title': 'Banzai突撃 — インパルス{n}',
  'screen.banzaiImpulse.hint':
    '目標{hex}。このインパルスで各ユニットは1ヘクス移動します (目標へ向かって、目標から遠ざからない敵ヘクスへ、または目標に隣接して)。移動したユニットは他を待ち、次のインパルスの前に敵は各Banzaiヘクスに射撃できます。{total}中{moved}が移動済み。緑のヘクスをクリックして{unit}を移動するか、Banzaiヘクスをクリックして別のユニットを選んでください。',
  'screen.banzaiImpulse.hintNext':
    '目標{hex}。このインパルスで各ユニットは1ヘクス移動します (目標へ向かって、目標から遠ざからない敵ヘクスへ、または目標に隣接して)。移動したユニットは他を待ち、次のインパルスの前に敵は各Banzaiヘクスに射撃できます。{total}中{moved}が移動済み。緑のヘクスをクリックして次のユニットを移動するか、Banzaiヘクスをクリックして別のユニットを選んでください。',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': '移動済み',
  'screen.banzaiImpulse.endHint': 'このユニットの突撃を目標の隣で終える (SK4 8.1.8.6)',
  'screen.banzaiImpulse.end': 'ここで突撃終了',
  'screen.onceDr.title': '先に{rule}を解決',
  'screen.onceDr.answerFirst': 'フェイズを続ける前にこの選択に答えてください。',
  'screen.onceDr.rule':
    'ゲームターン{turn}: drは{turn}未満でなければなりません。ゲーム中1回だけ行え、今行わなければ後のターンに持ち越せます。',
  'screen.onceDr.ruleText': '{rule}: {text}',
  'screen.onceDr.skip': 'このターンは行わない',
  'screen.onceDr.roll': 'drを行う',
  'screen.leaderPtc.hint':
    '{leader}: 2d6 +1 を士気と比較。上回るとこのプレイヤーターンはpinnedになります。',
  'screen.leaderPtc.take': '1PTCを受ける',
  'screen.acq.hint':
    '{gun}が捕捉していたユニットが分かれました。目標捕捉マーカーをそのうち1つに残してください (SK4 6.10): 琥珀色のヘクスをクリックするか、ここで選びます。他のユニットは捕捉されなくなります。',
  'screen.acq.keep': '{hex}に残す: {units}',
  'screen.czRtph.hint': {
    other:
      '敵の敗走の前に: {units}は混乱した敵ユニットを視認しています。隠蔽ユニットはRout Phaseでは無視されます (SK4 8.3.4): 今「?」を外して既知の敵ユニットになる (DM、強制敗走、Interdiction) か、そのまま維持してください。',
  },
  'screen.czRtph.keep': '隠蔽を維持',
  'screen.czRtph.drop': '「?」を外す',
  'screen.fortifyPanel.intro':
    '{step} この選択を確定した後、次のステップでユニットを配置します。確定後は変更できません。',
  'screen.fortifyPanel.stepLocations': '初期配置ステップ1: まず陣地化するLocationを選びます。',
  'screen.fortifyPanel.stepBuildings': '初期配置ステップ1: まず陣地化する建物を選びます。',
  'screen.fortifyPanel.locHowTo':
    '緑の建物ヘクスをクリックすると地上階を陣地化 (琥珀色)、もう一度でレベル1を追加 (紫、その家屋にある場合。地上階が先、ASLRB B23.912)、さらにもう一度で解除します。',
  'screen.fortifyPanel.exactly': { other: 'ちょうど{count} Location: {chosen}選択済み。' },
  'screen.fortifyPanel.upTo': { other: '最大{count} Location: {chosen}選択済み。' },
  'screen.fortifyPanel.chosen': '{max}中{n}',
  'screen.fortifyPanel.then': 'その後、上部バーの{label}。',
  'screen.fortifyPanel.buildings': {
    other:
      '緑の建物を最大{max}つクリックして陣地化し (もう一度クリックで取り消し)、その後上部バーの{label}。',
  },
  'screen.fortifyPanel.open': 'カードが選択を指定しています: 相手陣営にも見えます。',
  'screen.fortifyPanel.secret': '選択は意味を持つときまで秘密です。',
  'screen.fortifyPanel.pickLoc': '陣地化: {loc}',
  'screen.fortifyPanel.pickBuilding': '陣地化: 建物{building}',
  'screen.fortifyPanel.undo': '元に戻す',
  'screen.fortifyPanel.noLoc': 'まだLocationが選ばれていません',
  'screen.fortifyPanel.noBuilding': 'まだ建物が選ばれていません',
  'screen.taskDialog.tickOne': '少なくとも1ユニットにチェックを入れてください',
  'screen.taskDialog.directs': '指揮',
  'screen.taskDialog.declare': '宣言 (TI)',
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'まずMOL Check。成功すればこの着火DRに+2、失敗してもDRMなしで試みは続きます。混乱の危険はありません (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'MOL使用',
  'screen.kindleDialog.title': '{hex}に着火',
  'screen.kindleDialog.titleLevel': '{hex}のレベル{level}に着火',
  'screen.kindleDialog.terrain': '{title}: {terrain}、着火値{n}。',
  'screen.kindleDialog.director': '{leader}が指揮 (先にNTC。修正は逆になります)。',
  'screen.kindleDialog.prepFire':
    'チェックを入れたユニットは結果に関わらずすべてPrep Fireマーカーが置かれます。ここでの試みはすべて今事前指定されます (ASLRB B25.11)。',
  'screen.entrenchDialog.title': '{hex}で壕を掘る',
  'screen.entrenchDialog.terrain': '{title}: {terrain}。',
  'screen.entrenchDialog.terrainEnt': '{title}: {terrain}、ここに{name}あり。',
  'screen.entrenchDialog.terrainRoom': {
    other: '{title}: {terrain}、ここに{name}あり (あと{count} Squad分の余地)。',
  },
  'screen.entrenchDialog.dig': '最終DR ≤ 5で1Sのタコツボを掘り、掘ったユニットはその中に入ります。',
  'screen.entrenchDialog.digGrow':
    '最終DR ≤ 5で1Sのタコツボを掘り (既存のものを1サイズ拡大)、掘ったユニットはその中に入ります。',
  'screen.entrenchDialog.director':
    '{leader}がここでのすべてのDRを指揮し、TIとなって共に中に入ります。',
  'screen.entrenchDialog.ti':
    'チェックを入れたユニットは結果に関わらずこのプレイヤーターンの間TIになります (ASLRB B27.11, A4.8)。',
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    '指揮: ここでのすべてのDRに{drm}。TIとなり、共にタコツボに入ります (ASLRB B27.11)',
  'screen.douse.noFlame': 'ここにはもう炎はありません',
  'screen.douse.title': '{hex}で消火',
  'screen.douse.titleLevel': '{hex}のレベル{level}で消火',
  'screen.douse.hint':
    '{title}: Clearance DR {drm} · ≤ 2で消火 · 3–6でこのプレイヤーターンHampered。ユニットはこのプレイヤーターンの間TIです。DRはMFを消費せず即座に行うので、射撃を受けません。失敗するとLabor駒を得ます (ASLRB B24.72, B24.8)。',
  'screen.douse.hintDrms':
    '{title}: Clearance DR {drm} ({drms}) · ≤ 2で消火 · 3–6でこのプレイヤーターンHampered。ユニットはこのプレイヤーターンの間TIです。DRはMFを消費せず即座に行うので、射撃を受けません。失敗するとLabor駒を得ます (ASLRB B24.72, B24.8)。',
  'screen.douse.foughtHint':
    'ここにいるユニットはすべてこの炎の消火をすでに行ったか、誰も消火できません (ASLRB B24.72)',
  'screen.douse.flame': '炎 {n}',
  'screen.douse.hampered': '(Hampered)',
  'screen.douse.fought': '— これらのユニットは消火済み',
  'screen.clearance.toward': '{hex}方向',
  'screen.clearance.hexside': 'ヘクスサイド{k}',
  'screen.clearance.wire': '{hex}の鉄条網を除去',
  'screen.clearance.rubble': '{hex}の瓦礫を除去',
  'screen.clearance.mines': '{hex}の地雷原を除去',
  'screen.clearance.setDc': '{loc}にDC Clearanceを設置',
  'screen.clearance.roadblock': '{hex}の路上障害物を除去',
  'screen.clearance.die': '{title}: CCPh終了時に最終DR ≤ 2 · DRM {drm}、つまりDR {max}以下。',
  'screen.clearance.dieDrms':
    '{title}: CCPh終了時に最終DR ≤ 2 · DRM {drm} ({drms})、つまりDR {max}以下。',
  'screen.clearance.ti':
    'チェックを入れたユニットはこのプレイヤーターンの間TIになります (ASLRB A4.8)。失敗するとLabor駒を得ます (ASLRB {rule}, B24.8)。',
  'screen.clearance.tiMines':
    'チェックを入れたユニットはこのプレイヤーターンの間TIになります (ASLRB A4.8)。オリジナル12 (未熟なら11か12) で除去作業中の全ユニットが戦力低下。成功するとTrail Breakを置きます: そのヘクスサイドを越える進入は2倍のMFで攻撃を受けず、全ヘクスサイドを越えると地雷は消滅します。失敗するとLabor駒を得ます (ASLRB {rule}, B24.8)。',
  'screen.clearance.tiHazardous':
    'チェックを入れたユニットはこのプレイヤーターンの間TIになります (ASLRB A4.8)。DRまではHazardous Movementです: それらへの攻撃に-2、FFMO/FFNAMなし (ASLRB A4.62)。失敗するとLabor駒を得ます (ASLRB {rule}, B24.8)。',
  'screen.clearance.tiRubble':
    'チェックを入れたユニットはこのプレイヤーターンの間TIになります (ASLRB A4.8)。DRまではHazardous Movementです: それらへの攻撃に-2、FFMO/FFNAMなし (ASLRB A4.62)。ヘクス内ですべてのMFを消費し、成功するとTrail Breakを置きます: その2つのヘクスサイドを越える進入は瓦礫化前のコストになります。失敗するとLabor駒を得ます (ASLRB {rule}, B24.8)。',
  'screen.clearance.trailAcross': 'Trail Breakの方向',
  'screen.clearance.hero': '参加: ヒーロー -1 (ASLRB A15.24)',
  'screen.hdChoice.hint':
    '{firer}が{vehicle}に射撃。{label}。ハルダウンを取りますか、それとも代わりに{terrain}のTEM (To Hit +{tem}、すべての命中が有効) を取りますか? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'ハルダウン',
  'screen.hdChoice.inHex': 'ヘクス内',
  'screen.hdChoice.inHexCap': 'ヘクス内',
  'screen.hdChoice.hdHint':
    '砲塔への命中のみ有効。Case Q TEMなし、Height Advantageなし (ASLRB D4.2, D4.22)',
  'screen.hdChoice.hdNeed': 'ハルダウン ({need}以下で命中)',
  'screen.hdChoice.temHint':
    'ヘクス内のTEMをTo Hit DRMとして適用 (Case Q)。車体への命中も有効 (ASLRB B9.36, D4.2)',
  'screen.hdChoice.tem': '{terrain} TEM +{tem}',
  'screen.hdChoice.temNeed': '{terrain} TEM +{tem} ({need}以下で命中)',
  'screen.gunDuel.hint':
    '{firer}が{vehicle}への射撃を宣言しました (Gun Duel DRM {drm})。射撃側へのGun Duelで応じますか? Gun Duel DRMが低い方が先に射撃し、同じなら競りロールします。両者のTo Hit DRを先に行います (ASLRB C2.2401)。',
  'screen.gunDuel.hintAgain':
    '{firer}が{vehicle}へのさらなる射撃を宣言しました (Gun Duel DRM {drm}、ROF込み)。もう一度Gun Duelで応じますか? 各陣営の印刷ROFはマイナスのDRMとして数えます (ASLRB C2.2401)。',
  'screen.gunDuel.declareFirst': 'Gun Duel、{ammo} ({drm}): 先に射撃',
  'screen.gunDuel.declareSecond': 'Gun Duel、{ammo} ({drm}): 後から射撃',
  'screen.gunDuel.declareDrOff': 'Gun Duel、{ammo} ({drm}): 競りロール',
  'screen.gunDuel.declareHint':
    'CAを変えずに射撃側へBounding First Fire。後から撃つ射撃は、その射撃者が先に除去、混乱、Stun、Shockされると無効です (ASLRB C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Gun Duel、{mgs} ({drm}): 先に射撃',
  'screen.gunDuel.declareMgSecond': 'Gun Duel、{mgs} ({drm}): 後から射撃',
  'screen.gunDuel.declareMgDrOff': 'Gun Duel、{mgs} ({drm}): 競りロール',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Gun Duel、{attack} ({drm}): 先に射撃',
  'screen.gunDuel.bffDrOff': 'Gun Duel、{attack} ({drm}): 競りロール',
  'screen.gunDuel.declareBffHint':
    'MPを消費する前の車両へDefensive First Fire。後から撃つ射撃は、その射撃者が先に除去、混乱、Stun、Shockされると無効です (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': '車両のBounding First Fireを今解決します',
  'screen.gunDuel.decline': 'Gun Duelしない',
  'screen.gunDuel.declineHint':
    'Defensive First Fireの射撃を今解決します。車両は移動中に後で射撃することもできます',
  'screen.multipleHit.hintRoll':
    '{weapon}がオリジナルのゾロ目で{target}に命中: 2発命中 (ASLRB C3.8)。2回目のIFT DRを振ってどちらかを使いますか、それとも1回目を維持しますか? 敵のSANと同じDRが出ると、使わなくても敵のスナイパーが発動します (A14.1)。',
  'screen.multipleHit.hintPick':
    '{weapon}がオリジナルのゾロ目で{target}に命中: 2発命中 (ASLRB C3.8)。どちらのEffects DRを使いますか?',
  'screen.multipleHit.roll': '2回目のDRを振る',
  'screen.multipleHit.rollHint': '2回目のIFT DRを振り、どちらかを使う (ASLRB C3.8)',
  'screen.multipleHit.keep': '1回目を維持: {option}',
  'screen.multipleHit.keepHint': '1回目のIFT DRを使い、2回目は振らない (ASLRB A14.1 & C3.8のQ&A)',
  'screen.multipleHit.useFirst': '1発目: {option}',
  'screen.multipleHit.useSecond': '2発目: {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}、{location} {facing}、TK {tk}: {result}',
  'screen.multipleHit.optionItt': 'DR {dr}: {result}',
  'screen.multipleHit.hull': '車体',
  'screen.multipleHit.turret': '砲塔',
  'screen.multipleHit.tk.kill': '撃破',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilized',
  'screen.multipleHit.tk.possibleShock': 'Shockの可能性',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': '効果なし',
  'screen.multipleHit.tk.dud': '不発',
  'screen.waRph.hintAttacker':
    'Rally Phase終了時: 路上障害物に隣接する自ユニットのヘクスメニューからWall Advantageを主張または放棄し、続けてください (攻撃側が先、次に防御側。ASLRB B9.322)。',
  'screen.waRph.hintDefender':
    'Rally Phase終了時: 路上障害物に隣接する自ユニットのヘクスメニューからWall Advantageを主張または放棄し、続けてください (防御側、攻撃側の後。ASLRB B9.322)。',
  'screen.waRph.done': 'Wall Advantage終了',
  'screen.ovrEvade.hint':
    '{hex}の{smc}が{units}にオーバーランされています: 留まって戦う (First Fireの後すぐにCC) か、射撃を受けずに攻撃側が選ぶヘクスへ抜け出すかを選んでください (ASLRB A4.151)。',
  'screen.czOvr.hint':
    '探知の結果、{hex}には{who}しかいませんでした: そのヘクスメニューを開いてオーバーランするか、戻ってください (ASLRB A12.15)。',
  'screen.ovrPlace.hint': '{smc}を琥珀色のヘクスのいずれかに置いてください (ASLRB A4.151)。',
  'screen.tpbf.fallback': '強制TPBF (A8.312)',
  'screen.tpbf.fire': '射撃 (必須、A8.312)',
  'screen.tpbf.fireSw': '全SWで射撃 ({sw})',
  'screen.tpbf.rule':
    '進入されたLocationのユニットが先に射撃しなければなりません (ASLRB A8.312): それが済むまで、他のFirst Fireもパスもできません。',
  'screen.wireDrop.hint':
    '{unit}は鉄条網脱出drで{dr}を出し、残りMFは{mf}です。SWを鉄条網の上に残してMFを空けるか、持ったままこのMPhは鉄条網の上で立ち往生するかを選んでください (ASLRB B26.4)。',
  'screen.wireDrop.leave': '{sw}を鉄条網に残す',
  'screen.wireDrop.keep': '持ったまま (立ち往生)',
  'screen.breach.hintUnknown':
    '{hex}が要塞化建物Locationであれば、KIAはそこに突破口を開きます: 射線がヘクススパインに沿っていたので、2つのヘクスサイドのどちらに突破口が開くか選んでください (ASLRB B23.9221)。それが陣地かどうかは公開されるまで秘密です (ASLRB B23.911)。',
  'screen.breach.hint':
    '{hex}のKIAが要塞化建物Locationに突破口を開きます: 射線がヘクススパインに沿っていたので、2つのヘクスサイドのどちらに突破口が開くか選んでください (ASLRB B23.9221)。',
  'screen.breach.side': '{hex}側',
  'screen.setupTray.title': '配置するユニット',
  'screen.setupTray.setupHint':
    'トレイかスタックカードで駒を選び、緑のヘクスをクリックするか、そこへドラッグします。ユニットを選ぶと武器も一緒に選ばれます。武器だけを動かすにはユニットのチェックを外してください。スタックを繰り返しクリックすると駒が順に選ばれます。配置済みの駒はここへドラッグで戻せば取り消しです。Escで選択を解除します。',
  'screen.setupTray.setupGunHint':
    'トレイかスタックカードで駒を選び、緑のヘクスをクリックするか、そこへドラッグします。ユニットを選ぶと武器も一緒に選ばれます。武器だけを動かすにはユニットのチェックを外してください。スタックを繰り返しクリックすると駒が順に選ばれます。配置済みの駒はここへドラッグで戻せば取り消しです。Escで選択を解除します。Gunを選ぶとcrewも選ばれます。分けるにはどちらかのチェックを外してください。配置したGunの周囲のリングをクリックすると射界を設定できます。',
  'screen.setupTray.appearHint':
    'このターンに登場する各ユニットを緑のヘクスに配置してください: カードが指定するマップ上のヘクスです (そこに登場し、進入する盤端はありません)。武器は同じグループのユニットがいるヘクスに置き、そのユニットが携行します。',
  'screen.setupTray.appearSome':
    'マップ上に登場するユニットは、カードが指定する緑のマップヘクスに置きます。',
  'screen.setupTray.enterHint':
    'このターンに進入するものはすべて、進入盤端に沿った盤外ヘクス (緑) に配置してください。Movement Phaseにそこから、カードが許すマップヘクス (指定がある場合は青) へ進入します。武器は同じグループのユニットがいるヘクスに置き、そのユニットが携行します。',
  'screen.setupTray.reserve':
    '最大{mmc} MMC、{smc} SMC、{sw} SWをここに未配置のまま残せます。それらはターン{turn}に{edges}盤端から進入します。',
  'screen.setupTray.reserveLabel':
    '{label}: 最大{mmc} MMC、{smc} SMC、{sw} SWをここに未配置のまま残せます。それらはターン{turn}に{edges}盤端から進入します。',
  'screen.setupTray.with': '{unit}と共に',
  'screen.setDcSetup.chooseDetonator': '各Set DCの起爆者を選択:「起爆者…」、次にマップ上のハンドル',
  'screen.setDcSetup.chooseDetonatorPlace':
    '各Set DCの起爆者を選択:「起爆者…」、次にマップ上のハンドル (先にユニットを配置してください: ハンドルは配置済みの歩兵に表示されます)',
  'screen.setDcSetup.title': 'Set DC',
  'screen.setDcSetup.specialRule': '特別ルール',
  'screen.setDcSetup.hint':
    '{title} ({rule}: 最大{count}): ゲーム開始前に自軍配置エリアのLocationに設置するDC。ターン1から、記録したユニットが2–6ヘクス離れたLOS内からNTCで起爆: 36 FP、-3、TEMなし (ASLRB A23.7, A23.71)。',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule}: 最大{count}、それぞれ任意で隠匿可): ゲーム開始前に自軍配置エリアのLocationに設置するDC。ターン1から、記録したユニットが2–6ヘクス離れたLOS内からNTCで起爆: 36 FP、-3、TEMなし (ASLRB A23.7, A23.71)。隠匿したものは捜索されるか起爆されるまで他の誰にも見えません (A23.72)。',
  'screen.setDcSetup.placed': '{loc}に設置、起爆者{detonator}',
  'screen.setDcSetup.placedHidden': '{loc}に設置 (隠匿)、起爆者{detonator}',
  'screen.setDcSetup.unitDc': '{unit}のDC',
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': '{loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    '次に起爆するユニットのハンドルをクリック (Escまたは他の場所のクリックで閉じます)',
  'screen.setDcSetup.detonator': '起爆者…',
  'screen.setDcSetup.hidden': '隠匿',
  'screen.setDcSetup.takeBack': '取り消す',
  'screen.setDcSetup.setHint':
    '次に緑のヘクスをクリック: DCは地上のLocationに置かれます (ホイールでヘクス内の別のLocationに移せます)',
  'screen.setDcSetup.clickHex': '緑のヘクスをクリック…',
  'screen.setDcSetup.set': 'このDCを設置',
  'screen.setDcSetup.sendHint':
    'Set DCと起爆者を今送信します。ユニットは「初期配置を確定」で続きます',
  'screen.setDcSetup.send': 'DCを設置',
  'screen.setupDeploy.refused': 'Squadを分割: {why}',
  'screen.setupDeploy.quota':
    'Squadを分割 ({rule}: {total}中最大{max}、無料、leaderやタスクチェック不要。{used}分割済み)。Squadのヘクスと武器は1つ目のHalf-Squadが引き継ぎ、2つ目はトレイに入ります。その後どちらにも相手の武器を持たせられます。「元に戻す」で分割を取り消せます。',
  'screen.setupDeploy.unitIn': '{hex}の{unit}',
  'screen.setupDeploy.aslHint': 'このSquadを2つのHalf-Squadに置き換える (ASLRB A2.9)',
  'screen.setupDeploy.asl': '2 HSに分割',
  'screen.setupDeploy.rule':
    '{rule}: 初期配置中に最大{max} Squadをそれぞれ2つのHalf-Squadに分割できます ({total}中{used}分割済み)。Squadのヘクスと武器は1つ目のHalf-Squadが引き継ぎ、2つ目はトレイに入ります。「元に戻す」で分割を取り消せます。',
  'screen.setupDeploy.usmc':
    'SK4 8.4: Good Orderの米海兵隊7-6-8は、配置時に2つの3-4-8 Half-Squadに分割できます。Squadのヘクスと武器は1つ目のHalf-Squadが引き継ぎ、2つ目はトレイに入ります。「元に戻す」で分割を取り消せます。',
  'screen.setupDeploy.skHint': 'このSquadを2つのHalf-Squadに置き換える',
  'screen.setupDeploy.sk': '2 HSに分割',
  'screen.caFacing.hint':
    '{hex}の{unit}の向き: ヘクス周囲のリングの一区画をクリックして、そのヘクススパインに射界を向けます (ポイントすると射界をプレビュー)。',
  'screen.caFacing.turret':
    '{hex}の{unit}の砲塔の向き: ヘクス周囲のリングの一区画をクリックして、そのヘクススパインに砲塔射界を向けます (ポイントすると射界をプレビュー)。',
  'screen.caFacing.later': '後で',
  'screen.setupGuns.entry': '{hex}の{gun}: {arc}',
  'screen.setupGuns.needsCa': '射界の設定が必要',
  'screen.hiddenSetup.forces':
    '{rule}: {groups}は隠匿配置されます: 射撃または移動するか、敵ユニットがそのヘクスに進入する・進入を試みる (またはOpen Groundで視認する) まで、エンジンはそれらと武器を敵のマップに表示しません。',
  'screen.hiddenSetup.forcesTerrain':
    '{rule}: {groups}はConcealment Terrain (ジャングル、竹林、クナイ草原、ヤシ林、小屋) に置かれた場合は隠匿配置、それ以外では公開配置されます: 射撃または移動するか、敵ユニットがそのヘクスに進入する・進入を試みる (またはOpen Groundで視認する) まで、エンジンはそれらと武器を敵のマップに表示しません。',
  'screen.hiddenSetup.list': '隠匿: {units}。',
  'screen.hiddenSetup.lead': '{rule}: {how}',
  'screen.hiddenSetup.leadQuota': '{rule}: {quota} {how}',
  'screen.hiddenSetup.quota':
    'MMC最大{se} ({used}使用済み。同行するleader、HIPのGunは無料) を隠匿配置できます:',
  'screen.hiddenSetup.se': { other: '{count} Squad相当' },
  'screen.hiddenSetup.byDefault':
    '配置したユニットは武器と共に隠匿配置され、射撃または移動するか敵ユニットに発見されるまで敵のマップに表示されません。公開するにはスタックを右クリックして{label}を選んでください。',
  'screen.hiddenSetup.byDefaultOutside':
    'Open Ground以外に配置したユニットは武器と共に隠匿配置され、射撃または移動するか敵ユニットに発見されるまで敵のマップに表示されません。公開するにはスタックを右クリックして{label}を選んでください。',
  'screen.hiddenSetup.onRequest':
    'スタックを右クリックして{label}を選ぶと、射撃または移動するか敵ユニットに発見されるまで、そのスタックと武器をマップに表示しません。',
  'screen.hiddenSetup.onRequestOutside':
    'Open Ground以外のスタックを右クリックして{label}を選ぶと、射撃または移動するか敵ユニットに発見されるまで、そのスタックと武器をマップに表示しません。',
  'screen.concealSetup.asl':
    '隠蔽 (ASLRB A12.12): あなたのOBには{counters}があります ({used}使用済み)。Terrain Chartで赤字の地形 (車両は森林道路または果樹園道路ヘクス、A12.2) に置きます: そこでスタックを右クリックして{label}を選ぶか、ダミースタックを追加してください (A12.11)。',
  'screen.concealSetup.sk':
    '隠蔽 (SK4 8.3): あなたのOBには{counters}があります ({used}使用済み)。Concealment Terrain (ジャングル、ヤシ林、クナイ草原、竹林、小屋、建物) に配置したスタック1つにつき1個: そこでスタックを右クリックして{label}を選んでください。',
  'screen.concealSetup.counters': { other: '「?」駒{count}個' },
  'screen.concealSetup.conceal': '隠蔽',
  'screen.setupProgress.hint':
    '{placed}配置済み · すべて置いたら上部バーの{confirm}、またはマップを右クリックして確定するか残りを自動配置します。',
  'screen.setupProgress.hintReserve':
    '{placed}配置済み · すべて置いたら (または残りを予備として残すなら) 上部バーの{confirm}、またはマップを右クリックして確定するか残りを自動配置します。',
  'screen.dcPending.title': 'DC設置:',
  'screen.dcPending.into': '{placer}が{loc}にDCを設置しようとしています。',
  'screen.dcPending.intoVehicle': '{placer}が{vehicle}に対して{loc}にDCを設置しようとしています。',
  'screen.dcPending.breach':
    '{placer}が{loc}から{hex}に突破口を開くためにDCを設置しようとしています。',
  'screen.dcPending.breachVehicle':
    '{placer}が{vehicle}に対して、{loc}から{hex}に突破口を開くためにDCを設置しようとしています。',
  'screen.dcPending.rule':
    '設置者があなたのDefensive First Fire終了後もまだ混乱もpinnedもしていない場合にのみ設置されます (SK4 4.3): 阻止するなら今射撃してください。',
  'screen.fireLane.hint':
    '{mg}のFire Laneを配置: 光っているグレイン上の輪付きヘクスをポイントするとFPが表示され、クリックで選択 (L/RでAlternate Hex Grainの側を選択)、その後マップ上の ✓ 配置。右クリックまたはEscで取りやめます (ASLRB A9.22, A9.221)。',
  'screen.rofResidual.hint':
    '{weapons}はRate of Fireを維持しましたが、{hex}にはもう射撃する対象がありません。ROFを維持する (武器はマーカーなしのままで、このフェイズ再度射撃可能) か、放棄して攻撃のResidual FPを次に進入するユニットのために残すかを選んでください (SK1 3.3.1)。',
  'screen.rofResidual.hintYours':
    'あなたの武器はRate of Fireを維持しましたが、{hex}にはもう射撃する対象がありません。ROFを維持する (武器はマーカーなしのままで、このフェイズ再度射撃可能) か、放棄して攻撃のResidual FPを次に進入するユニットのために残すかを選んでください (SK1 3.3.1)。',
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': '狙う対象',
  'screen.pfPanel.aimVehicle': '車両 (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry': '建物内の歩兵またはGun (1ユニットに16 FP)',
  'screen.pfPanel.fromBuilding': '建物から',
  'screen.pfPanel.backblast': 'ヘクスにBackblast (1 FP、色付きdr)',
  'screen.pfPanel.noBackblast': 'To Hit +2、Backblastなし',
  'screen.pfPanel.check': 'PFチェック',
  'screen.pfPanel.needs': '{need}が必要',
  'screen.pfPanel.toHit': 'To Hit',
  'screen.pfPanel.shotsLeft': '残り射撃数',
  'screen.pfPanel.shotsOf': '{cap}中{left}',
  'screen.pfPanel.hintMoving':
    '移動中のスタックを右クリックして{label}を選びます。先にチェックを行います: ≥ 4でPFなし (ユニットは射撃しておらず、射撃数も消費しません)、オリジナル6でpinnedになります。',
  'screen.pfPanel.hintTarget':
    '目標ヘクスを右クリックして{label}を選びます。先にチェックを行います: ≥ 4でPFなし (ユニットは射撃しておらず、射撃数も消費しません)、オリジナル6でpinnedになります。',
  'screen.composer.target': '目標',
  'screen.composer.firing': '射撃',
  'screen.composer.directedBy': '指揮',
  'screen.composer.noLeader': 'leaderなし',
  'screen.composer.spray': '{hex}と{other} (Spraying Fire、A9.5)',
  'screen.composer.readyMoving':
    '準備完了: 移動中のスタックをクリックして射撃。他の自軍スタックを右クリックするとFire Groupに追加 (指揮射撃ならそのleaderを指定)、射撃中のスタックを右クリックするとキャンセルします。',
  'screen.composer.readyEnemy':
    '準備完了: 敵ヘクスをクリックして射撃。他の自軍スタックを右クリックするとFire Groupに追加 (指揮射撃ならそのleaderを指定)、射撃中のスタックを右クリックするとキャンセルします。',
  'screen.composer.howToFire':
    '自軍スタックを右クリック (または長押し) して{fire} (必要ならleaderが指揮)、Gunなら{gun}を選びます。一部のユニットだけで射撃するには、先にスタックカードでチェックを外してください。',
  'screen.composer.fireGun': 'Gun射撃…',
  'screen.composer.orPass': 'またはパス (上部バーかP)。',
  'screen.moveComposer.start':
    'スタックを右クリックして{move}、または{moveAs}でDouble Time (CX) かAssault Movementを選びます。一部のユニットだけ移動するにはスタックカードでチェックを入れます。その後、緑のヘクスをクリックしてください。',
  'screen.moveComposer.exitHint':
    'ユニットは紫のヘクスからマップを離れます: スタックをそこへ移動し、マップ端の外の緑のヘクスをクリックするとスタック全体が退出します。',
  'screen.moveComposer.moving': '移動中',
  'screen.moveComposer.mpLeft': '残りMP',
  'screen.moveComposer.leftOf': '{allowance}中{left}',
  'screen.moveComposer.leftOfSpent': '{allowance}中{left} · {spent}消費',
  'screen.moveComposer.status': '状態',
  'screen.moveComposer.stopped': '停止',
  'screen.moveComposer.started': '移動中',
  'screen.moveComposer.notStarted': '未発進',
  'screen.moveComposer.dummyAs': '{name}として移動する⅝"のダミースタック',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': '砲塔{spine}',
  'screen.moveComposer.delay': '待機',
  'screen.moveComposer.delayHint':
    'その場でMPを消費: 待機全体でDefensive First Fireの機会は1回。MPはBounding First Fire DRMに算入されます',
  'screen.moveComposer.delayAllHint': '残りのMPをここで待機に使う',
  'screen.moveComposer.delayAll': '全{left}',
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': '実行',
  'screen.moveComposer.bffMg': 'MGでBounding First Fire: 目標ヘクスをクリックしてください。',
  'screen.moveComposer.stoppedHint':
    '{title} 車体を旋回するか前進する前に、車両を右クリックして{start}してください (ASLRB D2.12: Motion状態でない車両は、ヘクスへの進入またはVCAの変更に発進MPを支払います)。',
  'screen.moveComposer.stoppedTitle': '停止中:',
  'screen.moveComposer.drive': '前方の緑のヘクスをクリックして前進 (車両射界内)。',
  'screen.moveComposer.enterHex':
    '使用可能な場合は、上の{enterHex}で目的地を選び、進入時に最低限より多くを消費できます (SK4 3.3.2)。',
  'screen.moveComposer.turn':
    '車両の横の{hull}ハンドルで車体を旋回 (ヘクススパインごとに1 MP)、{turret}ハンドルで砲塔を旋回 (無料)。または射界外の隣接ヘクスをクリックして車体をその方向へ旋回するか、{q}/{e}と{a}/{d}を押してください。',
  'screen.moveComposer.hullHandles': '車体',
  'screen.moveComposer.turretHandles': '砲塔',
  'screen.moveComposer.vehicleMenu':
    '車両を右クリックして{stop}、{ceBu}の切替、{bff}の射撃、または{end}。',
  'screen.moveComposer.stop': '停止',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': '移動終了',
  'screen.moveComposer.delayHow':
    '停止中は、任意のMPを一度に{delay}できます ({s}で1 MP、または上の待機欄)。一度も停止しなかった車両はMotion状態で終わります (SK4 3.3.2)。',
  'screen.moveComposer.mode': 'モード',
  'screen.moveComposer.assaultHint':
    'SK1 3.3: 最大1ヘクス、ユニットのMFをすべて使う移動は不可。FFNAMを受けません',
  'screen.moveComposer.doubleTimeHint': 'SK1 3.3: MF +2。ユニットは移動開始時からCX',
  'screen.moveComposer.assault': 'Assault Movement (1ヘクス、1 MF残す)',
  'screen.moveComposer.doubleTime': 'Double Time (MF +2、CX)',
  'screen.moveComposer.mfLeft': '残りMF',
  'screen.moveComposer.roadBonus': '(道路移動で+1: ここまでのヘクスサイドがすべて道路、SK1 1.1.1)',
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': '未試行',
  'screen.moveComposer.smokeTried': '試行済み (MPhにつき1ユニット1回)',
  'screen.moveComposer.smokeTriedBy': '{tried}が試行済み。{rest}はまだ試行可能',
  'screen.moveComposer.woodsRoad': '森林道路',
  'screen.moveComposer.woodsRoadRoad':
    '道路上: 森林TEMなし。木々越しに見ていない射撃者に対してFFMO -1',
  'screen.moveComposer.woodsRoadWoods': '森林内: 森林TEM +1',
  'screen.moveComposer.orchardRoad': '果樹園道路',
  'screen.moveComposer.orchardRoadRoad': '道路上: LOSが道路上に留まる射撃者に対してFFMO -1',
  'screen.moveComposer.orchardRoadOrchard': '果樹園内: FFMOなし、道路ボーナスなし',
  'screen.moveComposer.bypass': { other: '{hex} · {sides} (ヘクスサイド{count}) · {cost} MF' },
  'screen.moveComposer.nextIn': '次は{hex}',
  'screen.moveComposer.bypass2nd': '2つ目のヘクスサイドは追加コストなし',
  'screen.moveComposer.bypass3rd':
    '3つ目のヘクスサイドで{hex}のBypassが2倍の{mf} MFに: +{base} MF (ASLRB A4.31)',
  'screen.moveComposer.bypassMore': '以降のヘクスサイドは追加コストなし (2倍分は支払済み)',
  'screen.moveComposer.mustLeave': '離脱必須',
  'screen.moveComposer.mustLeaveEnter':
    'Bypassで移動を終えられません (ASLRB A4.32): {hex}へ進入 ({mf} MF)',
  'screen.moveComposer.mustLeaveOr':
    'Bypassで移動を終えられません (ASLRB A4.32): {hex}へ進入 ({mf} MF)、または{exits}へ移動',
  'screen.moveComposer.stuck': {
    other: '{units}には、ここからどのヘクスへ進むMFも残っていません。',
  },
  'screen.moveComposer.leaveStuck': { other: 'ここに残して、{rest}で続行' },
  'screen.moveComposer.exitUnitHint': 'ここでマップを離れる (盤外ヘクスへの進入MFを消費)',
  'screen.moveComposer.manhandle':
    '{gun}を人力移動中: 緑のヘクスをクリックして、現在の向きまたは新しい向きでそこへ押します (MF 2倍、M{m}に対するDR)。スタックを右クリックして{end}。',
  'screen.moveComposer.endItsMove': '移動終了',
  'screen.manhandle.push': 'Gunを{hex}へ押す',
  'screen.manhandle.pushHint': 'Gunは射界を維持します。MF 2倍、M#に対するDR (SK4 6.5)',
  'screen.manhandle.pushTurn': 'Gunを{hex}へ押して旋回',
  'screen.manhandle.pushTurnHint':
    'リング上で新しい射界を選ぶと押し込みを行います: 押し込みが成功した場合のみGunは旋回します (SK4 6.5)',
  'screen.manhandle.turnNote': '押し込みが成功したら、この向きで{hex}へ押す',
  'screen.moveComposer.everyPush': 'ここでの各押し込み: {drms}。',
  'screen.moveComposer.noLaborCx': 'Labor、CX、補助、弾薬不足のDRMなし',
  'screen.moveComposer.pushRoadblock': '既知の路上障害物のヘクスサイドを越えると+2 (ASLRB C10.3)。',
  'screen.moveComposer.dashTo':
    '{hex}へDash (ASLRB A4.63): そこへ至る経路が複数あります。横断する琥珀色の道路ヘクスをクリックするか、森林道路または建物道路ヘクスの番号付きの角をクリックして障害物をBypassで回り込むDashを行います (A4.63のQ&A)。スタックはすぐに道路Locationへ入り、次の一歩は{hex}に限られます。別の琥珀色のヘクスで終点を変更、Escで戻ります。',
  'screen.moveComposer.dash':
    'Dash (ASLRB A4.63): 道路の先の琥珀色のヘクスをクリックしてそこへのDashを宣言します。スタックはすぐに道路へ入り、次の一歩はそのヘクスに限られます。Escでキャンセル。',
  'screen.moveComposer.click': '緑のヘクスをクリックして移動。',
  'screen.moveComposer.clickExit':
    '緑のヘクスをクリックして移動。紫のヘクスからはスタックがマップを離れられます: マップ端の外の緑のヘクスをクリックするか、スタックを右クリックして「マップから退出」を選んでください。',
  'screen.moveComposer.menu':
    'スタックを右クリックして{end}、Smoke発射、DC設置、SW回収、マップからの退出。',
  'screen.moveComposer.menuLeave':
    'スタックを右クリックして{end}、一部ユニットの残留 (先にチェック)、Smoke発射、DC設置、SW回収、マップからの退出。',
  'screen.moveComposer.smokePlan':
    'まとめて投擲、スタック全体で{mf} MF: {throws}。すべてロールした後、防御側はスタックに射撃できます。',
  'screen.moveComposer.smokeNext':
    '{unit}の{kind}目標ヘクス (琥珀色) をクリック ({kind} dr ≤ {need}): このヘクスなら1 MF、隣接ヘクスなら2 MF、スタック全体で。',
  'screen.moveComposer.smokeNextAsl':
    '{unit}の{kind}目標ヘクス (琥珀色) をクリック ({kind} dr ≤ {need}): スタック自身のLocationなら1 MF、それ以外なら2 MF、スタック全体で。',
  'screen.moveComposer.smokeAnother':
    'スタック横のハンドルをクリックすると、別のユニットが次に投擲します。',
  'screen.moveComposer.smokeOthers': 'その後、他のユニットも同じMFで投擲できます (ASLRB A4.2)。',
  'screen.moveComposer.smokeKinds': 'ホイールの「Smoke…」と「WP…」で次の投擲の種類を変更します。',
  'screen.moveComposer.smokeReach':
    '手榴弾が届かないヘクスにはその理由が表示されます。Escで移動に戻ります。',
  'screen.moveComposer.smokeThrow':
    'マップ上のスタック横の「投擲」でロールします。Escで取り消します。',
  'screen.moveComposer.dcTarget':
    'DCの目標ヘクスをクリック (琥珀色。そこに敵AFVがいればそれが目標)。',
  'screen.rallyComposer.hint':
    '混乱ユニットのいるスタックを右クリックして、回復、武器の回収、装備の受け渡しを行います。',
  'screen.rallyComposer.selfRally': '{unit}は自己回復可能',
  'screen.rallyComposer.rally': '{leader}は{unit}を回復可能',
  'screen.routComposer.routing': '敗走中',
  'screen.routComposer.refigured':
    '目的地はここから再計算されます (ASLRB A10.51。理由はログに表示): 新しい目的地を、マップ上の光っているヘクス (建物のレベルはハンドル) またはホイールから指定してください。',
  'screen.routComposer.mayStop':
    'ここで敗走を終えるか、そのまま別の建物または森林ヘクスへ進めます (SK1 3.6)。',
  'screen.routComposer.stopWhy': '{why}。琥珀色のヘクスをクリックして敗走を続けてください。',
  'screen.routComposer.notReachedEnds':
    '終了できる建物または森林ヘクス ({ends}、ROUT END表示) にまだ到達していません: 琥珀色のヘクスをクリックして敗走を続けてください。射撃可能な敵から見えるOpen GroundではInterdictionを受けます。',
  'screen.routComposer.notReached':
    '終了できる建物または森林ヘクス (ROUT END表示) にまだ到達していません: 琥珀色のヘクスをクリックして敗走を続けてください。射撃可能な敵から見えるOpen GroundではInterdictionを受けます。',
  'screen.routComposer.stopHere': 'ここで停止',
  'screen.routComposer.endHereHint':
    '地雷原でHSに減少: 敗走を続けるか、ここで終えることができます (ASLRB B28.413)',
  'screen.routComposer.endHere': 'ここで敗走終了',
  'screen.routComposer.designate':
    'まず目的地を指定してください (ASLRB A10.51): 合法な目的地はMFと共に光って表示され、建物のレベルはヘクスのハンドルで示されます。ポイントすると経路とInterdictionを受け得る場所が表示され、クリックで指定します。その後、そこへの到達を試みなければなりません: 琥珀色のヘクスはまだ到達可能な一歩です。',
  'screen.routComposer.hint':
    '{must}と表示されたユニットは敗走しなければなりません (マップ上で赤)。混乱ユニットをクリックしてから琥珀色のヘクスをクリックすると1ヘクスずつ進みます。またはヘクスを右クリックしてください。最寄りの建物または森林 (ROUT END表示) を目指さなければなりませんが、経路は自由に選べます。ヘクスをポイントすると進入できない理由が表示されます。',
  'screen.routComposer.mustRout': '敗走必須',
  'screen.routComposer.oneAtATime':
    '{title} (SK1 3.6。同行できるのはleaderのみ): 選択したユニットのうち、クリックしたヘクスへ進める最初のユニットが出発し、他はその敗走が終わるまで待ちます。',
  'screen.routComposer.oneAtATimeTitle': '混乱ユニットは1つずつ敗走します',
  'screen.routComposer.done': '完了',
  'screen.routComposer.notOver': '敗走中 — 未完了',
  'screen.routComposer.mustRoutReason': '敗走必須 — {reason}',
  'screen.routComposer.staysNoDm': '留まる — DMなし',
  'screen.routComposer.staysMelee': '留まる — 乱戦中',
  'screen.routComposer.mayRout': '敗走可能',
  'screen.routComposer.escortHint':
    'Good Orderのleaderはユニットと共に敗走できます: そのDRMはInterdiction MCを助けますが、失敗するとleaderは死亡します (SK1 3.6)',
  'screen.routComposer.goesAlong': '{leader}が同行',
  'screen.routComposer.noBroken': '混乱ユニットなし',
  'screen.routComposer.lowCrawlHint':
    'MF割当をすべて使う1ヘクスの敗走で、Interdictionを受けません。それでも最寄りの建物または森林を目指さなければなりません (SK1 3.6)',
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn': '— 琥珀色のヘクスをクリックするとそこへLow Crawl',
  'screen.advanceComposer.hint':
    'ユニットを選択し (クリック、またはスタックを右クリックして{label})、隣接する緑のヘクスをクリックしてください。',
  'screen.ccComposer.hex':
    '白兵戦ヘクス (マップ上で赤) を右クリックして{label}を選んでください: {hexes}。順番は自由に選べます。',
  'screen.ccComposer.announce':
    '{hex}での宣言の前に、パネルで告知してください: ユニットを撤退ゾーンへドラッグすると乱戦から撤退 (ASLRB A11.2)、leaderを単独ゾーンへドラッグすると単独で攻撃 (A11.14)。混乱ユニットは撤退しなければなりません (A11.16)。',
  'screen.ccComposer.withdrawInfiltration':
    '浸透 (ASLRB A11.22): ユニットを撤退ゾーンへドラッグ (またはそこでクリック) し、マップ上でLocationをクリックしてください。進入可能なLocationが光って表示されます。',
  'screen.ccComposer.withdraw':
    '白兵戦は終了しました: ユニットを撤退ゾーンへドラッグ (またはそこでクリック) し、マップ上でLocationをクリックしてください。進入可能なLocationが光って表示されます。',
  'screen.ccComposer.arrange':
    '{hex}での白兵戦の前に、パネルでleaderを自軍Squadの上にドラッグできます: leaderはスタックしているユニットと共に攻撃・防御します。',
  'screen.ccComposer.declare':
    'パネルで自軍ユニットとその目標を攻撃グループにドラッグし、確定してください。各ユニットは1回攻撃し、1回攻撃されます (SK1 3.8)。',
  'screen.ccComposer.declareOvr':
    '{title}、MPh中: パネルで自軍ユニットとその目標を攻撃グループにドラッグし、確定してください。各ユニットは1回攻撃し、1回攻撃されます (SK1 3.8)。',
  'screen.ccComposer.ovrTitle': '歩兵オーバーランCC (A4.152)',
  'screen.endHint.press': '上部バーの{label}を押してください。',
  'screen.fortList.locations': { other: '{side}の陣地化Location' },
  'screen.fortList.buildings': { other: '{side}の陣地化建物' },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(秘密)',
  'screen.fortList.revealed': '公開済み',
  'screen.fortList.hidden': '隠匿',
  'screen.fortList.building': '建物{building}',
  'screen.decisionTitle.firstFireEnding': '移動完了: Defensive First Fire?',
  'screen.decisionTitle.firstFire': 'Defensive First Fire?',
  'screen.decisionTitle.rofResidual': 'ROFを維持するか、Residual FPを残すか?',
  'screen.decisionTitle.concealRtph': 'Rout Phase: 隠蔽を外す?',
  'screen.decisionTitle.motionFacing': 'Motion状態: どちらを向く?',
  'screen.decisionTitle.setup': 'シナリオの初期配置',
  'screen.decisionTitle.appearAll': '増援をマップ上に配置',
  'screen.decisionTitle.offboard': '増援を盤外に配置',
  'screen.decisionTitle.appearSome': '増援を配置',
  'screen.decisionTitle.fortifyLocsSecret': 'Locationを陣地化 (秘密)',
  'screen.decisionTitle.fortifyLocs': 'Locationを陣地化',
  'screen.decisionTitle.fortifyBuilding': '建物を陣地化',
  'screen.decisionTitle.fortifyBuildingsSecret': '建物を陣地化 (秘密)',
  'screen.decisionTitle.breach': '突破口: どのヘクスサイド?',
  'screen.decisionTitle.wire': '鉄条網: PPを上に残す?',
  'screen.decisionTitle.czOvr': '探知: SMCをオーバーランするか戻るか?',
  'screen.decisionTitle.ovrEvade': 'オーバーラン: 留まるか抜け出すか?',
  'screen.decisionTitle.ovrPlace': 'オーバーラン: SMCはどこへ?',
  'screen.decisionTitle.boreSight': 'Bore Sight Location (C6.42)',
  'screen.decisionTitle.bombard': 'Bombardment: 範囲を指定 (C1.81)',
  'screen.decisionTitle.sniperPlace': 'スナイパー駒を配置 (A14.2)',
  'screen.decisionTitle.sniperReposition': 'スナイパー駒を再配置 (A14.2)',
  'screen.decisionTitle.sniperChoice': 'スナイパーの目標を選択 (A14.2)',
  'screen.decisionTitle.tpbf': '強制TPBF (A8.312)',
  'screen.decisionTitle.blaze': '大火: 離れるか留まるか?',
  'screen.decisionTitle.volBreak': 'Rout Phase: 自発的に混乱する? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'スタックと集結ヘクス',
  'screen.decisionTitle.scatterRoll': '次のグループを散開',
  'screen.decisionTitle.entryGroups': '進入グループ (秘密)',
  'screen.decisionTitle.entryTurns': '進入ターン (秘密)',
  'screen.decisionTitle.secretLength': 'ゲームの長さ (秘密)',
  'screen.decisionTitle.entryStretch': '部隊の進入場所',
  'screen.decisionTitle.ccHex': '白兵戦の順番',
  'screen.decisionTitle.obaCancel': 'Fire Missionをキャンセルしますか?',
  'screen.decisionTitle.obaPreReg': 'Pre-Registeredヘクス',
  'screen.decisionTitle.creepRecord': 'Creeping Barrageの記録',
  'screen.decisionTitle.creepCorrect': 'Creeping BarrageのCorrection',
  'screen.decisionTitle.planeMistake': 'Mistaken Attack',
  'screen.decisionTitle.acq': '目標捕捉',
  'screen.decisionTitle.ccAnnounce': '白兵戦の撤退を告知',
  'screen.decisionTitle.ccWithdraw': '白兵戦から撤退',
  'screen.decisionTitle.ccArrange': '白兵戦のleaderを配置',
  'screen.decisionTitle.ccDeclare': '白兵戦を宣言',
  'screen.decisionTitle.surrender': '降伏: 捕虜を取るか拒否するか (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Multiple Hits: どのEffects DR? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Gun Duel? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle: Battle Hardeningか拒否か? (A15.3)',
  'screen.decisionTitle.integrity': 'Battlefield Integrity: ELRの回復を試みる? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk: どのSWを保持する? (A15.431)',
  'screen.decisionTitle.capture': '捕獲: 1ユニットを差し出す (A20.22)',
  'screen.decisionTitle.escape': '脱走: 捕虜が試みる (A20.55)',
  'screen.decisionTitle.guard': '捕虜: どのユニットが監視する? (A20.5)',
  'screen.decisionTitle.rearm': 'どの駒として再武装する? (A20.551)',
  'screen.log.title': 'ログ',
  'screen.reinf.title': '増援',
  'screen.reinf.drOnTurn': 'ターン{turn}に{dr}',
  'screen.reinf.bySsrHint': '特別ルールによってのみ進入します (ブリーフィング参照)',
  'screen.reinf.orderHint': '{rule}: 進入順のdrでターンが決まります',
  'screen.reinf.chartDrHint': 'dr ≤ {chart}で進入',
  'screen.reinf.timesHint':
    'ターン{from}から: dr < {times} × 現在のターン数で進入。その陣営のRally Phaseにロール',
  'screen.reinf.turnHint': 'ターン{from}から: dr < 現在のターン数で進入',
  'screen.reinf.afterFireHint': '{rule}: {side}の最初の射撃攻撃の次のターンに進入',
  'screen.reinf.turnDr': 'T{turn} dr',
  'screen.reinf.fromDr': 'T{from}+ dr',
  'screen.reinf.afterFire': '射撃後',
  'screen.reinf.turn': 'T{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': '任意の盤端',
  'screen.reinf.edge': '{edge}盤端',
  'screen.reinf.setup': '配置',
  'screen.reinf.enter': '進入',
  'screen.reinf.secretHint': '進入ターンと盤端は秘密です (SSR)',
  'screen.reinf.secretTurn': { other: '秘密のターンに進入する{count}ユニット' },
  'screen.reinf.secretTurnPlace': { other: '秘密のターンと場所に進入する{count}ユニット' },
  'screen.reinf.chartHint': '{rule}: {side}陣営の配置後に{chart}ロールで数が決まります',
  'screen.reinf.chartHintAny': '{rule}: {side}陣営の配置後にチャートのロールで数が決まります',
  'screen.reinf.chart': 'チャート',
  'screen.reinf.variableHint': '{rule}: Rally Phaseの前のdrで数が決まります ({chart})',
  'screen.setupRules.within': '{hex}から{range}ヘクス以内: {counts}',
  'screen.setupRules.stackingAsl':
    'スタック制限: 1 Locationにつき3 Squad相当 (SMC 5個 = HS1個) とSMC 4個。過剰スタックでの配置は不可、プレイ中はペナルティ付きで超過可 (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'スタック制限: 1ヘクスにつき3 Squad相当とleader 4個',
  'screen.banzaiWheel.charge': 'Banzai突撃 ({leader})',
  'screen.banzaiWheel.chargeHint':
    '隣接するGood Orderユニットの連鎖を率いて、LOS内8ヘクス以内の敵へ突撃: 8 MF、士気+1、pinなし、1 インパルスに1ヘクス、目標へ直進 (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
