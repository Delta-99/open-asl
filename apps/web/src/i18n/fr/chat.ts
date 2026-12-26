import type { TranslationOf } from '..';
import type { chat as english } from '../en/chat';

/** The French text of the chat (src/chat): the Cote 1664 terms of ASL, as the glossary gives them. */
export const chat = {
  'chat.chatPanel.lobbyTitle': 'Discussion du salon',
  'chat.chatPanel.live': 'En direct · {n} derniers',
  'chat.chatPanel.quiet': 'Calme',
  'chat.chatPanel.profileTip': 'Ouvrir les états de service dans un nouvel onglet',
  'chat.chatPanel.challenge': 'Défier',
  'chat.chatPanel.mute': 'Masquer',
  'chat.chatPanel.report': 'Signaler',
  'chat.chatPanel.empty': 'Aucun message pour l’instant. Dites bonjour.',
  'chat.chatPanel.playersMuted': { one: '{count} joueur masqué', other: '{count} joueurs masqués' },
  'chat.chatPanel.messagesHidden': {
    one: '{count} message caché',
    other: '{count} messages cachés',
  },
  'chat.chatPanel.mutedNote':
    '{players}. Réaffichez-les depuis la liste des présents, ou {unmuteAll}.',
  'chat.chatPanel.mutedNoteHidden':
    '{players} · {hidden}. Réaffichez-les depuis la liste des présents, ou {unmuteAll}.',
  'chat.chatPanel.unmuteAll': 'réafficher tout le monde',
  'chat.chatPanel.messageLobby': 'Écrire au salon…',
  'chat.chatPanel.messageTable': 'Écrire à la table…',
  'chat.chatPanel.messageLabel': 'Message de discussion',
  'chat.chatPanel.send': 'Envoyer',
  'chat.chatDock.collapse': 'Replier {title}',
  'chat.chatDock.open': 'Ouvrir {title}',
  'chat.chatDock.unread': 'Non lus : {n}',
  'chat.chatDock.chat': 'Discussion',
} satisfies TranslationOf<typeof english>;
