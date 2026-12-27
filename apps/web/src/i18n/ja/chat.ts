import type { TranslationOf } from '..';
import type { chat as english } from '../en/chat';

/** The Japanese text of src/chat: ASL's terms of art and abbreviations stay in English. */
export const chat = {
  'chat.chatPanel.lobbyTitle': 'ロビーチャット',
  'chat.chatPanel.live': 'ライブ · 最新{n}件',
  'chat.chatPanel.quiet': '静か',
  'chat.chatPanel.profileTip': '戦歴を新しいタブで開く',
  'chat.chatPanel.challenge': '対戦を申し込む',
  'chat.chatPanel.mute': 'ミュート',
  'chat.chatPanel.report': '通報',
  'chat.chatPanel.empty': 'まだメッセージはありません。挨拶してみましょう。',
  'chat.chatPanel.playersMuted': { other: '{count}人のプレイヤーをミュート中' },
  'chat.chatPanel.messagesHidden': { other: '{count}件のメッセージを非表示' },
  'chat.chatPanel.mutedNote': '{players}。参加者一覧から解除するか、{unmuteAll}。',
  'chat.chatPanel.mutedNoteHidden': '{players} · {hidden}。参加者一覧から解除するか、{unmuteAll}。',
  'chat.chatPanel.unmuteAll': '全員のミュートを解除',
  'chat.chatPanel.messageLobby': 'ロビーにメッセージ…',
  'chat.chatPanel.messageTable': '卓にメッセージ…',
  'chat.chatPanel.messageLabel': 'チャットメッセージ',
  'chat.chatPanel.send': '送信',
  'chat.chatDock.collapse': '{title}を折りたたむ',
  'chat.chatDock.open': '{title}を開く',
  'chat.chatDock.unread': '新着{n}件',
  'chat.chatDock.chat': 'チャット',
} satisfies TranslationOf<typeof english>;
