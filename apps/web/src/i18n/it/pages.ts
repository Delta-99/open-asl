import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The Italian text of src/pages: ASL's terms of art and abbreviations stay in English. */
export const pages = {
  'pages.notInvited.errorTitle': 'Qualcosa si è inceppato',
  'pages.notInvited.backendHint':
    'Se il backend locale non è in esecuzione, avvialo con {command}.',
  'pages.notInvited.title': 'Non sei nella lista',
  'pages.notInvited.notInvitedEmail':
    '{email} non è ancora stato invitato. Il gioco è in beta chiusa; gli inviti vengono inviati a ondate.',
  'pages.notInvited.notInvitedAccount':
    'Questo account non è ancora stato invitato. Il gioco è in beta chiusa; gli inviti vengono inviati a ondate.',
  'pages.notInvited.wrongAccount':
    "Hai effettuato l'accesso con l'account sbagliato? Esci e prova con l'indirizzo a cui è arrivato il tuo invito. Vuoi partecipare? {link}.",
  'pages.notInvited.signUp': 'Iscriviti alla beta',
  'pages.notInvited.signOut': 'Esci',
  'pages.notInvited.frontPage': 'Pagina iniziale',
  'pages.landing.enterLobby': 'Entra nella lobby',
  'pages.landing.signIn': 'Accedi',
  'pages.landing.tagline': 'Advanced Squad Leader nel browser.',
  'pages.landing.ledeStrong': 'Ogni regola applicata dal motore.',
  'pages.landing.ledeRest': 'Gioca in hot seat o online dal vivo.',
  'pages.landing.signInToPlay': 'Accedi per giocare',
  'pages.landing.why': 'Perché Open ASL',
  'pages.landing.engineTitle': "Il motore è l'arbitro",
  'pages.landing.engineBody':
    'Ogni fase, ogni tiro di dado e ogni regola vengono risolti dal motore di regole. Niente da cercare, niente da discutere.',
  'pages.landing.starterKitTitle': 'Le regole dello Starter Kit, complete',
  'pages.landing.starterKitBody':
    "Fanteria, armi di supporto, Gun e artiglieria, veicoli e combattimento corazzato, e il Pacifico, giocati secondo le regole dell'ASL Starter Kit.",
  'pages.landing.fullAslTitle': 'ASL completo in arrivo',
  'pages.landing.fullAslBody':
    'Location su più livelli, edifici e colline, e il resto del capitolo A, costruiti regola per regola sullo stesso motore.',
  'pages.landing.onlineTitle': 'Hot seat e online',
  'pages.landing.onlineBody':
    'Gioca entrambi gli schieramenti su un solo schermo, oppure online dal vivo con orologi, posti liberi, sfide, chat e modalità spettatore.',
  'pages.landing.aarTitle': 'Rapporti post-azione',
  'pages.landing.aarBody':
    'Ogni partita terminata riceve un rapporto: la storia della battaglia, le perdite, i momenti decisivi e un replay.',
  'pages.landing.atlasTitle': 'Atlante degli scenari',
  'pages.landing.atlasBody':
    'Tutti gli scenari su un globo, ricercabili per nazione, anno e prodotto.',
  'pages.landing.notice':
    'Un progetto gratuito e non commerciale. Open ASL non è affiliato né approvato da Multi-Man Publishing o Hasbro. Advanced Squad Leader è un marchio di Hasbro, Inc. usato su licenza da Multi-Man Publishing.',
  'pages.login.googleBlocked':
    "Impossibile caricare l'accesso con Google. Un'estensione o un'impostazione della privacy potrebbe bloccarlo: prova una finestra privata con le estensioni disattivate, oppure un altro browser o un'altra rete.",
  'pages.login.wrongCredentials': 'Email o password errate.',
  'pages.login.invalidEmail': 'Questo non è un indirizzo email.',
  'pages.login.tooManyRequests': 'Troppi tentativi. Riprova tra qualche minuto.',
  'pages.login.popupClosed': 'La finestra di accesso è stata chiusa.',
  'pages.login.popupBlocked': 'Il browser ha bloccato la finestra di accesso.',
  'pages.login.networkFailed':
    "Impossibile raggiungere il servizio di accesso. Controlla la connessione, oppure prova un altro browser o un'altra rete.",
  'pages.login.verifyTitle': 'Verifica la tua email',
  'pages.login.verifySent': 'È stato inviato un link di verifica a {email}. Aprilo, poi torna qui.',
  'pages.login.sentAgain': 'Inviato di nuovo. Controlla la posta in arrivo.',
  'pages.login.resend': 'Invia di nuovo il link',
  'pages.login.verified': "L'ho verificata",
  'pages.login.signOut': 'Esci',
  'pages.login.title': 'Presentati in servizio',
  'pages.login.inviteOnly':
    "Per ora il gioco è solo su invito. Accedi con l'indirizzo a cui è arrivato il tuo invito.",
  'pages.login.google': 'Continua con Google',
  'pages.login.or': 'oppure',
  'pages.login.email': 'Email',
  'pages.login.password': 'Password',
  'pages.login.signingIn': 'Accesso in corso…',
  'pages.login.signIn': 'Accedi',
  'pages.login.resetSent':
    "Se quell'indirizzo ha un account, un link di reimpostazione è in arrivo. Può volerci qualche minuto: controlla anche la cartella Spam o Posta indesiderata.",
  'pages.login.forgot': 'Password dimenticata?',
  'pages.login.noInvitation': 'Non hai ancora un invito? {link}.',
  'pages.login.signUp': 'Iscriviti alla beta',
} satisfies TranslationOf<typeof english>;
