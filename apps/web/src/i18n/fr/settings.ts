import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The French text of the settings (src/settings): the Cote 1664 terms of ASL, as the glossary gives them. */
export const settings = {
  'settings.title': 'Réglages',
  'settings.close': 'Fermer les réglages',
  'settings.categories': 'Catégories de réglages',
  'settings.tab.general': 'Général',
  'settings.tab.visuals': 'Affichage',
  'settings.sound.title': 'Son',
  'settings.sound.mute': 'Tout couper',
  'settings.sound.master': 'Principal',
  'settings.sound.effects': 'Effets',
  'settings.sound.volume': 'Volume : {label}',
  'settings.sound.try': 'Essayer :',
  'settings.sound.rifles': 'Fusils',
  'settings.sound.lightMg': 'MG légère',
  'settings.sound.heavyMg': 'MG lourde',
  'settings.sound.explosion': 'Explosion',
  'settings.sound.dice': 'Dés',
  'settings.sound.phaseWheel': 'Roue des phases',
  'settings.sound.recorded':
    'Sons enregistrés : {effects} effets, {loaded}/{total} fichiers chargés. Les autres sont synthétisés.',
  'settings.sound.recordedWithManifest':
    'Sons enregistrés : {effects} effets, {loaded}/{total} fichiers chargés, avec votre audio/manifest.json. Les autres sont synthétisés.',
  'settings.prompts.title': 'Aides au jeu',
  'settings.prompts.callStrip': 'Bandeau « À vous »',
  'settings.prompts.callStripHelp':
    'Le bandeau affiché au-dessus de la carte quand la partie attend votre décision en cours de phase (Defensive First Fire, choix de ROF). S’il est désactivé, le bord de la carte s’illumine toujours et « Passer » reste disponible dans la barre du haut, sur la roue d’actions et dans le panneau des ordres.',
  'settings.prompts.followAction': 'Suivre l’action',
  'settings.prompts.followActionHelp':
    'La carte se déplace en douceur vers les mouvements et les tirs de votre adversaire quand ils ont lieu hors de vue. Si vous déplacez ou zoomez la carte vous-même, ce suivi s’interrompt quelques secondes.',
  'settings.motion.title': 'Animations',
  'settings.motion.cinematics': 'Cinématiques',
  'settings.motion.full': 'complet',
  'settings.motion.fast': 'rapide',
  'settings.motion.off': 'désactivé',
  'settings.motion.cinematicsHelp':
    '« Complet » joue la roue des phases, les dés et les résultats de combat à un rythme lisible ; « Rapide » les raccourcit ; « Désactivé » les saute.',
  'settings.motion.weather': 'Météo sur la carte',
  'settings.motion.weatherHelp':
    'Neige, pluie et brouillard dessinés sur la carte quand le scénario en comporte. Désactivée quand les cinématiques le sont.',
  'settings.board.title': 'Carte',
  'settings.board.hexSize': 'Taille des hex',
  'settings.board.hexSizeHelp':
    'Des hex plus grands laissent plus de place autour des pions dans un hex encombré. Les pions gardent leur taille à l’écran ; la carte est agrandie en conséquence.',
  'settings.board.turretArtwork': 'Illustration de tourelle pivotante',
  'settings.board.turretArtworkHelp':
    'Montre la tourelle et le canon qui pivotent sur le pion. Désactivez l’option pour revenir à l’affichage classique de l’orientation de la tourelle.',
  'settings.board.stackCard': 'Fiche de la pile au survol',
  'settings.board.stackCardHelp':
    'La fiche qui s’ouvre à côté du pointeur quand il s’arrête sur un hex. Échap ou son ✕ la ferment jusqu’à ce que vous passiez à un autre hex. Si elle est désactivée, le panneau des ordres liste toujours la pile sous le pointeur.',
  'settings.board.stackCardHold': 'La fiche de la pile reste ouverte sous le pointeur',
  'settings.board.stackCardHoldHelp':
    'Si l’option est activée, amener le pointeur sur la fiche la garde ouverte, pour que vous puissiez y cocher des unités et faire un clic droit dessus. Si elle est désactivée, la fiche n’est qu’un affichage : elle se ferme dès que le pointeur quitte l’hex, même pour aller sur la fiche, et vous cochez les unités dans le panneau des ordres.',
  'settings.language.title': 'Langue',
  'settings.language.label': 'Interface',
  'settings.language.help':
    'La page se recharge dans la langue choisie. Le « Français ASL traditionnel » garde en anglais les sigles et les termes de jeu, comme la traduction française des règles, et il en va de même en Italiano, Español, Deutsch et 日本語 ; le « Français intégral » met tout en français, pour les débutants. Les noms donnés par le moteur de règles (phases, nationalités, pions) et les cartes de scénario restent en anglais.',
} satisfies TranslationOf<typeof english>;
