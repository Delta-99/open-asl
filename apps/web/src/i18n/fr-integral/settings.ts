import type { TranslationOf } from '..';
import type { settings as english } from '../en/settings';

/** The fully French text of the settings (src/settings), where it differs from the traditional French. */
export const settings = {
  'settings.sound.lightMg': 'Mitr. légère',
  'settings.sound.heavyMg': 'Mitr. lourde',
  'settings.prompts.callStripHelp':
    'Le bandeau affiché au-dessus de la carte quand la partie attend votre décision en cours de phase (tir défensif initial, choix de cadence de tir). S’il est désactivé, le bord de la carte s’illumine toujours et « Passer » reste disponible dans la barre du haut, sur la roue d’actions et dans le panneau des ordres.',
  'settings.board.hexSize': 'Taille des hexagones',
  'settings.board.hexSizeHelp':
    'Des hexagones plus grands laissent plus de place autour des pions dans un hexagone encombré. Les pions gardent leur taille à l’écran ; la carte est agrandie en conséquence.',
  'settings.board.stackCardHelp':
    'La fiche qui s’ouvre à côté du pointeur quand il s’arrête sur un hexagone. Échap ou son ✕ la ferment jusqu’à ce que vous passiez à un autre hexagone. Si elle est désactivée, le panneau des ordres liste toujours la pile sous le pointeur.',
  'settings.board.stackCardHoldHelp':
    'Si l’option est activée, amener le pointeur sur la fiche la garde ouverte, pour que vous puissiez y cocher des unités et faire un clic droit dessus. Si elle est désactivée, la fiche n’est qu’un affichage : elle se ferme dès que le pointeur quitte l’hexagone, même pour aller sur la fiche, et vous cochez les unités dans le panneau des ordres.',
  'settings.language.help':
    'La page se recharge dans la langue choisie. Le « Français ASL traditionnel » garde en anglais les sigles et les termes de jeu, comme la traduction française des règles, et il en va de même en Italiano, Español, Deutsch et 日本語 ; le « Français intégral » met tout en français, pour les débutants. Les noms donnés par le moteur de règles (phases, nationalités, pions) et les cartes de scénario restent en anglais.',
} satisfies TranslationOf<typeof english>;
