import type { TranslationOf } from '..';
import type { chat as english } from '../en/chat';

/** The Italian text of src/chat: ASL's terms of art and abbreviations stay in English. */
export const chat = {
  'chat.chatPanel.lobbyTitle': 'Chat della lobby',
  'chat.chatPanel.live': 'In diretta · ultimi {n}',
  'chat.chatPanel.quiet': 'Silenzio',
  'chat.chatPanel.profileTip': 'Apri lo stato di servizio in una nuova scheda',
  'chat.chatPanel.challenge': 'Sfida',
  'chat.chatPanel.mute': 'Silenzia',
  'chat.chatPanel.report': 'Segnala',
  'chat.chatPanel.empty': 'Ancora nessun messaggio. Saluta.',
  'chat.chatPanel.playersMuted': {
    one: '{count} giocatore silenziato',
    other: '{count} giocatori silenziati',
  },
  'chat.chatPanel.messagesHidden': {
    one: '{count} messaggio nascosto',
    other: '{count} messaggi nascosti',
  },
  'chat.chatPanel.mutedNote': "{players}. Riattivali dall'elenco dei presenti, oppure {unmuteAll}.",
  'chat.chatPanel.mutedNoteHidden':
    "{players} · {hidden}. Riattivali dall'elenco dei presenti, oppure {unmuteAll}.",
  'chat.chatPanel.unmuteAll': 'riattiva tutti',
  'chat.chatPanel.messageLobby': 'Scrivi alla lobby…',
  'chat.chatPanel.messageTable': 'Scrivi al tavolo…',
  'chat.chatPanel.messageLabel': 'Messaggio della chat',
  'chat.chatPanel.send': 'Invia',
  'chat.chatDock.collapse': 'Comprimi {title}',
  'chat.chatDock.open': 'Apri {title}',
  'chat.chatDock.unread': '{n} nuovi',
  'chat.chatDock.chat': 'Chat',
} satisfies TranslationOf<typeof english>;
