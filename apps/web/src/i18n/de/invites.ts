import type { TranslationOf } from '..';
import type { invites as english } from '../en/invites';

/** The German text of src/invites: ASL's terms of art and abbreviations stay in English. */
export const invites = {
  'invites.inviteModal.sideAm': 'Amerikaner',
  'invites.inviteModal.sideGe': 'Deutsche',
  'invites.inviteModal.sideRu': 'Russen',
  'invites.inviteModal.sideBr': 'Briten',
  'invites.inviteModal.sideAl': 'Alliierte',
  'invites.inviteModal.sideIt': 'Italiener',
  'invites.inviteModal.kicker': 'Herausforderung erhalten',
  'invites.inviteModal.title': '{name} will kämpfen',
  'invites.inviteModal.byLot': 'Die Seiten werden ausgelost, wenn du annimmst.',
  'invites.inviteModal.takes': '{name} übernimmt die Seite {side}; du bekommst die andere.',
  'invites.inviteModal.balance': 'Ausgleich zugunsten von: {sides}.',
  'invites.inviteModal.terms':
    '{competition} · {visibility} · Uhr: {clock} · {blurb}. Mit der Annahme öffnet sich die Karte für euch beide.',
  'invites.inviteModal.ranked': 'Gewertet',
  'invites.inviteModal.friendly': 'Freundschaftlich',
  'invites.inviteModal.public': 'öffentlich',
  'invites.inviteModal.private': 'privat',
  'invites.inviteModal.accept': 'Annehmen',
  'invites.inviteModal.decline': 'Ablehnen',
  'invites.senderCard.record': '{rank} · Wertung {elo} · {wins}–{losses}–{draws}',
  'invites.outgoingInvites.sent':
    'Herausforderung an {name} gesendet · {scenario} · warte auf Antwort',
  'invites.outgoingInvites.cancel': 'Abbrechen',
} satisfies TranslationOf<typeof english>;
