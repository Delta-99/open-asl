import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The Japanese text of src/settings: ASL's terms of art and abbreviations stay in English. */
export const settings = {
  'settings.title': '設定',
  'settings.close': '設定を閉じる',
  'settings.categories': '設定カテゴリ',
  'settings.tab.general': '一般',
  'settings.tab.visuals': '表示',
  'settings.language.title': '言語',
  'settings.language.label': 'インターフェース',
  'settings.language.help':
    '選んだ言語でページが再読み込みされます。日本語では、Italiano、Español、Deutsch、「Français ASL traditionnel」と同じく、ASLの略語とゲーム用語はルールブックと駒の表記どおり英語のまま残します。「Français intégral」は初心者向けにすべてをフランス語にします。ルールエンジンが付ける名前 (フェイズ、国籍、駒) とシナリオカードは英語のままです。',
  'settings.sound.title': 'サウンド',
  'settings.sound.mute': 'すべてミュート',
  'settings.sound.master': 'マスター',
  'settings.sound.effects': '効果音',
  'settings.sound.volume': '{label}音量',
  'settings.sound.try': '試聴:',
  'settings.sound.rifles': '小銃',
  'settings.sound.lightMg': '軽機関銃',
  'settings.sound.heavyMg': '重機関銃',
  'settings.sound.explosion': '爆発',
  'settings.sound.dice': 'ダイス',
  'settings.sound.phaseWheel': 'フェイズホイール',
  'settings.sound.recorded':
    '録音サウンド: {effects}種類の効果音、{loaded}/{total}ファイル読み込み済み。残りは合成音です。',
  'settings.sound.recordedWithManifest':
    '録音サウンド: {effects}種類の効果音、{loaded}/{total}ファイル読み込み済み (あなたのaudio/manifest.jsonを使用)。残りは合成音です。',
  'settings.prompts.title': '通知',
  'settings.prompts.callStrip': '「あなたの判断」ストリップ',
  'settings.prompts.callStripHelp':
    'フェイズ途中でゲームがあなたを待つとき (Defensive First Fire、ROFの選択) に盤面の上に表示される帯。オフにしても盤の縁は光り、パスは上部バー、アクションホイール、命令パネルで待機します。',
  'settings.prompts.followAction': 'アクションを追う',
  'settings.prompts.followActionHelp':
    '対戦相手の移動や射撃が画面外で起きたとき、マップがゆっくりとそこへスクロールします。自分でマップをスクロールやズームすると数秒間停止します。',
  'settings.motion.title': '演出',
  'settings.motion.cinematics': 'シネマティック',
  'settings.motion.full': 'フル',
  'settings.motion.fast': '高速',
  'settings.motion.off': 'オフ',
  'settings.motion.cinematicsHelp':
    'フルはフェイズホイール、ダイス、戦闘結果を読みやすい速さで再生し、高速は短縮し、オフは省略します。',
  'settings.motion.weather': 'マップ上の天候',
  'settings.motion.weatherHelp':
    'シナリオにある場合、降雪、雨、霧をマップ上に描画します。シネマティックがオフなら表示されません。',
  'settings.board.title': '盤',
  'settings.board.hexSize': 'ヘクスサイズ',
  'settings.board.hexSizeHelp':
    'ヘクスを大きくすると、混み合ったヘクスで駒の周りに余裕ができます。駒の画面上のサイズは変わらず、それに合わせてマップが拡大されます。',
  'settings.board.turretArtwork': '回転する砲塔アート',
  'settings.board.turretArtworkHelp':
    '駒の上で砲塔と砲身が旋回する様子を表示します。オフにするとクラシックな砲塔向き表示になります。',
  'settings.board.stackCard': 'ホバーでスタックカード',
  'settings.board.stackCardHelp':
    'ポインターがヘクス上で止まると横に開くカード。Escまたは ✕ で、別のヘクスに移るまで閉じます。オフでも、命令パネルにはポインター下のスタックが表示されます。',
  'settings.board.stackCardHold': 'ポイント中はスタックカードを保持',
  'settings.board.stackCardHoldHelp':
    'オンでは、カード上に移動するとカードが開いたままになり、そこでユニットにチェックを入れたり右クリックしたりできます。オフでは、カードは表示専用です: ポインターがヘクスを離れるとカード上でもすぐに閉じ、ユニットのチェックは命令パネルで行います。',
} satisfies TranslationOf<typeof english>;
