import type { TranslationOf } from '..';
import type { hud as english } from '../en/hud';

/** The German text of src/hud: ASL's terms of art and abbreviations stay in English. */
export const hud = {
  'hud.compassRose.title':
    '{north} · klicken, um die Karte zu drehen (Umschalt-Klick in die andere Richtung)',
  'hud.compassRose.label': 'Kompass: {north}. Karte im Uhrzeigersinn drehen',
  'hud.compassRose.n': 'N',
  'hud.compassRose.e': 'O',
  'hud.compassRose.s': 'S',
  'hud.compassRose.w': 'W',
  'hud.mapDisplayMenu.units': 'Einheiten',
  'hud.mapDisplayMenu.statusMarkers': 'Statusmarker',
  'hud.mapDisplayMenu.objectives': 'Siegziele (VC)',
  'hud.mapDisplayMenu.controlMarkers': 'Kontrollmarker',
  'hud.mapDisplayMenu.title':
    'Einheiten, Statusmarker, Siegziele und Kontrollmarker ein- oder ausblenden',
  'hud.mapDisplayMenu.markers': 'Marker',
  'hud.mapDisplayMenu.label': 'Kartenanzeige',
  'hud.mapDisplayMenu.showOnMap': 'Auf der Karte zeigen',
  'hud.mapDisplayMenu.hint':
    'T gedrückt halten, um das Gelände zu sehen; M gedrückt halten, um Statusmarker auszublenden.',
  'hud.weatherChip.ringSe': 'SO',
  'hud.weatherChip.ringS': 'S',
  'hud.weatherChip.ringSw': 'SW',
  'hud.weatherChip.ringNw': 'NW',
  'hud.weatherChip.ringN': 'N',
  'hud.weatherChip.ringNe': 'NO',
  'hud.weatherChip.southEast': 'Südost',
  'hud.weatherChip.south': 'Süd',
  'hud.weatherChip.southWest': 'Südwest',
  'hud.weatherChip.northWest': 'Nordwest',
  'hud.weatherChip.north': 'Nord',
  'hud.weatherChip.northEast': 'Nordost',
  'hud.weatherChip.windToward': '{wind} in Richtung Hexseite {direction}',
  'hud.weatherChip.gustsLine':
    'Böen in diesem Spielerzug: jeder Brand breitet sich mit dem Wind aus, einer davon zwei Hexfelder weit (ASLRB B25.651)',
  'hud.weatherChip.ecLine':
    'EC {name} ({drm} auf Anzünd- und Feuerausbreitungs-DR, nicht in ein Gebäude)',
  'hud.weatherChip.ringLine': 'Feuerausbreitungs-DRM je Hexseite: {ring}',
  'hud.weatherChip.heavyLine':
    'Starke Winde: kein Smoke; ein Brand breitet sich sofort in seine drei Hexfelder in Windrichtung aus und nie gegen den Wind (B25.63)',
  'hud.weatherChip.weather': 'Wetter: {weather}',
  'hud.weatherChip.wx': 'WTR',
  'hud.weatherChip.night': 'Nacht',
  'hud.weatherChip.breeze': 'Brise',
  'hud.weatherChip.heavy': 'Stark',
  'hud.weatherChip.gusts': 'Böen',
  'hud.weatherChip.ecTitle': 'Umweltbedingungen: {name}',
  'hud.weatherChip.ec': 'EC {drm}',
  'hud.hud.areasGroup': '{clear} von {total} {label} frei ({need} benötigt)',
  'hud.hud.areasTitle': '{groups} · für Details klicken',
  'hud.hud.areasTitleLost':
    '{groups}; verlorene Squad-Äquivalente: {side} {mine}, Feind {theirs} (müssen weniger sein) · für Details klicken',
  'hud.hud.vpTitle':
    'Siegpunkte, die die Seite {side} von der Karte gebracht hat · klicken, um die Einheiten hinter der Summe zu sehen',
  'hud.hud.vpTitleArmor':
    'Siegpunkte, die die Seite {side} von der Karte gebracht hat ({afv} davon durch AFV; mindestens {goal} müssen es sein) · klicken, um die Einheiten hinter der Summe zu sehen',
  'hud.hud.mmcTitle': 'Von der Seite {side} verlorene MMC · für die Aufstellung klicken',
  'hud.hud.mmcTitleWins':
    'Von der Seite {side} verlorene MMC (es müssen weniger sein als die {other} der anderen Seite) · für die Aufstellung klicken',
  'hud.hud.cvpTitle':
    'Von der Seite {side} gesammelte Verlust-Siegpunkte · klicken, um die Chits hinter der Summe zu sehen',
  'hud.hud.pointsTitle':
    'Siegpunkte der Seite {side} (gewinnt bei Spielende mit {goal}) · für die Quellen klicken',
  'hud.hud.areaTitle':
    'VP der Infanterie in Good Order der Seite {side} {label} (gewinnt bei Spielende mit {goal}) · für die Einheiten klicken',
  'hud.hud.fpPendingTitle':
    'Wird bei Spielende bewertet: die FP, die Einheiten der Seite {side} in Good Order, die die {label} sehen, auf sie feuern könnten, gegen {goal} (bis dahin wird keine LOS geprüft)',
  'hud.hud.fpTitle':
    'FP, die Einheiten der Seite {side} in Good Order, die die {label} sehen, auf sie feuern könnten (gewinnt bei Spielende mit {goal}) · für die Einheiten klicken',
  'hud.hud.afvTitle':
    '{eliminated} feindliche AFV eliminiert, gegen {lost} verlorene AFV · die Seite {side} gewinnt mit mehr · für die Aufstellung klicken',
  'hud.hud.afvTitleExits':
    '{eliminated} feindliche AFV eliminiert + {exited} eigene AFV von der Karte gebracht, gegen {lost} verlorene AFV · die Seite {side} gewinnt mit mehr · für die Aufstellung klicken',
  'hud.hud.clear': 'Frei',
  'hud.hud.lost': 'Verloren',
  'hud.hud.vs': 'gegen {n}',
  'hud.hud.mmcLost': 'MMC verloren',
  'hud.hud.fp': 'FP',
  'hud.hud.vp': 'VP',
  'hud.hud.afv': 'AFV',
  'hud.hud.cvp': 'CVP',
  'hud.hud.ratingsTitle':
    'Experience Level Rating (ELR) und Scharfschützen-Aktivierungszahl (SAN) jeder Seite',
  'hud.hud.elrTitle':
    'ELR {side} {elr}: verfehlt eine Einheit einen Moraltest um mehr als diesen Wert, wird sie durch eine schwächere ersetzt',
  'hud.hud.elrTitleChanged':
    'ELR {side} {elr} laut Karte; jetzt {now} (ASLRB A16.2, A20.4): verfehlt eine Einheit einen Moraltest um mehr als diesen Wert, wird sie durch eine schwächere ersetzt',
  'hud.hud.elr': 'ELR',
  'hud.hud.san': 'SAN',
  'hud.hud.na': 'k. A.',
  'hud.hud.sniperPinnedTitle':
    'Scharfschütze {side} pinned: verzichtet in diesem Spielerzug auf jeden weiteren Angriff und jede Neupositionierung (ASLRB A14.31)',
  'hud.hud.sniperPinned': 'PINNED',
  'hud.hud.noBi': '{side}: keine Battlefield Integrity (ASLRB A16)',
  'hud.hud.bi': 'BI',
  'hud.hud.northUp': 'Norden ist oben',
  'hud.hud.northRight': 'Norden ist rechts',
  'hud.hud.northDown': 'Norden ist unten',
  'hud.hud.northLeft': 'Norden ist links',
  'hud.hud.northAngle': 'Norden liegt {degrees}° im Uhrzeigersinn von oben',
  'hud.hud.briefingTitle': 'Einsatzbesprechung (B)',
  'hud.hud.briefing': 'Briefing ▸',
  'hud.hud.turn': 'ZUG',
  'hud.hud.turnNow': 'Zug {turn}: Spielerzug {side}',
  'hud.hud.halfTurn': 'Zug {turn} ist ein halber Zug: nur die Seite, die zuerst zieht, spielt ihn',
  'hud.hud.attacking': 'greift an',
  'hud.hud.defending': 'verteidigt',
  'hud.hud.playsSide': '{player} spielt die Seite {side}',
  'hud.hud.obaTitle':
    'Verbleibende Feueraufträge ({label}) der Seite {side}: {left} von {total} (ein Auftrag wird bei Kontakt verbraucht)',
  'hud.hud.obaTitlePending':
    'Verbleibende Feueraufträge ({label}) der Seite {side}: {left} von {total}; einer ist unterwegs und schlägt zu Beginn der AFPh ein (ein Auftrag wird bei Kontakt verbraucht)',
  'hud.hud.oba': 'OBA',
  'hud.hud.noQuarterAlt': 'Kein Pardon erklärt',
  'hud.hud.noQuarter': 'KEIN PARDON',
  'hud.hud.ammoTitle':
    'Die Seite {side} leidet unter Munitionsmangel (ASLRB A19.131): eine Original-12 auf der IFT mit Inherent FP ersetzt eine feuernde MMC; SW-B#/X# und Depletion Numbers sind um eins niedriger; keine Fire Lanes',
  'hud.hud.ammoShort': 'MUN. {short}',
  'hud.hud.short': 'KNAPP',
  'hud.hud.pfTitle':
    'Verbleibende Panzerfaust-Schüsse der Seite {side}: {left} von {cap} in diesem Szenario ({rule}; ein Schuss wird verbraucht, wenn ein PF-Test einen findet)',
  'hud.hud.pf': 'PF',
  'hud.hud.setup': 'AUFSTELLUNG',
  'hud.hud.phaseRPh': 'RPh',
  'hud.hud.phasePFPh': 'PFPh',
  'hud.hud.phaseMPh': 'MPh',
  'hud.hud.phaseDFPh': 'DFPh',
  'hud.hud.phaseAFPh': 'AFPh',
  'hud.hud.phaseRtPh': 'RtPh',
  'hud.hud.phaseAPh': 'APh',
  'hud.hud.phaseCCPh': 'CCPh',
  'hud.hud.endPhaseTitle': '{action} (auch im Rad per Rechtsklick)',
  'hud.hud.map': 'KARTE',
  'hud.hud.rotateCcwTitle': 'Karte gegen den Uhrzeigersinn drehen ([)',
  'hud.hud.rotateCcw': 'Karte gegen den Uhrzeigersinn drehen',
  'hud.hud.rotateCwTitle': 'Karte im Uhrzeigersinn drehen (])',
  'hud.hud.rotateCw': 'Karte im Uhrzeigersinn drehen',
  'hud.hud.fx': 'FX',
  'hud.hud.fxFull': 'voll',
  'hud.hud.fxFast': 'schnell',
  'hud.hud.fxOff': 'aus',
  'hud.hud.diceLogClose': 'Würfelprotokoll schließen (L)',
  'hud.hud.diceLogOpen': 'Würfelprotokoll: die letzten Würfe (L)',
  'hud.hud.diceLog': 'Würfelprotokoll',
  'hud.hud.dice': 'Würfel',
  'hud.hud.chartsTitle': 'Tabellen: IFT, To Hit, Gelände und mehr (C)',
  'hud.hud.charts': 'Tabellen',
  'hud.hud.controlsTitle': 'Steuerung: Tastatur und Maus (?)',
  'hud.hud.controls': 'Steuerung',
  'hud.hud.settings': 'Einstellungen',
} satisfies TranslationOf<typeof english>;
