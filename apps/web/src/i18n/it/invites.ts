import type { TranslationOf } from '..';
import type { invites as english } from '../en/invites';

/** The Italian text of src/invites: ASL's terms of art and abbreviations stay in English. */
export const invites = {
  'invites.inviteModal.sideAm': 'Americani',
  'invites.inviteModal.sideGe': 'Tedeschi',
  'invites.inviteModal.sideRu': 'Russi',
  'invites.inviteModal.sideBr': 'Britannici',
  'invites.inviteModal.sideAl': 'Alleati',
  'invites.inviteModal.sideIt': 'Italiani',
  'invites.inviteModal.kicker': 'Sfida ricevuta',
  'invites.inviteModal.title': '{name} vuole combattere',
  'invites.inviteModal.byLot': 'Gli schieramenti vengono sorteggiati quando accetti.',
  'invites.inviteModal.takes': "{name} prende i {side}; tu hai l'altro schieramento.",
  'invites.inviteModal.balance': 'Bilanciamento a favore di: {sides}.',
  'invites.inviteModal.terms':
    '{competition} · {visibility} · Orologio: {clock} · {blurb}. Accettando, la mappa si apre per entrambi.',
  'invites.inviteModal.ranked': 'Classificata',
  'invites.inviteModal.friendly': 'Amichevole',
  'invites.inviteModal.public': 'pubblica',
  'invites.inviteModal.private': 'privata',
  'invites.inviteModal.accept': 'Accetta',
  'invites.inviteModal.decline': 'Rifiuta',
  'invites.senderCard.record': '{rank} · punteggio {elo} · {wins}–{losses}–{draws}',
  'invites.outgoingInvites.sent': 'Sfida inviata a {name} · {scenario} · in attesa di risposta',
  'invites.outgoingInvites.cancel': 'Annulla',
} satisfies TranslationOf<typeof english>;
