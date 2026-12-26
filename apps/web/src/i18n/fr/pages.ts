import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The French text of the public pages (src/pages): the Cote 1664 terms of ASL, as the glossary gives them. */
export const pages = {
  'pages.notInvited.errorTitle': 'Quelque chose s’est enrayé',
  'pages.notInvited.backendHint': 'Si le serveur local ne tourne pas, lancez-le avec {command}.',
  'pages.notInvited.title': 'Pas sur la liste',
  'pages.notInvited.notInvitedEmail':
    'L’adresse {email} n’a pas encore été invitée. Le jeu est en bêta fermée ; les invitations partent par vagues.',
  'pages.notInvited.notInvitedAccount':
    'Ce compte n’a pas encore été invité. Le jeu est en bêta fermée ; les invitations partent par vagues.',
  'pages.notInvited.wrongAccount':
    'Connecté avec le mauvais compte ? Déconnectez-vous et essayez l’adresse à laquelle votre invitation a été envoyée. Vous voulez participer ? {link}.',
  'pages.notInvited.signUp': 'S’inscrire à la bêta',
  'pages.notInvited.signOut': 'Se déconnecter',
  'pages.notInvited.frontPage': 'Page d’accueil',
  'pages.landing.enterLobby': 'Entrer dans le salon',
  'pages.landing.signIn': 'Se connecter',
  'pages.landing.tagline': 'Advanced Squad Leader dans le navigateur.',
  'pages.landing.ledeStrong': 'Chaque règle appliquée par le moteur.',
  'pages.landing.ledeRest': 'Jouez en local ou en ligne, en direct.',
  'pages.landing.signInToPlay': 'Connectez-vous pour jouer',
  'pages.landing.why': 'Pourquoi Open ASL',
  'pages.landing.engineTitle': 'Le moteur est l’arbitre',
  'pages.landing.engineBody':
    'Chaque phase, chaque jet de dés et chaque règle sont résolus par le moteur de règles. Rien à chercher, rien à discuter.',
  'pages.landing.starterKitTitle': 'Les règles du Starter Kit, au complet',
  'pages.landing.starterKitBody':
    'Infanterie, armes de soutien, canons et artillerie, véhicules et combat blindé, et le Pacifique, joués selon les règles de l’ASL Starter Kit.',
  'pages.landing.fullAslTitle': 'ASL complet en chantier',
  'pages.landing.fullAslBody':
    'Locations à plusieurs niveaux, bâtiments et collines, et le reste du chapitre A, construits règle par règle sur le même moteur.',
  'pages.landing.onlineTitle': 'En local et en ligne',
  'pages.landing.onlineBody':
    'Jouez les deux camps sur un même écran, ou en ligne et en direct, avec pendules, places libres, défis, discussion et mode spectateur.',
  'pages.landing.aarTitle': 'Comptes rendus de partie',
  'pages.landing.aarBody':
    'Chaque partie terminée a son compte rendu : le récit de la bataille, les pertes, les tournants et une relecture.',
  'pages.landing.atlasTitle': 'Atlas des scénarios',
  'pages.landing.atlasBody':
    'Tous les scénarios sur un globe, à rechercher par nation, année et produit.',
  'pages.landing.notice':
    'Projet gratuit et non commercial. Open ASL n’est ni affilié à Multi-Man Publishing ou à Hasbro, ni approuvé par eux. Advanced Squad Leader est une marque de Hasbro, Inc. utilisée sous licence par Multi-Man Publishing.',
  'pages.login.googleBlocked':
    'La connexion Google n’a pas pu se charger. Une extension ou un réglage de confidentialité la bloque peut-être : essayez une fenêtre privée sans extensions, ou un autre navigateur ou réseau.',
  'pages.login.wrongCredentials': 'Adresse e-mail ou mot de passe incorrect.',
  'pages.login.invalidEmail': 'Ce n’est pas une adresse e-mail.',
  'pages.login.tooManyRequests': 'Trop de tentatives. Réessayez dans quelques minutes.',
  'pages.login.popupClosed': 'La fenêtre de connexion a été fermée.',
  'pages.login.popupBlocked': 'Le navigateur a bloqué la fenêtre de connexion.',
  'pages.login.networkFailed':
    'Impossible de joindre le service de connexion. Vérifiez votre accès à Internet, ou essayez un autre navigateur ou réseau.',
  'pages.login.verifyTitle': 'Vérifiez votre adresse e-mail',
  'pages.login.verifySent':
    'Un lien de vérification a été envoyé à {email}. Suivez-le, puis revenez ici.',
  'pages.login.sentAgain': 'Lien renvoyé. Consultez votre boîte de réception.',
  'pages.login.resend': 'Renvoyer le lien',
  'pages.login.verified': 'Je l’ai vérifiée',
  'pages.login.signOut': 'Se déconnecter',
  'pages.login.title': 'Rejoignez votre poste',
  'pages.login.inviteOnly':
    'Le jeu est pour l’instant sur invitation uniquement. Connectez-vous avec l’adresse à laquelle votre invitation a été envoyée.',
  'pages.login.google': 'Continuer avec Google',
  'pages.login.or': 'ou',
  'pages.login.email': 'Adresse e-mail',
  'pages.login.password': 'Mot de passe',
  'pages.login.signingIn': 'Connexion…',
  'pages.login.signIn': 'Se connecter',
  'pages.login.resetSent':
    'Si cette adresse a un compte, un lien de réinitialisation est en route. Cela peut prendre quelques minutes : vérifiez aussi votre dossier Spam ou Courrier indésirable.',
  'pages.login.forgot': 'Mot de passe oublié ?',
  'pages.login.noInvitation': 'Pas encore d’invitation ? {link}.',
  'pages.login.signUp': 'S’inscrire à la bêta',
} satisfies TranslationOf<typeof english>;
