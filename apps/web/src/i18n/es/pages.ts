import type { TranslationOf } from '..';
import type { pages as english } from '../en/pages';

/** The Spanish text of src/pages: ASL's terms of art and abbreviations stay in English. */
export const pages = {
  'pages.notInvited.errorTitle': 'Algo se ha atascado',
  'pages.notInvited.backendHint': 'Si el backend local no está en marcha, arráncalo con {command}.',
  'pages.notInvited.title': 'No estás en la lista',
  'pages.notInvited.notInvitedEmail':
    '{email} aún no ha sido invitado. El juego está en beta cerrada; las invitaciones se envían por tandas.',
  'pages.notInvited.notInvitedAccount':
    'Esta cuenta aún no ha sido invitada. El juego está en beta cerrada; las invitaciones se envían por tandas.',
  'pages.notInvited.wrongAccount':
    '¿Has iniciado sesión con la cuenta equivocada? Cierra sesión y prueba con la dirección a la que llegó tu invitación. ¿Quieres entrar? {link}.',
  'pages.notInvited.signUp': 'Apúntate a la beta',
  'pages.notInvited.signOut': 'Cerrar sesión',
  'pages.notInvited.frontPage': 'Portada',
  'pages.landing.enterLobby': 'Entrar en la sala',
  'pages.landing.signIn': 'Iniciar sesión',
  'pages.landing.tagline': 'Advanced Squad Leader en el navegador.',
  'pages.landing.ledeStrong': 'El motor aplica todas las reglas.',
  'pages.landing.ledeRest': 'Juega en hot seat o en línea en directo.',
  'pages.landing.signInToPlay': 'Inicia sesión para jugar',
  'pages.landing.why': 'Por qué Open ASL',
  'pages.landing.engineTitle': 'El motor es el árbitro',
  'pages.landing.engineBody':
    'Cada fase, cada tirada y cada regla las resuelve el motor de reglas. Nada que consultar, nada que discutir.',
  'pages.landing.starterKitTitle': 'Reglas del Starter Kit, completas',
  'pages.landing.starterKitBody':
    'Infantería, armas de apoyo, cañones y artillería, vehículos y combate acorazado, y el Pacífico, jugados con las reglas del ASL Starter Kit.',
  'pages.landing.fullAslTitle': 'ASL completo en marcha',
  'pages.landing.fullAslBody':
    'Locations de varios niveles, edificios y colinas, y el resto del capítulo A, construidos regla a regla sobre el mismo motor.',
  'pages.landing.onlineTitle': 'Hot seat y en línea',
  'pages.landing.onlineBody':
    'Juega con ambos bandos en una misma pantalla, o en línea en directo con reloj, plazas libres, desafíos, chat y modo espectador.',
  'pages.landing.aarTitle': 'Informes tras la acción',
  'pages.landing.aarBody':
    'Cada partida terminada recibe un informe: la historia de la batalla, las bajas, los momentos decisivos y una repetición.',
  'pages.landing.atlasTitle': 'Atlas de escenarios',
  'pages.landing.atlasBody':
    'Todos los escenarios en un globo, con búsqueda por nación, año y producto.',
  'pages.landing.notice':
    'Un proyecto gratuito y sin ánimo de lucro. Open ASL no está afiliado a Multi-Man Publishing ni a Hasbro, ni cuenta con su respaldo. Advanced Squad Leader es una marca registrada de Hasbro, Inc. utilizada bajo licencia por Multi-Man Publishing.',
  'pages.login.googleBlocked':
    'No se pudo cargar el inicio de sesión de Google. Puede que lo bloquee una extensión o un ajuste de privacidad: prueba una ventana privada sin extensiones, u otro navegador o red.',
  'pages.login.wrongCredentials': 'Correo electrónico o contraseña incorrectos.',
  'pages.login.invalidEmail': 'Eso no es una dirección de correo electrónico.',
  'pages.login.tooManyRequests': 'Demasiados intentos. Vuelve a intentarlo dentro de unos minutos.',
  'pages.login.popupClosed': 'Se cerró la ventana de inicio de sesión.',
  'pages.login.popupBlocked': 'El navegador bloqueó la ventana de inicio de sesión.',
  'pages.login.networkFailed':
    'No se pudo conectar con el servicio de inicio de sesión. Comprueba tu conexión, o prueba otro navegador o red.',
  'pages.login.verifyTitle': 'Verifica tu correo electrónico',
  'pages.login.verifySent':
    'Se ha enviado un enlace de verificación a {email}. Síguelo y vuelve aquí.',
  'pages.login.sentAgain': 'Enviado de nuevo. Revisa tu bandeja de entrada.',
  'pages.login.resend': 'Reenviar el enlace',
  'pages.login.verified': 'Ya lo he verificado',
  'pages.login.signOut': 'Cerrar sesión',
  'pages.login.title': 'Preséntate al servicio',
  'pages.login.inviteOnly':
    'Por ahora el juego es solo con invitación. Inicia sesión con la dirección a la que llegó tu invitación.',
  'pages.login.google': 'Continuar con Google',
  'pages.login.or': 'o',
  'pages.login.email': 'Correo electrónico',
  'pages.login.password': 'Contraseña',
  'pages.login.signingIn': 'Iniciando sesión…',
  'pages.login.signIn': 'Iniciar sesión',
  'pages.login.resetSent':
    'Si esa dirección tiene una cuenta, va de camino un enlace para restablecer la contraseña. Puede tardar unos minutos: revisa también la carpeta de spam o correo no deseado.',
  'pages.login.forgot': '¿Has olvidado tu contraseña?',
  'pages.login.noInvitation': '¿Aún no tienes invitación? {link}.',
  'pages.login.signUp': 'Apúntate a la beta',
} satisfies TranslationOf<typeof english>;
