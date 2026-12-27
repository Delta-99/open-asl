import type { TranslationOf } from '..';
import type { invites as english } from '../en/invites';

/** The Japanese text of src/invites: ASL's terms of art and abbreviations stay in English. */
export const invites = {
  'invites.inviteModal.sideAm': 'アメリカ軍',
  'invites.inviteModal.sideGe': 'ドイツ軍',
  'invites.inviteModal.sideRu': 'ソ連軍',
  'invites.inviteModal.sideBr': 'イギリス軍',
  'invites.inviteModal.sideAl': '連合軍',
  'invites.inviteModal.sideIt': 'イタリア軍',
  'invites.inviteModal.kicker': '挑戦状が届きました',
  'invites.inviteModal.title': '{name}が対局を申し込んでいます',
  'invites.inviteModal.byLot': '承諾すると陣営は抽選で決まります。',
  'invites.inviteModal.takes': '{name}が{side}を担当し、あなたはもう一方の陣営です。',
  'invites.inviteModal.balance': '{sides}に有利なバランス調整。',
  'invites.inviteModal.terms':
    '{competition} · {visibility} · 持ち時間: {clock} · {blurb}。承諾すると二人のための盤が開きます。',
  'invites.inviteModal.ranked': 'ランク戦',
  'invites.inviteModal.friendly': 'フレンドリー',
  'invites.inviteModal.public': '公開',
  'invites.inviteModal.private': '非公開',
  'invites.inviteModal.accept': '承諾',
  'invites.inviteModal.decline': '辞退',
  'invites.senderCard.record': '{rank} · レーティング {elo} · {wins}勝{losses}敗{draws}分',
  'invites.outgoingInvites.sent': '{name}に挑戦状を送信 · {scenario} · 返答待ち',
  'invites.outgoingInvites.cancel': 'キャンセル',
} satisfies TranslationOf<typeof english>;
