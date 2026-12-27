import type { TranslationOf } from '..';
import type { chat as english } from '../en/chat';

/** The German text of src/chat: ASL's terms of art and abbreviations stay in English. */
export const chat = {
  'chat.chatPanel.lobbyTitle': 'Lobby-Chat',
  'chat.chatPanel.live': 'Live · letzte {n}',
  'chat.chatPanel.quiet': 'Ruhig',
  'chat.chatPanel.profileTip': 'Dienstakte in neuem Tab öffnen',
  'chat.chatPanel.challenge': 'Herausfordern',
  'chat.chatPanel.mute': 'Stummschalten',
  'chat.chatPanel.report': 'Melden',
  'chat.chatPanel.empty': 'Noch keine Nachrichten. Sag Hallo.',
  'chat.chatPanel.playersMuted': {
    one: '{count} Spieler stummgeschaltet',
    other: '{count} Spieler stummgeschaltet',
  },
  'chat.chatPanel.messagesHidden': {
    one: '{count} Nachricht ausgeblendet',
    other: '{count} Nachrichten ausgeblendet',
  },
  'chat.chatPanel.mutedNote':
    '{players}. Stummschaltung in der Anwesenheitsliste aufheben, oder {unmuteAll}.',
  'chat.chatPanel.mutedNoteHidden':
    '{players} · {hidden}. Stummschaltung in der Anwesenheitsliste aufheben, oder {unmuteAll}.',
  'chat.chatPanel.unmuteAll': 'alle wieder einblenden',
  'chat.chatPanel.messageLobby': 'Nachricht an die Lobby…',
  'chat.chatPanel.messageTable': 'Nachricht an den Tisch…',
  'chat.chatPanel.messageLabel': 'Chatnachricht',
  'chat.chatPanel.send': 'Senden',
  'chat.chatDock.collapse': '{title} einklappen',
  'chat.chatDock.open': '{title} öffnen',
  'chat.chatDock.unread': '{n} neu',
  'chat.chatDock.chat': 'Chat',
} satisfies TranslationOf<typeof english>;
