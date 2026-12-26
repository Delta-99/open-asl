import type { TranslationOf } from '..';
import type { aar as english } from '../en/aar';

/** The fully French text of the after-action report (src/aar), where it differs from the traditional French. */
export const aar = {
  'aar.aarPage.vs': 'contre',
  'aar.aarPage.hexControl': 'Contrôle des hexagones',
  'aar.aarPage.courseHelp':
    'Équivalents groupe sur la carte à la fin de chaque tour de joueur · un demi-groupe compte pour ½ · chefs non comptés',
  'aar.aarPage.diceHelp':
    'Part des jets de deux dés de chaque camp par résultat, comparée à la courbe des 2d6',
  'aar.aarPage.luckHelp':
    'Total cumulé de (7 − jet de deux dés) sur toute la partie · au-dessus de zéro, les dés ont été favorables',
  'aar.aarPage.fireHelp':
    'Attaques par tour de joueur · une attaque a un effet quand une unité ennemie est clouée, démoralisée, réduite ou éliminée, ou qu’un véhicule est endommagé · {shares}',
  'aar.aarPage.casualtiesHelp':
    'Chaque perte, dans l’ordre où elle est survenue · points de victoire de pertes comptés selon leur table',
  'aar.aarPage.averageDr': 'Moyenne à 2 dés',
  'aar.aarPage.avgUnder': '{diff} sous 7.00 · {drs} jets de deux dés',
  'aar.aarPage.avgOver': '{diff} au-dessus de 7.00 · {drs} jets de deux dés',
  'aar.aarPage.avgExact': 'exactement 7.00 · {drs} jets de deux dés',
  'aar.aarPage.noDrs': 'aucun jet de deux dés',
  'aar.aarPage.elrFailures': 'Échecs d’expérience',
  'aar.aarPage.heatOfBattle': 'Feu de l’action',
  'aar.aarPage.leadersCreated': 'Chefs créés',
  'aar.aarPage.noRof': 'aucune arme à cadence de tir n’a tiré',
  'aar.aarPage.averageSmallDr': 'Moyenne à {dr}',
  'aar.aarPage.drNotation': '1 dé',
  'aar.aarPage.noSmallDrs': 'aucun jet d’un dé',
  'aar.aarPage.drs': 'Jets à 2 dés',
  'aar.aarPage.rollIft': 'Attaques sur la table des tirs d’infanterie',
  'aar.aarPage.rollTh': 'Pour toucher',
  'aar.aarPage.rollTk': 'Pour détruire',
  'aar.aarPage.rollTc': 'Tests de tâche (fixation, avant attaque contre un blindé…)',
  'aar.aarPage.colCvp': 'PV pertes',
  'aar.charts.strengthLabel':
    'Équivalents groupe sur la carte par tour de joueur, pour les deux camps',
  'aar.charts.strengthTip': '{side} : {n} équivalents groupe',
  'aar.charts.diceTipTitle': '{side} · 2 dés : {result}',
  'aar.charts.diceTipCount': '{n} sur {drs} jets de deux dés ({percent} %)',
} satisfies TranslationOf<typeof english>;
