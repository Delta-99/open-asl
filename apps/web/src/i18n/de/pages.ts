import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The German text of src/pages: ASL's terms of art and abbreviations stay in English. */
export const pages = {
  'pages.notInvited.errorTitle': 'Da hat etwas geklemmt',
  'pages.notInvited.backendHint': 'Falls das lokale Backend nicht läuft, starte es mit {command}.',
  'pages.notInvited.title': 'Nicht auf der Liste',
  'pages.notInvited.notInvitedEmail':
    '{email} wurde noch nicht eingeladen. Das Spiel ist in einer geschlossenen Beta; Einladungen gehen in Wellen raus.',
  'pages.notInvited.notInvitedAccount':
    'Dieses Konto wurde noch nicht eingeladen. Das Spiel ist in einer geschlossenen Beta; Einladungen gehen in Wellen raus.',
  'pages.notInvited.wrongAccount':
    'Mit dem falschen Konto angemeldet? Melde dich ab und versuche die Adresse, an die deine Einladung ging. Willst du dabei sein? {link}.',
  'pages.notInvited.signUp': 'Für die Beta anmelden',
  'pages.notInvited.signOut': 'Abmelden',
  'pages.notInvited.frontPage': 'Startseite',
  'pages.landing.enterLobby': 'Lobby betreten',
  'pages.landing.signIn': 'Anmelden',
  'pages.landing.tagline': 'Advanced Squad Leader im Browser.',
  'pages.landing.ledeStrong': 'Jede Regel wird von der Engine durchgesetzt.',
  'pages.landing.ledeRest': 'Spiele im Hot Seat oder live online.',
  'pages.landing.signInToPlay': 'Zum Spielen anmelden',
  'pages.landing.why': 'Warum Open ASL',
  'pages.landing.engineTitle': 'Die Engine ist der Schiedsrichter',
  'pages.landing.engineBody':
    'Jede Phase, jeder Würfelwurf und jede Regel wird von der Regel-Engine abgehandelt. Nichts nachschlagen, nichts diskutieren.',
  'pages.landing.starterKitTitle': 'Starter-Kit-Regeln, vollständig',
  'pages.landing.starterKitBody':
    'Infanterie, Unterstützungswaffen, Guns und Ordnance, Fahrzeuge und Panzerkampf sowie der Pazifik, gespielt nach den Regeln des ASL Starter Kit.',
  'pages.landing.fullAslTitle': 'Volles ASL im Aufbau',
  'pages.landing.fullAslBody':
    'Locations auf mehreren Ebenen, Gebäude und Hügel und der Rest von Kapitel A, Regel für Regel auf derselben Engine gebaut.',
  'pages.landing.onlineTitle': 'Hot Seat und online',
  'pages.landing.onlineBody':
    'Spiele beide Seiten an einem Bildschirm oder live online mit Uhren, freien Plätzen, Herausforderungen, Chat und Zuschauen.',
  'pages.landing.aarTitle': 'Gefechtsberichte',
  'pages.landing.aarBody':
    'Jede beendete Partie bekommt einen Bericht: die Geschichte des Gefechts, die Verluste, die Wendepunkte und eine Wiederholung.',
  'pages.landing.atlasTitle': 'Szenario-Atlas',
  'pages.landing.atlasBody':
    'Jedes Szenario auf einem Globus, durchsuchbar nach Nation, Jahr und Produkt.',
  'pages.landing.notice':
    'Ein kostenloses, nichtkommerzielles Projekt. Open ASL ist weder mit Multi-Man Publishing oder Hasbro verbunden noch von ihnen unterstützt. Advanced Squad Leader ist eine Marke von Hasbro, Inc., die von Multi-Man Publishing unter Lizenz verwendet wird.',
  'pages.login.googleBlocked':
    'Die Google-Anmeldung konnte nicht geladen werden. Eine Erweiterung oder Datenschutzeinstellung blockiert sie vielleicht: versuche ein privates Fenster ohne Erweiterungen oder einen anderen Browser bzw. ein anderes Netzwerk.',
  'pages.login.wrongCredentials': 'Falsche E-Mail-Adresse oder falsches Passwort.',
  'pages.login.invalidEmail': 'Das ist keine E-Mail-Adresse.',
  'pages.login.tooManyRequests': 'Zu viele Versuche. Versuche es in ein paar Minuten erneut.',
  'pages.login.popupClosed': 'Das Anmeldefenster wurde geschlossen.',
  'pages.login.popupBlocked': 'Der Browser hat das Anmeldefenster blockiert.',
  'pages.login.networkFailed':
    'Der Anmeldedienst war nicht erreichbar. Prüfe deine Verbindung oder versuche einen anderen Browser bzw. ein anderes Netzwerk.',
  'pages.login.verifyTitle': 'Bestätige deine E-Mail-Adresse',
  'pages.login.verifySent':
    'Ein Bestätigungslink wurde an {email} gesendet. Folge ihm und komm dann hierher zurück.',
  'pages.login.sentAgain': 'Erneut gesendet. Sieh in deinen Posteingang.',
  'pages.login.resend': 'Link erneut senden',
  'pages.login.verified': 'Ich habe sie bestätigt',
  'pages.login.signOut': 'Abmelden',
  'pages.login.title': 'Zum Dienst melden',
  'pages.login.inviteOnly':
    'Das Spiel ist vorerst nur mit Einladung zugänglich. Melde dich mit der Adresse an, an die deine Einladung ging.',
  'pages.login.google': 'Weiter mit Google',
  'pages.login.or': 'oder',
  'pages.login.email': 'E-Mail',
  'pages.login.password': 'Passwort',
  'pages.login.signingIn': 'Anmeldung läuft…',
  'pages.login.signIn': 'Anmelden',
  'pages.login.resetSent':
    'Falls zu dieser Adresse ein Konto existiert, ist ein Link zum Zurücksetzen unterwegs. Das kann ein paar Minuten dauern: sieh auch im Spam- oder Junk-Ordner nach.',
  'pages.login.forgot': 'Passwort vergessen?',
  'pages.login.noInvitation': 'Noch keine Einladung? {link}.',
  'pages.login.signUp': 'Für die Beta anmelden',
} satisfies TranslationOf<typeof english>;
