import type { TranslationOf } from '..';
import type { chat as english } from '../en/chat';

/** The Spanish text of src/chat: ASL's terms of art and abbreviations stay in English. */
export const chat = {
  'chat.chatPanel.lobbyTitle': 'Chat de la sala',
  'chat.chatPanel.live': 'En directo · últimos {n}',
  'chat.chatPanel.quiet': 'Tranquilo',
  'chat.chatPanel.profileTip': 'Abrir la hoja de servicios en una pestaña nueva',
  'chat.chatPanel.challenge': 'Desafiar',
  'chat.chatPanel.mute': 'Silenciar',
  'chat.chatPanel.report': 'Denunciar',
  'chat.chatPanel.empty': 'Aún no hay mensajes. Saluda.',
  'chat.chatPanel.playersMuted': {
    one: '{count} jugador silenciado',
    other: '{count} jugadores silenciados',
  },
  'chat.chatPanel.messagesHidden': {
    one: '{count} mensaje oculto',
    other: '{count} mensajes ocultos',
  },
  'chat.chatPanel.mutedNote':
    '{players}. Quita el silencio desde la lista de presentes, o {unmuteAll}.',
  'chat.chatPanel.mutedNoteHidden':
    '{players} · {hidden}. Quita el silencio desde la lista de presentes, o {unmuteAll}.',
  'chat.chatPanel.unmuteAll': 'quita el silencio a todos',
  'chat.chatPanel.messageLobby': 'Escribe a la sala…',
  'chat.chatPanel.messageTable': 'Escribe a la mesa…',
  'chat.chatPanel.messageLabel': 'Mensaje de chat',
  'chat.chatPanel.send': 'Enviar',
  'chat.chatDock.collapse': 'Plegar {title}',
  'chat.chatDock.open': 'Abrir {title}',
  'chat.chatDock.unread': '{n} nuevos',
  'chat.chatDock.chat': 'Chat',
} satisfies TranslationOf<typeof english>;
