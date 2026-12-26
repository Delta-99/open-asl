import type { TranslationOf } from '..';
import type { invites as english } from '../en/invites';

/** The French text of the invitations (src/invites): the Cote 1664 terms of ASL, as the glossary gives them. */
export const invites = {
  'invites.inviteModal.sideAm': 'Américains',
  'invites.inviteModal.sideGe': 'Allemands',
  'invites.inviteModal.sideRu': 'Russes',
  'invites.inviteModal.sideBr': 'Britanniques',
  'invites.inviteModal.sideAl': 'Alliés',
  'invites.inviteModal.sideIt': 'Italiens',
  'invites.inviteModal.kicker': 'Défi reçu',
  'invites.inviteModal.title': '{name} veut en découdre',
  'invites.inviteModal.byLot': 'Les camps sont tirés au sort quand vous acceptez.',
  'invites.inviteModal.takes': '{name} prend le camp des {side} ; vous jouez l’autre.',
  'invites.inviteModal.balance': 'Équilibrage en faveur de : {sides}.',
  'invites.inviteModal.terms':
    '{competition} · {visibility} · Pendule : {clock} · {blurb}. Si vous acceptez, la carte s’ouvre pour vous deux.',
  'invites.inviteModal.ranked': 'Classée',
  'invites.inviteModal.friendly': 'Amicale',
  'invites.inviteModal.public': 'publique',
  'invites.inviteModal.private': 'privée',
  'invites.inviteModal.accept': 'Accepter',
  'invites.inviteModal.decline': 'Refuser',
  'invites.senderCard.record': '{rank} · classement {elo} · {wins}–{losses}–{draws}',
  'invites.outgoingInvites.sent': 'Défi envoyé à {name} · {scenario} · en attente de réponse',
  'invites.outgoingInvites.cancel': 'Annuler',
} satisfies TranslationOf<typeof english>;
