import type { TranslationOf } from '..';
import type { invites as english } from '../en/invites';

/** The Spanish text of src/invites: ASL's terms of art and abbreviations stay in English. */
export const invites = {
  'invites.inviteModal.sideAm': 'estadounidenses',
  'invites.inviteModal.sideGe': 'alemanes',
  'invites.inviteModal.sideRu': 'rusos',
  'invites.inviteModal.sideBr': 'británicos',
  'invites.inviteModal.sideAl': 'aliados',
  'invites.inviteModal.sideIt': 'italianos',
  'invites.inviteModal.kicker': 'Desafío recibido',
  'invites.inviteModal.title': '{name} quiere pelea',
  'invites.inviteModal.byLot': 'Los bandos se sortean cuando aceptas.',
  'invites.inviteModal.takes': '{name} juega con los {side}; tú llevas el otro bando.',
  'invites.inviteModal.balance': 'Equilibrio a favor de: {sides}.',
  'invites.inviteModal.terms':
    '{competition} · {visibility} · Reloj: {clock} · {blurb}. Si aceptas, se abre el tablero para los dos.',
  'invites.inviteModal.ranked': 'Clasificatoria',
  'invites.inviteModal.friendly': 'Amistosa',
  'invites.inviteModal.public': 'pública',
  'invites.inviteModal.private': 'privada',
  'invites.inviteModal.accept': 'Aceptar',
  'invites.inviteModal.decline': 'Rechazar',
  'invites.senderCard.record': '{rank} · puntuación {elo} · {wins}–{losses}–{draws}',
  'invites.outgoingInvites.sent': 'Desafío enviado a {name} · {scenario} · esperando respuesta',
  'invites.outgoingInvites.cancel': 'Cancelar',
} satisfies TranslationOf<typeof english>;
