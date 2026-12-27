import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The Japanese text of src/pages: ASL's terms of art and abbreviations stay in English. */
export const pages = {
  'pages.notInvited.errorTitle': '何かが詰まりました',
  'pages.notInvited.backendHint':
    'ローカルのバックエンドが起動していない場合は、{command}で起動してください。',
  'pages.notInvited.title': '名簿にありません',
  'pages.notInvited.notInvitedEmail':
    '{email}はまだ招待されていません。ゲームはクローズドベータ中で、招待は順次送られています。',
  'pages.notInvited.notInvitedAccount':
    'このアカウントはまだ招待されていません。ゲームはクローズドベータ中で、招待は順次送られています。',
  'pages.notInvited.wrongAccount':
    '別のアカウントでログインしていませんか? ログアウトして、招待が届いたアドレスでお試しください。参加をご希望ですか? {link}。',
  'pages.notInvited.signUp': 'ベータに登録',
  'pages.notInvited.signOut': 'ログアウト',
  'pages.notInvited.frontPage': 'トップページ',
  'pages.landing.enterLobby': 'ロビーに入る',
  'pages.landing.signIn': 'ログイン',
  'pages.landing.tagline': 'ブラウザで遊ぶAdvanced Squad Leader。',
  'pages.landing.ledeStrong': 'すべてのルールをエンジンが適用。',
  'pages.landing.ledeRest': 'ホットシートでもオンライン対戦でも。',
  'pages.landing.signInToPlay': 'ログインしてプレイ',
  'pages.landing.why': 'Open ASLの特長',
  'pages.landing.engineTitle': 'エンジンが審判',
  'pages.landing.engineBody':
    'すべてのフェイズ、すべてのダイスロール、すべてのルールをルールエンジンが解決します。調べることも、揉めることもありません。',
  'pages.landing.starterKitTitle': 'スターターキットのルールを完全収録',
  'pages.landing.starterKitBody':
    '歩兵、支援火器、Gunと砲撃、車両と装甲戦闘、そして太平洋戦域を、ASLスターターキットのルールでプレイできます。',
  'pages.landing.fullAslTitle': 'フルASLを開発中',
  'pages.landing.fullAslBody':
    '多層Location、建物と丘、そしてChapter Aの残りを、同じエンジン上にルールごとに構築しています。',
  'pages.landing.onlineTitle': 'ホットシートとオンライン',
  'pages.landing.onlineBody':
    '1つの画面で両陣営をプレイするか、持ち時間、空席募集、挑戦、チャット、観戦付きのオンライン対戦で。',
  'pages.landing.aarTitle': '戦闘後報告',
  'pages.landing.aarBody':
    '終了したすべてのゲームに報告が付きます: 戦いの物語、損害、転機、そしてリプレイ。',
  'pages.landing.atlasTitle': 'シナリオ地図帳',
  'pages.landing.atlasBody': 'すべてのシナリオを地球儀上に表示し、国、年、製品で検索できます。',
  'pages.landing.notice':
    '無料の非営利プロジェクトです。Open ASLはMulti-Man PublishingおよびHasbroとは提携しておらず、承認も受けていません。Advanced Squad LeaderはHasbro, Inc.の商標であり、Multi-Man Publishingがライセンスに基づき使用しています。',
  'pages.login.googleBlocked':
    'Googleログインを読み込めませんでした。拡張機能やプライバシー設定がブロックしている可能性があります: 拡張機能を無効にしたプライベートウィンドウか、別のブラウザやネットワークをお試しください。',
  'pages.login.wrongCredentials': 'メールアドレスまたはパスワードが違います。',
  'pages.login.invalidEmail': 'メールアドレスの形式ではありません。',
  'pages.login.tooManyRequests': '試行回数が多すぎます。数分後にもう一度お試しください。',
  'pages.login.popupClosed': 'ログインウィンドウが閉じられました。',
  'pages.login.popupBlocked': 'ブラウザがログインウィンドウをブロックしました。',
  'pages.login.networkFailed':
    'ログインサービスに接続できませんでした。接続を確認するか、別のブラウザやネットワークをお試しください。',
  'pages.login.verifyTitle': 'メールアドレスを確認してください',
  'pages.login.verifySent':
    '{email}に確認リンクを送信しました。リンクを開いてから、ここに戻ってください。',
  'pages.login.sentAgain': '再送信しました。受信トレイを確認してください。',
  'pages.login.resend': 'リンクを再送信',
  'pages.login.verified': '確認しました',
  'pages.login.signOut': 'ログアウト',
  'pages.login.title': '着任報告',
  'pages.login.inviteOnly': '現在ゲームは招待制です。招待が届いたアドレスでログインしてください。',
  'pages.login.google': 'Googleで続ける',
  'pages.login.or': 'または',
  'pages.login.email': 'メールアドレス',
  'pages.login.password': 'パスワード',
  'pages.login.signingIn': 'ログイン中…',
  'pages.login.signIn': 'ログイン',
  'pages.login.resetSent':
    'そのアドレスのアカウントがあれば、リセット用リンクを送信しました。数分かかる場合があります: 迷惑メールフォルダも確認してください。',
  'pages.login.forgot': 'パスワードをお忘れですか?',
  'pages.login.noInvitation': 'まだ招待がありませんか? {link}。',
  'pages.login.signUp': 'ベータに登録',
} satisfies TranslationOf<typeof english>;
