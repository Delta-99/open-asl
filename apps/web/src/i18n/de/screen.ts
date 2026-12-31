import type { TranslationOf } from '..';
import type { screen as english } from '../en/screen';

/** The German text of src/screen: ASL's terms of art and abbreviations stay in English. */
export const screen = {
  'screen.errorBoundary.what': 'der Spielansicht',
  'screen.errorBoundary.topBar': 'der oberen Leiste',
  'screen.fortLeft.foxholes': {
    one: '{count} Squad an Schützenloch-Kapazität',
    other: '{count} Squads an Schützenloch-Kapazität',
  },
  'screen.fortLeft.trenches': {
    one: '{count} Graben-Spielstein',
    other: '{count} Graben-Spielsteine',
  },
  'screen.fortLeft.ditches': {
    one: '{count} A-T-Graben-Spielstein',
    other: '{count} A-T-Graben-Spielsteine',
  },
  'screen.fortLeft.wire': {
    one: '{count} Stacheldraht-Spielstein',
    other: '{count} Stacheldraht-Spielsteine',
  },
  'screen.fortLeft.roadblocks': { one: '{count} Straßensperre', other: '{count} Straßensperren' },
  'screen.fortLeft.pillboxes': { one: '{count} Pillbox', other: '{count} Pillboxen' },
  'screen.fortLeft.apFactors': {
    one: '{count} A-P-Minenfeldfaktor',
    other: '{count} A-P-Minenfeldfaktoren',
  },
  'screen.fortLeft.apFactorsAtOnly': {
    one: '{count} A-P-Minenfeldfaktor (reicht nur für A-T-Minen)',
    other: '{count} A-P-Minenfeldfaktoren (reichen nur für A-T-Minen)',
  },
  'screen.fortLeft.apFactorsTooFew': {
    one: '{count} A-P-Minenfeldfaktor (zu wenig für ein Minenfeld)',
    other: '{count} A-P-Minenfeldfaktoren (zu wenig für ein Minenfeld)',
  },
  'screen.fortLeft.knownFactors': {
    one: '{count} Known-Minenfeldfaktor',
    other: '{count} Known-Minenfeldfaktoren',
  },
  'screen.fortLeft.knownFactorsTooFew': {
    one: '{count} Known-Minenfeldfaktor (zu wenig für ein Minenfeld)',
    other: '{count} Known-Minenfeldfaktoren (zu wenig für ein Minenfeld)',
  },
  'screen.fortLeft.dummies': {
    one: '{count} Attrappen-Minenfeld-Spielstein',
    other: '{count} Attrappen-Minenfeld-Spielsteine',
  },
  'screen.entryMp.enterHex': 'Hex betreten',
  'screen.entryMp.help':
    'Gib die gesamten MP an, um das Hexfeld ohne Anhalten zu betreten (SK4 3.3.2)',
  'screen.entryMp.destination': 'Ziel-Hexfeld',
  'screen.entryMp.chooseHex': 'Hex wählen',
  'screen.entryMp.option': '{hex} (mind. {cost} MP)',
  'screen.entryMp.total': 'Gesamte Eintritts-MP',
  'screen.entryMp.mp': 'MP',
  'screen.entryMp.enter': 'Betreten',
  'screen.rout.noShelter':
    'In dieser Rout Phase ist kein Gebäude- oder Wald-Hexfeld erreichbar, also gibt es kein FLUCHTZIEL als Ziel: Sie darf in jedes Hexfeld weg vom Gegner fliehen (klicke auf ein bernsteinfarbenes Hexfeld), und Open Ground im Blick eines feuerbereiten Gegners bedeutet Interdiction.',
  'screen.rout.reasonAdjacent': 'benachbart zu {enemy} in {hex}',
  'screen.rout.reasonOpenGround': 'in Open Ground in LOS und Reichweite von {enemy} in {hex}',
  'screen.rout.cannotRoutInto': '{unit} kann nicht nach {hex} fliehen',
  'screen.rout.refused': '{unit} kann nicht nach {hex} fliehen: {why}',
  'screen.rout.refusedPillbox': '{unit} kann nicht nach {hex} fliehen: {why}. {note}',
  'screen.rout.cannotLowCrawl': '{unit} kann nicht per Low Crawl nach {hex}',
  'screen.cc.pillboxAcross':
    'Pillbox-Einheiten gegen Einheiten draußen: CC über die Pillbox hinweg, kein Handgemenge: Die Einheiten draußen dürfen gehen, die drinnen dürfen nur hinaus vorrücken (ASLRB B30.6).',
  'screen.cc.pillboxScreened':
    'Die Einheiten in der Pillbox nehmen nicht teil: abgeschirmt durch {unit} draußen (ASLRB B30.6).',
  'screen.setup.group': 'Gruppe {n}',
  'screen.setup.enterBy': 'Betritt das Spiel in Zug {turn}: {where}',
  'screen.setup.weaponNeedsUnit':
    'Eine Waffe muss mit einer Einheit ihrer Gruppe aufgestellt werden: Platziere zuerst eine in diesem Hexfeld',
  'screen.setup.missingCarrier': 'Keine Einheit kann {weapon} in {hex} tragen. Nichts wurde bewegt.',
  'screen.setup.pickFirst': 'Wähle zuerst einen Spielstein in der Ablage aus und klicke dann ein grünes Hexfeld an',
  'screen.setup.waitOffboard': 'Einheiten, die in diesem Zug ins Spiel kommen, warten außerhalb der Karte: Klicke ein grünes Hexfeld an, jenseits der Kante, über die sie kommen',
  'screen.setup.noOtherCarrier': 'Keine andere Einheit hier kann diese Waffe tragen. Sie muss mit ihrem Träger ziehen.',
  'screen.setup.autoPlaceRefused': 'Der Rest kann nicht automatisch platziert werden: {why}',
  'screen.setup.autoPlaceNoFit':
    'Die übrigen Einheiten passen nicht um die bereits platzierten herum',
  'screen.setup.confirm': 'Aufstellung bestätigen',
  'screen.setup.heldForStart':
    'Deine Aufstellung wird bei Spielbeginn festgelegt ({time}). Bis dahin ist sie ein Entwurf, den dein Gegner einsehen kann, und du darfst sie ändern.',
  'screen.setup.heldUnbooked':
    'Deine Aufstellung wird bei Spielbeginn festgelegt. Bis dahin ist sie ein Entwurf, den du ändern darfst.',
  'screen.setup.setDcFirst':
    'Lege zuerst die DC ("DC legen" in der Befehlsleiste) oder nimm sie zurück',
  'screen.setup.unitsLeft': '{n} Einheit(en) noch zu platzieren',
  'screen.setup.weaponsLeft': '{n} Waffe(n) noch zu platzieren',
  'screen.setup.gunsNeedCa':
    '{n} Gun(s) brauchen noch ein Schussfeld: Klicke auf ein Segment des Rings um jede (ausrichten…)',
  'screen.setup.reserveHint':
    '{units} Einheit(en) und {sw} SW bleiben in Reserve und treten in Zug {turn} ein',
  'screen.setup.lockIn': 'Diese Positionen festlegen',
  'screen.setup.autoPlace': 'Rest automatisch platzieren',
  'screen.setup.autoPlaceAllPlaced':
    'Jeder Spielstein ist bereits platziert: Nichts mehr automatisch zu platzieren',
  'screen.setup.autoPlaceHint': 'Die übrigen Einheiten in zulässige Hexfelder setzen',
  'screen.setup.faceGun': '{gun} ausrichten nach…',
  'screen.setup.gunNeedsCa': 'Die Gun braucht ein Schussfeld: Wähle eine Hexecke auf der Karte',
  'screen.setup.gunCa': 'Schussfeld: {spine} · wähle eine Hexecke auf der Karte',
  'screen.setup.inTheOpen': 'Offen aufstellen',
  'screen.setup.hidden': 'Versteckt aufstellen',
  'screen.setup.hip': 'Hidden Initial Placement',
  'screen.setup.inTheOpenHint':
    'Hidden Initial Placement aufheben: Die Gun und ihre Crew stellen sich auf dem Spielplan auf, wo der Gegner sie sehen kann',
  'screen.setup.hipHintFull':
    'Die Gun und ihre Crew bleiben außerhalb des Spielplans, bis sie handeln, entdeckt werden oder eine feindliche Einheit in Good Order sie außerhalb von Concealment Terrain sieht (ASLRB A12.34)',
  'screen.setup.hipHint':
    'Die Gun und ihre Crew bleiben außerhalb des Spielplans, bis sie feuern, sich bewegen oder entdeckt werden (SK4 6.4)',
  'screen.setup.notEmplaced': 'Nicht Emplaced aufstellen',
  'screen.setup.emplaced': 'Emplaced aufstellen',
  'screen.setup.notEmplacedHint':
    'Eine Gun muss nicht Emplaced aufgestellt werden: Sie hat dann kein Emplacement-TEM und darf kein Hidden Initial Placement nutzen (ASLRB C11.3, A12.34)',
  'screen.setup.emplacedHint':
    'Die Gun wird wieder Emplaced aufgestellt, wie es eine berechtigte Gun standardmäßig tut (ASLRB C11.3)',
  'screen.setup.hipNotEmplaced':
    'Eine nicht Emplaced aufgestellte Gun darf kein Hidden Initial Placement nutzen (ASLRB A12.34)',
  'screen.setup.hipCarried':
    'Eine Gun im Schlepp oder en portee liegt in ihrem Vehicle: Sie ist nicht für sich versteckt',
  'screen.setup.hookSetup': '{gun} an {vehicle} anhängen',
  'screen.setup.unhookSetup': '{gun} abgehängt von {vehicle} aufstellen',
  'screen.setup.hookSetupHint':
    'Die Gun beginnt im Schlepp, limbered und nie Emplaced; ihr Vehicle schleppt sie ab seiner ersten MPh (ASLRB C10.1, C11.3)',
  'screen.setup.unhookSetupHint': 'Die Gun wird wieder mit ihrer Crew am Boden aufgestellt',
  'screen.setup.porteeSetup': '{gun} en portee auf {vehicle} laden',
  'screen.setup.unloadPorteeSetup': '{gun} abseits von {vehicle} aufstellen',
  'screen.setup.porteeSetupHint':
    'Die Gun beginnt auf dem Vehicle getragen, ihr Schussfeld ist Front oder Heck des Vehicle (ASLRB C10.5, C10.53)',
  'screen.setup.unloadPorteeSetupHint': 'Die Gun wird wieder mit ihrer Crew am Boden aufgestellt',
  'screen.setup.porteeRear': 'Gun über das Heck des Vehicle ausrichten',
  'screen.setup.porteeFront': 'Gun über die Front des Vehicle ausrichten',
  'screen.setup.porteeFacingHint':
    'Eine Gun en portee hat den VCA des Vehicle oder dessen Heck als Schussfeld (ASLRB C10.53)',
  'screen.setup.deploy': '{unit} in zwei Half-Squads aufteilen',
  'screen.setup.deployHint':
    'Ersetze diesen Squad durch zwei Half-Squads: Der erste behält Hexfeld und Waffen, der zweite kommt in die Ablage (SK4 8.4; ASLRB A2.9)',
  'screen.vehicle.repairMa': '{vehicle} MA',
  'screen.vehicle.repairHint':
    'Ein dr von 1 repariert sie; eine 6 macht sie endgültig unbrauchbar ({rule})',
  'screen.vehicle.chooseHint': 'Diesem {vehicle} Befehle geben (es kommt oben auf den Stapel)',
  'screen.vehicle.chooserCurrent': 'Vehicle: {vehicle}',
  'screen.vehicle.chooser': 'Welches Vehicle…',
  'screen.vehicle.chooserHint': 'Vehicles handeln einzeln: Wähle das, dem du Befehle gibst',
  'screen.vehicle.buttonUp': 'Button Up',
  'screen.vehicle.goCe': 'Crew Exposed werden',
  'screen.vehicle.buIcon': 'BU',
  'screen.vehicle.ceIcon': 'CE',
  'screen.vehicle.ceHint': 'Einmal pro Phase ({rule})',
  'screen.vehicle.pointTurret': 'Turm richten nach…',
  'screen.vehicle.turnHull': 'Wanne drehen nach…',
  'screen.vehicle.repairChitMa': 'MA reparieren',
  'screen.vehicle.repairChit': '{weapon} reparieren',
  'screen.fort.roadblockTip':
    'Straßensperre {where}: eine Steinmauer quer über die Hexseite. Half-Level-LOS-Hindernis; +2 TEM in beiden Hexfeldern (Wall Advantage); Infanterie +1 MF zum Überqueren; kein Vehicle kommt hinüber; entfernt durch Clearance, eine durch sie platzierte DC oder ein HE-KIA (ASLRB B29.2–B29.5)',
  'screen.fort.roadblockTipHidden':
    'Straßensperre {where} (versteckt): eine Steinmauer quer über die Hexseite. Half-Level-LOS-Hindernis; +2 TEM in beiden Hexfeldern (Wall Advantage); Infanterie +1 MF zum Überqueren; kein Vehicle kommt hinüber; entfernt durch Clearance, eine durch sie platzierte DC oder ein HE-KIA (ASLRB B29.2–B29.5)',
  'screen.fort.beltNotHexGrain': '{from} und {to} liegen nicht auf einer Hex Grain (ASLRB B28.46)',
  'screen.fort.beltNotAltGrain':
    '{from} und {to} liegen nicht auf einer Alternate Hex Grain (ASLRB B28.46)',
  'screen.fort.roadTag': 'STRASSE',
  'screen.fort.roadblockHexside': 'Straßensperre über diese Hexseite (ASLRB B29.1)',
  'screen.fort.pillboxCa': 'Schussfeld der Pillbox {arc} (ASLRB B30.1)',
  'screen.fort.beltNotGrain':
    '{from} und {to} liegen nicht auf einer Hex Grain oder Alternate Hex Grain (ASLRB B28.46)',
  'screen.act.waitForDice': 'Warte auf die Würfel: Die letzte Aktion wird noch abgehandelt',
  'screen.act.chooseFieldOfFire': 'Wähle den Feuerbereich vor dem Würfeln',
  'screen.wire.drBeneath': '{unit} würfelte {dr}: unter dem Stacheldraht ({mf} MF)',
  'screen.wire.drOnTop': '{unit} würfelte {dr}: oben hängen geblieben ({mf} MF)',
  'screen.phase.done': 'Fertig',
  'screen.phase.end': 'Phase beenden',
  'screen.pass.pass': 'Passen',
  'screen.pass.keepRof': 'ROF behalten',
  'screen.pass.passHint': 'Feuer zurückhalten und sie weiterziehen lassen (P)',
  'screen.pass.keepRofHint': 'Die Rate of Fire behalten und den Gegner weiterziehen lassen (P)',
  'screen.pass.held': '{sw} ({holder})',
  'screen.pass.to': 'an {unit}',
  'screen.pass.toHas': 'an {unit} (hat {has})',
  'screen.pass.toNoSw': 'an {unit} (keine SW)',
  'screen.yourCall.rallyTitle': 'Rally Phase · deine Sammelversuche',
  'screen.yourCall.rallyBoth':
    'Ihre Rally Phase geht an dich: Sammle deine gebrochenen Einheiten und repariere deine Waffen, dann Fertig',
  'screen.yourCall.rallyBroken':
    'Ihre Rally Phase geht an dich: Sammle deine gebrochenen Einheiten, dann Fertig',
  'screen.yourCall.rallyMalf': 'Ihre Rally Phase geht an dich: Repariere deine Waffen, dann Fertig',
  'screen.yourCall.rallyNothing':
    'Ihre Rally Phase geht an dich: Nichts zu sammeln oder zu reparieren. Gib eine Waffe weiter oder hebe eine auf, wenn du willst (SK1 3.1), dann Fertig',
  'screen.yourCall.hwTitle': 'Human-Wave-Impuls vorbei · {at}',
  'screen.yourCall.hwOthers':
    'Feuere auf die HW-Einheiten hier oder wende dich zuerst {hexes} zu (Rechtsklick darauf); passe, um weiterzumachen',
  'screen.yourCall.hw': 'Feuere auf die HW-Einheiten hier oder passe',
  'screen.yourCall.banzaiTitle': 'Banzai-Impuls vorbei · {at}',
  'screen.yourCall.banzaiOthers':
    'Feuere auf die Banzai-Einheiten hier oder zuerst auf {hexes} (Rechtsklick darauf); passe, um weiterzumachen',
  'screen.yourCall.banzai': 'Feuere auf die Banzai-Einheiten hier oder passe',
  'screen.yourCall.moveOverTitle': 'Bewegung beendet in {at}',
  'screen.yourCall.moveOver':
    'Ihre Bewegung endet dort: deine letzte Gelegenheit, auf sie zu feuern, oder passe',
  'screen.yourCall.moveOverAssault':
    'Ihre Bewegung endet dort (Assault Movement: kein FFNAM): deine letzte Gelegenheit, auf sie zu feuern, oder passe',
  'screen.yourCall.dffTitle': 'Defensive First Fire · {at}',
  'screen.yourCall.dffWire':
    'Stacheldraht-Ausgangs-dr: {drs}. Feuere jetzt auf sie oder passe (ASLRB B26.4)',
  'screen.yourCall.dffGoingBeneath':
    'Feindliche Einheiten gehen unter den {name} (+2 TEM, dort kein FFMO): Feuere jetzt auf sie oder passe',
  'screen.yourCall.dffClimbingOut':
    'Feindliche Einheiten klettern aus dem {name} (oben kein TEM, FFMO in Open Ground): Feuere jetzt auf sie oder passe',
  'screen.yourCall.dffMoving':
    'Feindliche Einheiten bewegen sich: Feuere jetzt auf sie oder passe, um sie weiterziehen zu lassen',
  'screen.yourCall.dffMovingAssault':
    'Feindliche Einheiten bewegen sich per Assault Movement (kein FFNAM): Feuere jetzt auf sie oder passe, um sie weiterziehen zu lassen',
  'screen.yourCall.dffMovingBeneath':
    'Feindliche Einheiten bewegen sich unter dem {name} (+2 TEM): Feuere jetzt auf sie oder passe, um sie weiterziehen zu lassen',
  'screen.yourCall.dffMovingAssaultBeneath':
    'Feindliche Einheiten bewegen sich per Assault Movement (kein FFNAM) unter dem {name} (+2 TEM): Feuere jetzt auf sie oder passe, um sie weiterziehen zu lassen',
  'screen.yourCall.rofTitle': 'ROF behalten oder Residual FP hinterlassen?',
  'screen.yourCall.rof': 'Die Rate of Fire behalten oder für die Residual FP in {at} aufgeben',
  'screen.yourCall.motionTitle': 'In Motion: welche Ausrichtung?',
  'screen.yourCall.motion': 'Drehe Wanne und Turm, dann Drehen fertig',
  'screen.yourCall.endHint': 'Beende deine Sammelversuche und gib den Zug zurück',
  'screen.tabTitle.yourCall': '● Du entscheidest — Open ASL',
  'screen.tabTitle.yourMove': '● Du bist dran — Open ASL',
  'screen.tabTitle.idle': 'Open ASL',
  'screen.facing.hullMoving': '1 MP, 2 und ein Bog Check in Wald oder Gebäude',
  'screen.facing.turretMoving': 'frei, beliebig weit, einmal pro verbrauchtem MP',
  'screen.facing.hullMotion': 'frei, in Motion; zuerst ein Bog Check in Wald oder Gebäude',
  'screen.facing.turretMotion': 'frei, in Motion',
  'screen.fortify.building': '{hex} ({n} Hexfelder)',
  'screen.fortify.locLevel': '{hex} Level {level}',
  'screen.fortify.locGround': '{hex} Boden',
  'screen.fortify.outsideSetup': 'Dieses Gebäude liegt außerhalb deines Aufstellungsbereichs',
  'screen.fortify.clickBuilding': 'Klicke auf ein Gebäude-Hexfeld',
  'screen.fortify.confirmLocations': {
    one: '{count} Location befestigen, dann Einheiten aufstellen',
    other: '{count} Locations befestigen, dann Einheiten aufstellen',
  },
  'screen.fortify.confirmBuildings': {
    one: '{count} Gebäude befestigen, dann Einheiten aufstellen',
    other: '{count} Gebäude befestigen, dann Einheiten aufstellen',
  },
  'screen.fortify.confirmNone': 'Keines befestigen, dann Einheiten aufstellen',
  'screen.fortify.lockOpen': 'Befestigtes Gebäude festlegen',
  'screen.fortify.lockSecret': 'Befestigte Gebäude festlegen (geheim)',
  'screen.fire.noOwner': 'kein Besitzer',
  'screen.fire.noUnits': 'Keine Einheiten in der Fire Group',
  'screen.fire.selectFirersFirst': 'Wähle zuerst deine Schützen',
  'screen.fire.entryAt': '{label} auf {loc}',
  'screen.fire.preview': 'Vorschau: {label}',
  'screen.fire.fireWeapon': '{weapon} feuern',
  'screen.fire.severalLevels':
    'Feindliche Einheiten auf mehr als einem Level: Rechtsklick auf das Hexfeld, um die Location zu wählen',
  'screen.fire.severalVehicles':
    'Mehrere feindliche Vehicles hier: Rechtsklick auf das Hexfeld, um das Ziel zu wählen',
  'screen.fire.severalAfvsFt':
    'Mehrere AFV hier: Rechtsklick auf das Hexfeld, um zu wählen, welches der Flammenwerfer angreift',
  'screen.fire.noVehicle': 'Dort ist kein feindliches Vehicle zum Zielen',
  'screen.fire.needsVehicleShot': 'Der vorbereitete Schuss gilt der Infanterie: brich ihn ab und wähle den Schuss auf Vehicles, um dieses Vehicle zu beschießen',
  'screen.fire.atLoc': 'Auf {loc} feuern',
  'screen.fire.atLocNames': 'Auf {loc} feuern: {names}',
  'screen.fire.caveHint':
    'Die Höhlen-Location ist ein eigenes Ziel: Ein DC- oder FT-Angriff ohne Ausfall gegen eine Höhle ohne ungebrochene feindliche Einheit darin eliminiert sie, ebenso jedes HE-, DC- oder FT-KIA',
  'screen.fire.caveHintRule':
    'Die Höhlen-Location ist ein eigenes Ziel ({rule}): Ein DC- oder FT-Angriff ohne Ausfall gegen eine Höhle ohne ungebrochene feindliche Einheit darin eliminiert sie, ebenso jedes HE-, DC- oder FT-KIA',
  'screen.fire.possiblePillbox': 'Auf eine mögliche Pillbox in {hex} feuern',
  'screen.fire.possiblePillboxHint':
    'Ein IFT-Angriff auf eine Pillbox, die dir nicht gezeigt wurde, die du aber nicht ausschließen kannst: Ist eine da und kommt der Angriff durch ihr Schussfeld, deckt ein PTC oder besser (oder ein Ergebnis, das ihre Defense Modification zu keinem machte) sie auf und greift ihren Inhalt an; durch ihren NCA ist Feuer von Small Arms, MG und IFE NA. Es sieht gleich aus, ob eine Pillbox da ist oder nicht (ASLRB B30.7, B30.113, A12.33)',
  'screen.snap.none': 'Hier kein Snap Shot (ASLRB A8.15)',
  'screen.snap.label': 'Snap Shot',
  'screen.snap.at': 'Snap Shot auf {hexside} (½ FP, kein TEM, FFNAM oder FFMO)',
  'screen.snap.hint':
    'Auf die ganze Hexseite {hexside} gezogen, die der Stapel überquert hat (beide Ecken): Area Fire, kein TEM des betretenen Hexfelds, kein FFNAM oder FFMO, keine Residual FP (ASLRB A8.15).',
  'screen.snap.hintLeftOut':
    'Auf die ganze Hexseite {hexside} gezogen, die der Stapel überquert hat (beide Ecken): Area Fire, kein TEM des betretenen Hexfelds, kein FFNAM oder FFMO, keine Residual FP (ASLRB A8.15). {units} kann keinen Snap Shot machen und bleibt außen vor.',
  'screen.snap.preview': 'Snap-Shot-Vorschau',
  'screen.snap.previewHint': 'Zuerst FP, Spalte und DRM des Snap Shot in der Leiste zeigen',
  'screen.spray.label': 'Spraying Fire (A9.5)',
  'screen.spray.previewHint': 'Zuerst FP, Spalte und DRM jeder Location in der Leiste zeigen',
  'screen.spray.hint': 'Diese Location und eine daneben mit einem DR angreifen (ASLRB A9.5)',
  'screen.firePreview.selectFirers': 'Feuernde Einheiten oder SW wählen',
  'screen.firePreview.snap':
    'Snap Shot auf {hexside}: ½ FP (Area Fire), kein TEM, FFNAM oder FFMO; zu beiden Ecken der Hexseite gezogen',
  'screen.firePreview.losLater': 'LOS und Hindernisse werden beim Feuern geprüft',
  'screen.firePreview.firesWeapon':
    '{unit} feuert mit ihrer Waffe, nicht mit ihren eigenen FP (SK1 4.0)',
  'screen.firePreview.heroFiresWeapon':
    '{unit} feuert mit seiner Waffe, nicht mit seinen eigenen FP (ASLRB A15.23)',
  'screen.firePreview.leftOut': 'Ausgelassen: {why}',
  'screen.firePreview.leftOutUnit': 'Ausgelassen: {unit} ({why})',
  'screen.firePreview.leftOutMarked':
    'Ausgelassen: {units} (bereits mit First Fire markiert: {why})',
  'screen.firePreview.leftOutRange': 'Ausgelassen: {units} (außer Reichweite)',
  'screen.routHover.endHere': 'die Flucht darf hier enden',
  'screen.routHover.endViaMines':
    'die Flucht darf hier enden, aber nur durch ein bekanntes Minenfeld: Sie muss diesen Weg nicht nehmen (ASLRB B28.413)',
  'screen.routHover.overstacked':
    '+{mf} MF überstapelt (ASLRB A5.11; auch überstapelt ein Schutz, A10.51)',
  'screen.routHover.overstackedEndHere':
    'die Flucht darf hier enden; +{mf} MF überstapelt (ASLRB A5.11; auch überstapelt ein Schutz, A10.51)',
  'screen.routHover.overstackedEndViaMines':
    'die Flucht darf hier enden, aber nur durch ein bekanntes Minenfeld: Sie muss diesen Weg nicht nehmen (ASLRB B28.413); +{mf} MF überstapelt (ASLRB A5.11; auch überstapelt ein Schutz, A10.51)',
  'screen.dcHover.hill': 'der Hügel',
  'screen.dcHover.choose': 'DC platzieren: klicken, um zu wählen: {locs}',
  'screen.dcHover.or': ' oder ',
  'screen.dcHover.place': 'DC hier platzieren: {mf} MF',
  'screen.dcHover.placeVsAfv': 'DC hier platzieren: {mf} MF, gegen {afv} (zuerst ein PAATC)',
  'screen.moveHover.friendlyVehicle':
    '{hex}: {mp} MP, {left} übrig. {vehicle} ist dort: Zieh weiter, bevor die MPh endet, sonst wird eines von ihnen auf seine Wrack-Seite gedreht (SK4 3.3.2)',
  'screen.canister.vertex': 'Canister auf den Eckpunkt {vertex}: Vorschau',
  'screen.canister.vertexTurn': 'Canister auf den Eckpunkt {vertex} (Gun wird gedreht): Vorschau',
  'screen.canister.fire': 'Canister auf {vertex} feuern',
  'screen.canister.turnFire': 'Gun drehen und Canister auf {vertex} feuern',
  'screen.canister.fireHint': 'Kein To-Hit-Wurf: Ein IFT DR greift jede Location am Eckpunkt an',
  'screen.canister.preview': 'Canister-Vorschau auf {vertex}',
  'screen.canister.none': 'Hier kein Canister-Eckpunkt',
  'screen.canister.noneHint':
    'Canister wird auf einen Eckpunkt zwei Hexseiten entfernt gefeuert: Wähle eine der nummerierten Ecken',
  'screen.bypass.traceTo': 'LOS von {hex} zur Ecke {corner} ziehen',
  'screen.bypass.mapEdge': '{hexside} (der Kartenrand)',
  'screen.bypass.bypass': 'Bypass {hex} entlang {along} zur Ecke {corner} · {mf} MF ({left} übrig)',
  'screen.bypass.onRound':
    'Weiter um {hex} entlang {along} zur Ecke {corner} · {mf} MF ({left} übrig)',
  'screen.bypass.tag': '{mf} MF',
  'screen.bypass.tagMore': '+{mf} MF',
  'screen.bypass.hint':
    '{text}. Dort kein Hindernis-TEM; FFMO, wo der Gegner eine Open-Ground-Ecke sieht. Der Stapel darf seine Bewegung nicht in Bypass beenden (ASLRB A4.32)',
  'screen.bypass.tracesTo': '{hex} zieht zu',
  'screen.bypass.centre': 'Hexmitte',
  'screen.bypass.centreHint':
    'Der Mittelpunkt: blockiert, sofern die LOS nicht eine Hexseite kreuzt, die der Stapel per Bypass umgangen hat, um ihn zu erreichen (ASLRB A4.34)',
  'screen.bypass.cornerHint':
    'Die Ecke, an der {hexes} zusammentreffen: eine Ecke einer Hexseite, entlang der der Stapel ging (ASLRB A4.34). Eine LOS-Prüfung, wenn alle feuernden Hexfelder gewählt haben (A6.11)',
  'screen.cz.badgeTimeUp': '{badge} · Zeit abgelaufen',
  'screen.cz.badgeLeft': '{badge} · {s} s',
  'screen.cz.timeUp':
    'Zeit abgelaufen: Die feste Zeit des Fensters ist um, und sein Dauerbefehl wird ausgeführt',
  'screen.cz.timeUpHeld':
    'Zeit abgelaufen: Die feste Zeit des Fensters ist um, und sein Dauerbefehl wird ausgeführt (oder deine Antwort, wenn sie rechtzeitig beim Server ankam)',
  'screen.cz.choiceHint': '{title}. {hint}',
  'screen.cz.choiceHintHeld': '{title}. {hint} · gehalten, bis das Fenster schließt',
  'screen.cz.putOnTop': '{unit} nach oben legen',
  'screen.cz.putOnTopHint':
    'Der oberste Spielstein ist das, was ein Gegner ohne LOS zu diesem Stapel von ihm sieht (ASLRB A12.16); eine freie Aktion',
  'screen.cz.drop': 'Verdeckung aufgeben',
  'screen.cz.dropHintFull':
    'Diese Einheiten dem Gegner zeigen (ASLRB A12.14: Der Besitzer darf jede Verdeckung jederzeit während beider Spielerzüge entfernen)',
  'screen.cz.dropHint':
    'Diese Einheiten dem Gegner zeigen (SK4 8.3: ein "?" darf jederzeit abgelegt werden)',
  'screen.cz.orderHint': 'Dauerbefehl. {hint}',
  'screen.cz.orders': 'Dauerbefehle…',
  'screen.cz.ordersHint':
    'Wie dieser Stapel und seine versteckten Einheiten auf die "?"-Fenster antworten, wenn du nicht gefragt wirst (ASLRB A12.14, A12.32, A12.41, A10.533)',
  'screen.cz.smc': 'SMC',
  'screen.cz.overrun': '{who} überrennen ({mf} MF)',
  'screen.cz.overrunHint':
    'Infanterie-OVR ohne MF über die des Eintritts hinaus (ASLRB A4.15; Q&A zu A4.15 & A12.15): hier der OVR-NTC; misslingt er, wird der Stapel zurückgesetzt und ist fertig. Gelingt er, darf {who} entwischen oder muss kämpfen; jede andere echte Einheit hier muss zuerst aufgedeckt werden, dann wird der Stapel wie üblich zurückgedrängt (ASLRB A12.15)',
  'screen.cz.goBack': 'Zurückgehen',
  'screen.cz.goBackHint':
    'Zurückgedrängt nach {hex}: Die MF werden dort verbraucht und die MPh endet; der Stapel verliert sein "?" (ASLRB A12.15)',
  'screen.cz.strip': 'Aufdecken, um "?" zu entfernen',
  'screen.cz.stripHint':
    'Eine verdeckte oder versteckte Einheit von dir sieht dieses "?" innerhalb von 16 Hexfeldern handeln: Sie wird kurz gezeigt (behält ihr "?") und der Bewegende verliert sein "?" (A12.14)',
  'screen.sniper.moveTag': 'SNIPER VERSETZEN',
  'screen.bombard.hint':
    'Klicke auf die Karte, um das zu bombardierende Gebiet zu wählen: einen ganzen Spielplan oder zwei benachbarte Halbpläne ({count} Gebiete). Klicke erneut, um die Gebiete mit diesem Hexfeld durchzugehen.',
  'screen.bombard.hintChosen':
    '{area}: {count} Hexfelder, in Rot. Sechs dr verschonen die Reihen, die sie nennen; jedes andere Hexfeld macht seine Tests. Klicke erneut für ein anderes Gebiet mit diesem Hexfeld.',
  'screen.bombard.fire': '{area} bombardieren',
  'screen.bombard.fireNone': 'Bombardieren',
  'screen.bombard.fireHint':
    'Das Bombardement abfeuern: Sechs dr verschonen ihre Reihen, dann macht jedes andere Hexfeld des Gebiets seine Tests (C1.81, C1.82)',
  'screen.bombard.pickFirst': 'Wähle zuerst das Gebiet auf der Karte',
  'screen.bombard.notInArea':
    'Dieses Hexfeld liegt in keinem Gebiet, das das Bombardement abdecken darf (C1.81)',
  'screen.bombard.areaBoard': 'Spielplan {board}',
  'screen.bombard.areaWest': 'die westlichen Hälften der Spielpläne {a} und {b} (A-Q)',
  'screen.bombard.areaEast': 'die östlichen Hälften der Spielpläne {a} und {b} (Q-GG)',
  'screen.bombard.areaHalves': 'Halbpläne {list}',
  'screen.boreSight.hint':
    'Als Scenario Defender darfst du für jede Gun, jede Vehicle-Hauptbewaffnung, jedes MMG, HMG und jeden leichten Mörser eine Location per Bore Sight erfassen ({count} hier, bernsteinfarben): Wähle eine auf der Karte, dann klicke auf eine grüne Location. Ein Schuss dorthin durch die eigene Crew erhält Case M -2 (ASLRB C6.4-C6.42)',
  'screen.boreSight.hintPicked':
    '{weapon}: Klicke auf eine grüne Location, um sie per Bore Sight zu erfassen (außerhalb ihres Hexfelds, in ihrer LOS, innerhalb ihrer Normal Range, höchstens 16 Hexfelder); klicke auf ein anderes bernsteinfarbenes Hexfeld für eine andere Waffe (ASLRB C6.42)',
  'screen.boreSight.recorded':
    'Bore Sighted (nur du siehst diese, bis sie beansprucht werden): {list}',
  'screen.boreSight.recordItem': '{weapon} → {loc}',
  'screen.boreSight.badge': 'BS {weapon}',
  'screen.boreSight.clearTag': 'LÖSCHEN',
  'screen.boreSight.clearHint': 'Die Bore-Sighted-Location dieser Waffe löschen',
  'screen.boreSight.chooseGreen': 'Klicke auf eine grüne Location für die gewählte Waffe',
  'screen.boreSight.pickWeapon':
    'Wähle zuerst eine Waffe: Klicke auf ein bernsteinfarbenes Hexfeld',
  'screen.boreSight.done': 'Bore Sighting fertig',
  'screen.sniper.placeTag': 'SNIPER PLATZIEREN',
  'screen.sniper.reachBadge': {
    one: 'Scharfschütze · {count} feindbesetztes Hexfeld innerhalb von sechs',
    other: 'Scharfschütze · {count} feindbesetzte Hexfelder innerhalb von sechs',
  },
  'screen.sniper.chooseGreenTied':
    'Wähle ein grünes Hexfeld: ein gleich weit entferntes Hexfeld mit dem niedrigsten TEM (ASLRB A14.21)',
  'screen.sniper.chooseGreen': 'Wähle ein grünes Hexfeld (ASLRB A14.2)',
  'screen.sniper.orders': 'Scharfschützen-Befehle…',
  'screen.sniper.ordersHint':
    'Wie deine Seite auf die Scharfschützen-Fenster antwortet, wenn du nicht gefragt wirst: der Verzicht deines eigenen Scharfschützen sowie Aufdecken und Scharfschützentest gegen den feindlichen Scharfschützen (ASLRB A14.2, A14.21, A14.4)',
  'screen.search.leftOutTag': 'AUSGELASSEN',
  'screen.search.searchTag': 'DURCHSUCHEN',
  'screen.search.leftOutHint': 'Ausgelassen: klicken, um es doch zu durchsuchen',
  'screen.search.searchedHint':
    'Durchsucht: klicken, um es auszulassen (jedes Accessible Hexfeld darf es sein, auch Open Ground oder das gerade verlassene Hexfeld; ASLRB A12.152)',
  'screen.search.confirmHint':
    '{label}: Jede Location jedes Hexfelds wird aufgedeckt (ASLRB A12.152)',
  'screen.search.leaveOutExactly': {
    one: 'Genau {count} Hexfeld auslassen: der Final dr (ASLRB A12.152)',
    other: 'Genau {count} Hexfelder auslassen: der Final dr (ASLRB A12.152)',
  },
  'screen.search.ownAlways': '{title} · {hex} immer',
  'screen.search.theirChoice':
    '{side} wählt die zu durchsuchenden Hexfelder · dr {dr}, {n} ausgelassen',
  'screen.mopUp.theirGuard': 'Kapitulationen: {side} wählt seine Wache',
  'screen.mopUp.guardTag': 'WACHE {unit}',
  'screen.mopUp.chooseGuard': 'Kapitulationen: Wähle die Wache (ASLRB A12.153)',
  'screen.mopUp.addTag': 'HINZU',
  'screen.mopUp.addHint': '{unit} hinzufügen: Sie erklärt ebenfalls und wird TI (ASLRB A12.153)',
  'screen.mopUp.dropTag': 'WEG',
  'screen.mopUp.dropHint': 'Diese Einheit auslassen',
  'screen.mopUp.okTag': 'MOP UP',
  'screen.mopUp.okHint': 'Gemeinsam säubern: jede ist TI (ASLRB A12.153)',
  'screen.mopUp.cancelHint': 'Kein Mopping Up',
  'screen.mopUp.outOfReach': {
    one: 'Säubern mit… · {count} Boden-Location außer Reichweite',
    other: 'Säubern mit… · {count} Boden-Locations außer Reichweite',
  },
  'screen.mopUp.allInReach': 'Säubern mit… · jede Location in Reichweite',
  'screen.mopUp.group': 'Säubern…{where}',
  'screen.mopUp.unitEntry': '{unit}: {label}',
  'screen.mopUp.groupHint': 'Wähle die MMC, die erklärt (ASLRB A12.153)',
  'screen.mapHandle.cancel': 'ABBRECHEN',
  'screen.mapHandle.place': 'PLATZIEREN',
  'screen.throw.whoThrows': '{label}: Wer wirft?',
  'screen.throw.noMol': 'Kein MOL: zurück zur Fire Group (Esc)',
  'screen.throw.noThrow': 'Kein Wurf (Esc)',
  'screen.setDc.noSetting': 'Kein Setzen (Esc)',
  'screen.setDc.leaderAssists': 'Set DC: Hilft ein Leader?',
  'screen.setDc.whoSets': 'Set DC: Wer setzt sie?',
  'screen.setDc.badge': 'Set DC',
  'screen.setDc.badgeAt': 'Set DC ({loc})',
  'screen.setDc.badgeHidden': '{badge} · versteckt',
  'screen.setDc.badgeDetonator': '{badge} · ▸ {detonator}',
  'screen.setDc.noDetonator': 'Zünder?',
  'screen.setDc.detonatorTag': { one: '{unit} · {count} Hex', other: '{unit} · {count} Hexfelder' },
  'screen.setDc.detonatorHint':
    '{unit} zündet die Set DC in {loc}: aus 2–6 Hexfeldern Entfernung in LOS, bei einem NTC, in einer eigenen Feuerphase oder Defensive First Fire (ASLRB A23.7); auf deiner Seitenaufzeichnung notiert, für den Gegner unsichtbar',
  'screen.setDc.whoDetonates': 'Set DC: Wer zündet sie?',
  'screen.setDc.detonatorLine': '▸ zündet die Set DC in {hex} · {range} Hexfelder',
  'screen.setDc.keeps': '{unit} behält die Zündung der Set DC',
  'screen.setDc.keepsHint':
    'Notieren, dass dieser HS, und nicht der andere, die Set DC in {loc} zünden darf: Der andere HS darf es nie (Q&A zu ASLRB A23.7)',
  'screen.setDc.toLoc': 'Set DC: nach {loc}',
  'screen.setDc.toLocHint': 'Die DC wird stattdessen in dieser Location gelegt (ASLRB A23.7)',
  'screen.setDc.chooseDetonator': 'Set DC: Zünder wählen…',
  'screen.setDc.chooseDetonatorHint':
    'Klicke dann auf den Griff an der Einheit, die sie zündet (ASLRB A23.7)',
  'screen.setDc.inTheOpen': 'Set DC: offen aufstellen',
  'screen.setDc.hidden': 'Set DC: versteckt aufstellen',
  'screen.setDc.inTheOpenHint': 'Der Gegner sieht sie von Anfang an (ASLRB A23.7)',
  'screen.setDc.hiddenHint':
    'Von niemand anderem gesehen, bis sie durchsucht oder gezündet wird (ASLRB A23.72, A12.3)',
  'screen.setDc.takeBack': 'Set DC: zurücknehmen',
  'screen.ca.turret': 'Turm-Schussfeld',
  'screen.ca.vehicle': 'Vehicle-Schussfeld',
  'screen.ca.gun': 'Schussfeld',
  'screen.ca.spine': '{what} {spine}',
  'screen.ca.ringNote': '{what} {spine} · {note}',
  'screen.ca.ringAsNow': '{what} {spine} (wie jetzt)',
  'screen.ca.ringNoteThen': '{what} {spine} · {note} · dann der Turm',
  'screen.ca.ringAsNowThen': '{what} {spine} (wie jetzt) · dann der Turm',
  'screen.commissar.onConfirm': '★ {change} Kommissar beim Bestätigen',
  'screen.oba.pending': '✸ {mission}: schlägt zu Beginn der AFPh ein',
  'screen.oba.drifted': '✸ {mission} Ziel · {distance} abgewichen',
  'screen.oba.onTarget': '✸ {mission} Ziel · im Ziel',
  'screen.lane.chip': '{fp} FP in {hex}',
  'screen.lane.chipsGaps': '{chips}; nichts in {gaps}',
  'screen.lane.placeHint': 'Fire Lane {lane} hier platzieren: {fp} (ASLRB A9.22)',
  'screen.lane.leftGlyph': 'L',
  'screen.lane.rightGlyph': 'R',
  'screen.lane.leftTag': 'LINKS',
  'screen.lane.rightTag': 'RECHTS',
  'screen.lane.leftHint': 'Die Hexfelder der linken Seite der Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.rightHint': 'Die Hexfelder der rechten Seite der Alternate Hex Grain (ASLRB A9.221)',
  'screen.lane.fieldOfFire': 'Feuerbereich von {mg} (A9.21)',
  'screen.latw.desperation': 'Backblast: 1 FP auf alle hier',
  'screen.rcl.backblastZone': 'Backblast-Zone: eigene Einheiten TI (C12.3)',
  'screen.moveBadge.bypass': '{badge} · BYPASS',
  'screen.moveBadge.assault': '{badge} · ASSAULT MOVEMENT',
  'screen.moveBadge.road': '{badge} +1 Straße',
  'screen.moveBadge.smokeTried': '{badge} · Smoke versucht',
  'screen.moveBadge.smokeTriedSome': '{badge} · Smoke versucht {tried}/{of}',
  'screen.ccWithdraw.tag': 'L{level}',
  'screen.ccWithdraw.tagCx': 'L{level} · CX',
  'screen.ccWithdraw.hint': 'Rückzug in Level {level} von {hex} (ASLRB A11.21)',
  'screen.ccWithdraw.hintCx': 'Rückzug in Level {level} von {hex} (sie wird CX) (ASLRB A11.21)',
  'screen.surrender.badge': 'Kapitulation · Rad: ablehnen',
  'screen.surrender.badgeMany': 'Kapitulationen · Rad: ablehnen',
  'screen.surrender.takePrisoner': 'gefangen nehmen · {room} US# Platz',
  'screen.surrender.noRoom': 'kein Platz',
  'screen.routMap.levelTag': 'L{level} · {mf} MF',
  'screen.routMap.levelHint': 'Level {level} von {hex} als Ziel bestimmen: {mf} MF (ASLRB A10.51)',
  'screen.routMap.interdiction': '⚠ Interdiction möglich',
  'screen.routMap.destination': 'Ziel',
  'screen.routMap.destinationLevel': 'Ziel · Level {level}',
  'screen.routMap.endViaMines': 'Fluchtziel · über Minenfeld (optional)',
  'screen.routMap.end': 'Fluchtziel',
  'screen.routMap.upTag': 'HOCH · L{level}',
  'screen.routMap.downTag': 'RUNTER · L{level}',
  'screen.routMap.downGround': 'RUNTER',
  'screen.routMap.up': 'Die Treppe von {hex} hinauf (ASLRB B23.4)',
  'screen.routMap.down': 'Die Treppe von {hex} hinunter (ASLRB B23.4)',
  'screen.routMap.upCrawl':
    'Die Treppe von {hex} hinauf (ASLRB B23.4): ein Low Crawl um eine Location (A10.52)',
  'screen.routMap.downCrawl':
    'Die Treppe von {hex} hinunter (ASLRB B23.4): ein Low Crawl um eine Location (A10.52)',
  'screen.smoke.wp': 'WP',
  'screen.smoke.smoke': 'Smoke',
  'screen.smoke.wpGlyph': 'W',
  'screen.smoke.smokeGlyph': 'S',
  'screen.smoke.plannedHint': '{unit} wirft {kind} nach {loc}: klicken, um den Wurf zurückzunehmen',
  'screen.smoke.throwerTag': '{unit} {kind} ≤ {need}',
  'screen.smoke.throwerNext':
    '{unit}: {kind}-Exponent {exponent}, dr ≤ {need}: wirft als Nächstes; klicke auf ein bernsteinfarbenes Hexfeld',
  'screen.smoke.throwerHint':
    '{unit}: {kind}-Exponent {exponent}, dr ≤ {need}: klicken, damit sie als Nächstes wirft',
  'screen.smoke.throwTag': 'WERFEN · {mf} MF',
  'screen.smoke.throwHint':
    'Gemeinsam werfen für {mf} MF des ganzen Stapels; der Verteidiger darf dann darauf feuern (ASLRB A4.2, A8.1). Esc nimmt den Plan zurück',
  'screen.smoke.noWpThrower': 'Keine Einheit im Stapel darf WP werfen',
  'screen.smoke.noSmokeThrower': 'Keine Einheit im Stapel darf Smoke werfen',
  'screen.smoke.wheelTitle': '{kind} von {unit} nach {hex}',
  'screen.smoke.intoLoc': '{kind} nach {loc} · {mf} MF',
  'screen.smoke.intoLocUp': '{kind} nach {loc} · {mf} MF · hinauf',
  'screen.smoke.places': 'dr ≤ {need} platziert sie',
  'screen.smoke.placesUp':
    'dr ≤ {need} platziert sie; dann bringt ein folgender dr von 1–3 sie dort hinauf, 4–6 in die eigene Location des Stapels (ASLRB A24.1)',
  'screen.smoke.reach':
    '{kind}-Granaten gehen nur in das eigene Hexfeld des Stapels oder das nächste (SK1 3.3)',
  'screen.dash.dashing': 'Dash → {hex}',
  'screen.dash.to': 'Dash nach {hex}',
  'screen.dash.clickRoad':
    'Klicke auf das Straßen-Hexfeld, um nach {hex} zu überqueren, auf eine nummerierte Ecke für Dash in Bypass oder auf ein anderes bernsteinfarbenes Hexfeld jenseits der Straße (ASLRB A4.63)',
  'screen.dash.clickAmber':
    'Klicke auf ein bernsteinfarbenes Hexfeld jenseits der Straße, um dorthin per Dash zu ziehen (ASLRB A4.63)',
  'screen.dash.bypassText':
    'Dash in Bypass von {road} entlang {along}, über die Straße, nach {to} · {mf} MF',
  'screen.dash.bypassTag': '{n} · Bypass {mf} MF',
  'screen.dash.bypassHint':
    '{text}. In der Straßen-Location an dieser Ecke: First Fire dort ist Area Fire (Case J für Ordnance), kein Hindernis-TEM (ASLRB A4.63, A4.34)',
  'screen.ovr.placeSmc':
    'Setze ihn in eines der bernsteinfarbenen Hexfelder: eine benachbarte Accessible Location ohne deine Einheiten, kein Minenfeld, Stacheldraht oder Open Ground, solange noch eine andere bleibt (ASLRB A4.151)',
  'screen.ovr.none': 'Dort kein Infanterie-OVR',
  'screen.hw.clickHelp':
    'Klicke auf ein feindliches Hexfeld für das Ziel, auf eines deiner Hexfelder, um seine Einheiten anzuhaken, oder auf einen HW-Direction-Spielstein für die Grain',
  'screen.hw.severalLocations':
    'Dort sind mehrere Locations: Wähle eine im Rad (Rechtsklick auf das Hexfeld)',
  'screen.hw.cancelDraft': 'Menschenwelle abbrechen',
  'screen.hw.cancelDraftHint': 'Entwurf verwerfen: Nichts wird erklärt',
  'screen.hw.openBy': '{label} ({leader})',
  'screen.banzai.clickHelp':
    'Klicke auf ein feindliches Hexfeld für das Ziel oder auf eines deiner Hexfelder, um seine Einheiten anzuhaken',
  'screen.dcWheel.title': 'DC auf {hex}',
  'screen.dcWheel.dmCa': '+{dm} CA',
  'screen.dcWheel.dmNca': '+{dm} NCA',
  'screen.dcWheel.pillbox': 'DC auf die Pillbox in {hex} ({dm}, {mf} MF)',
  'screen.dcWheel.pillboxHintCa':
    'Gegen die Pillbox platziert: Sie greift in der AFPh ihren Inhalt mit der CA-Defense-Modification an, und ein Original KIA (seine Zahl +2) mindestens eliminiert sie (ASLRB B30.31, B30.92)',
  'screen.dcWheel.pillboxHintNca':
    'Gegen die Pillbox platziert: Sie greift in der AFPh ihren Inhalt mit der NCA-Defense-Modification an, und ein Original KIA (seine Zahl +2) mindestens eliminiert sie (ASLRB B30.31, B30.92)',
  'screen.dcWheel.intoLoc': 'DC nach {loc}',
  'screen.dcWheel.onHill': 'DC auf {hex} (der Hügel)',
  'screen.dcWheel.onLoc': 'DC auf {hex} ({loc})',
  'screen.dcWheel.locHint':
    'Die DC in dieser Location platzieren: Sie greift in der Advancing Fire Phase alles dort an',
  'screen.dcWheel.onHexMf': 'DC auf {hex} · {mf} MF',
  'screen.dcWheel.placeHint':
    'Die DC in der Location platzieren: Sie greift in der Advancing Fire Phase alles dort an (30 FP)',
  'screen.dcWheel.placeHintFortified':
    'Die DC in der Location platzieren: Sie greift in der Advancing Fire Phase alles dort an (30 FP, das befestigte TEM)',
  'screen.dcWheel.breach': 'Breach {hex}/{from} · 1 MF',
  'screen.dcWheel.breachHintKnown':
    'Die DC an die Hexseite legen: In der AFPh durchbricht ein NMC oder besser sie, und derselbe DR greift die Einheiten drinnen als Area Fire an; danach darf Infanterie durch sie eintreten (ASLRB B23.9221)',
  'screen.dcWheel.breachHint':
    'Die DC an die Hexseite legen, ohne zu wissen, ob die Location befestigt ist: In der AFPh nimmt der DR das befestigte TEM; ein NMC oder besser durchbricht eine Fortified Location und zeigt sie, oder zeigt, dass sie nicht befestigt ist; derselbe DR greift die Einheiten drinnen als Area Fire an (ASLRB B23.9221)',
  'screen.moveWheel.into': 'Nach {hex}',
  'screen.moveWheel.bunker': 'Den Graben entlang in den Bunker ({mf} MF)',
  'screen.moveWheel.bunkerHint':
    'Als wäre der Bunker ein Graben: ein MF, kein FFNAM, FFMO oder Snap Shot (ASLRB B30.8, B27.54)',
  'screen.moveWheel.intoMf': 'Nach {hex} ({mf} MF)',
  'screen.moveWheel.groundHint': 'Auf den Boden des Hexfelds, außerhalb der Pillbox',
  'screen.moveWheel.minimumMoveHint':
    'Ein Hexfeld als ganze MPh, zu beliebigen Kosten; es zählt die vollen Kosten als verbraucht (ASLRB A4.134)',
  'screen.advance.into': 'Nach {hex} vorrücken',
  'screen.advance.onTop': 'Auf dem {name}',
  'screen.advance.beneath': 'Unter den {name} vorrücken',
  'screen.advance.beneathHint':
    'Sofort darunter, auch in einen vom Gegner gehaltenen: Die Kapazität gilt pro Seite (ASLRB B27.44, A4.7)',
  'screen.woodsEntry.noBog': 'kein Bog Check (ein Attrappenstapel)',
  'screen.woodsEntry.bog': 'Bog Check {drm} DRM',
  'screen.woodsEntry.half': 'Mit halben MP betreten ({mp} MP)',
  'screen.woodsEntry.halfHint': '{bog}; danach {left} MP übrig ({rule})',
  'screen.woodsEntry.all': 'Mit allen MP betreten ({mp} MP)',
  'screen.woodsEntry.allHint':
    '{bog}; verbraucht alle verbleibenden MP, und es darf trotzdem anhalten ({rule})',
  'screen.pushWheel.title': 'Nach {hex} schieben',
  'screen.pushWheel.push': 'Schieben {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.lowAmmo': 'Low Ammo auf {gun} legen, dann schieben {where}({mf} MF, DRM {drm})',
  'screen.pushWheel.road': 'entlang der Straße ',
  'screen.pushWheel.woods': 'in den Wald ',
  'screen.pushWheel.pushHint': 'Den Manhandling-DR für dieses Hexfeld machen.',
  'screen.pushWheel.lowAmmoHint':
    'Ein Low-Ammo-Spielstein kommt vor dem DR auf die Gun: -2 auf diesen und jeden späteren Manhandling-DR, und ihre B# wird zu einer X# mit einer neuen B# um eins niedriger (ASLRB C10.3, D3.71).',
  'screen.roadOrWoods.road': 'Entlang der Straße ({mf} MF)',
  'screen.roadOrWoods.orchardRoadHint':
    'Behält den Straßenbonus. Gegen Defensive First Fire: -1 FFMO von einem Schützen, dessen LOS in diesem Hexfeld auf der Straße bleibt ({rule} Orchard-Road)',
  'screen.roadOrWoods.orchard': 'In den Obstgarten ({mf} MF)',
  'screen.roadOrWoods.orchardHint':
    'Kein Open Ground: kein FFMO; verzichtet auf den Straßenbonus (SK4 1.1.1 Roads, ASLRB B3.43)',
  'screen.roadOrWoods.roadRoutHint':
    'Hier offen für Interdiction, außer der Gegner sieht das Hexfeld durch seine Bäume ({rule})',
  'screen.roadOrWoods.roadHint':
    'Behält den Straßenbonus. Gegen Defensive First Fire: kein Wald-TEM und -1 FFMO, außer der Schütze sieht das Hexfeld durch seine Bäume ({rule})',
  'screen.roadOrWoods.woods': 'In den Wald ({mf} MF)',
  'screen.roadOrWoods.woodsRoutHint': 'Hier nicht offen für Interdiction ({rule})',
  'screen.roadOrWoods.woodsHint':
    '+1 Wald-TEM gegen Defensive First Fire; verzichtet auf den Straßenbonus ({rule})',
  'screen.firstFire.wireExit':
    'Feindliche Einheiten haben in {where} ihren Stacheldraht-Ausgangs-dr gemacht: {drs} (ASLRB B26.4).',
  'screen.firstFire.mines':
    'Feindliche Einheiten, die sich in {where} bewegen, haben einen Minenfeldangriff überstanden {attacks}.',
  'screen.firstFire.mineLeaving': 'beim Verlassen von {hex}',
  'screen.firstFire.mineEntering': 'beim Betreten von {hex}',
  'screen.firstFire.minesJoin': ' und ',
  'screen.firstFire.roadblock':
    'Feindliche Einheiten überqueren die Straßensperre {roadblock} nach {where} (+1 MF; das +2 Mauer-TEM gegen einen Schützen ohne Wall Advantage darüber, ASLRB B29.3, B9.31).',
  'screen.firstFire.goingBeneath':
    'Feindliche Einheiten gehen in {where} unter den {name} (+2 TEM und dort kein FFMO, ASLRB B27.3, B27.42).',
  'screen.firstFire.climbingOut':
    'Feindliche Einheiten klettern in {where} aus dem {name} (oben kein TEM; FFMO in Open Ground, ASLRB B27.42).',
  'screen.firstFire.moving': 'Feindliche Einheiten bewegen sich in {where}.',
  'screen.firstFire.movingBeneath':
    'Feindliche Einheiten bewegen sich in {where} unter dem {name} (+2 TEM, kein FFMO).',
  'screen.firstFire.unitsMoving': {
    one: 'Gegner: {units} bewegt sich in {where}.',
    other: 'Gegner: {units} bewegen sich in {where}.',
  },
  'screen.firstFire.unitsMovingBeneath': {
    one: 'Gegner: {units} bewegt sich in {where} unter dem {name} (+2 TEM, kein FFMO).',
    other: 'Gegner: {units} bewegen sich in {where} unter dem {name} (+2 TEM, kein FFMO).',
  },
  'screen.firstFire.concealedUnits': {
    one: 'eine verdeckte Einheit',
    other: '{count} verdeckte Einheiten',
  },
  'screen.firstFire.hwOver':
    'Human-Wave-Impuls vorbei: Du darfst auf die HW-Einheiten in jeder Location feuern, in der sie stehen (ASLRB D14.32), eine nach der anderen: Ein verpflichtendes TPBF, wo sie deine Location betreten haben, kommt vor allen anderen (A8.312), der Rest in beliebiger Reihenfolge. Jetzt {hex}. Passe, wenn du hier fertig bist.',
  'screen.firstFire.hwOverOthers':
    'Human-Wave-Impuls vorbei: Du darfst auf die HW-Einheiten in jeder Location feuern, in der sie stehen (ASLRB D14.32), eine nach der anderen: Ein verpflichtendes TPBF, wo sie deine Location betreten haben, kommt vor allen anderen (A8.312), der Rest in beliebiger Reihenfolge. Jetzt {hex}; um zuerst auf {hexes} zu feuern, Rechtsklick auf dieses Hexfeld. Passe, wenn du hier fertig bist.',
  'screen.firstFire.banzaiOver':
    'Banzai-Impuls vorbei: Du darfst auf jede der Banzai-Einheiten feuern (SK4 8.1.8.6), ein Hexfeld nach dem anderen. Jetzt {hex}. Passe, wenn du hier fertig bist.',
  'screen.firstFire.banzaiOverOthers':
    'Banzai-Impuls vorbei: Du darfst auf jede der Banzai-Einheiten feuern (SK4 8.1.8.6), ein Hexfeld nach dem anderen. Jetzt {hex}; um zuerst auf {hexes} zu feuern, erkläre deine Schützen und mach einen Rechtsklick auf dieses Hexfeld. Passe, wenn du hier fertig bist.',
  'screen.firstFire.ending':
    'Feindliche Einheiten haben in {hex} mit verbleibender Bewegung angehalten: deine letzte Gelegenheit, dort auf sie zu feuern, bevor sich eine andere Einheit bewegt (SK1 3.3.1). Wähle deine Schützen (Umschalt-Klick auf Hexfelder, Einheiten anhaken), dann Rechtsklick auf den Stapel (oder darauf gedrückt halten): {fire} Oder passe.',
  'screen.firstFire.select':
    'Wähle deine Schützen (Umschalt-Klick auf Hexfelder, Einheiten anhaken), dann Rechtsklick auf den sich bewegenden Stapel (oder darauf gedrückt halten): {fire} Oder passe und lass sie weiterziehen.',
  'screen.firstFire.fire': 'Feuer!',
  'screen.firstFire.motionHint':
    'Oder ein Vehicle darf statt zu feuern Motion versuchen (SK4 3.3.2.1): dr ≤ der MP, die der Bewegende in seiner LOS verbraucht hat, versetzt es in Motion und lässt es seine Ausrichtung ändern.',
  'screen.firstFire.motionAttempt': 'Motion-Versuch: {vehicle} {arrow} dr ≤ {mp}',
  'screen.firstFire.rofChoice':
    '{weapons} behielt ROF: Feuere erneut (bleibt unmarkiert) oder gib die ROF auf, um stattdessen die Residual FP des Angriffs in {hex} zu hinterlassen (SK1 3.3.1). Passen behält sie.',
  'screen.list.and': '{list} und {last}',
  'screen.beneath.enter': '{hex} betreten',
  'screen.beneath.enterMf': '{hex} betreten ({mf} MF)',
  'screen.beneath.onTopHint': 'Auf dem {name}: First Fire und FFMO wie üblich',
  'screen.beneath.alongTrench': 'Den Graben entlang nach {hex} ({mf} MF)',
  'screen.beneath.goBeneath': 'Betreten und unter den {name} gehen ({mf} MF)',
  'screen.beneath.alongTrenchHint':
    'Verbundene Gräben: ein MF unabhängig vom Gelände, durchgehend darunter, kein FFNAM, FFMO oder Snap Shot (ASLRB B27.54)',
  'screen.beneath.goBeneathHint':
    'Ein einziger Verbrauch: kein First Fire dazwischen, +2 TEM und kein FFMO, sobald darunter; Residual FP und Snap Shots treffen auf dem Weg hinein trotzdem (ASLRB B27.4)',
  'screen.minefield.enter': '{hex} betreten (Minenfeldangriff)',
  'screen.minefield.enterMf': '{hex} betreten (Minenfeldangriff) · {cost} MF',
  'screen.minefield.enterMp': '{hex} betreten (Minenfeldangriff) · {cost} MP',
  'screen.minefield.enterHint':
    'Das Minenfeld greift den Stapel beim Betreten an und erneut beim Verlassen (ASLRB B28.41)',
  'screen.minefield.tb': 'Entlang des TB betreten (2× MF, kein Angriff, −1 auf First Fire)',
  'screen.minefield.tbCost':
    'Entlang des TB betreten (2× MF, kein Angriff, −1 auf First Fire) · {cost}',
  'screen.minefield.tbVehicle': 'Entlang des TB betreten (2× MP, kein Angriff)',
  'screen.minefield.tbVehicleCost': 'Entlang des TB betreten (2× MP, kein Angriff) · {cost}',
  'screen.minefield.tbHint':
    'Doppelte normale Kosten über eine Trail-Break-Hexseite, ohne Minenfeldangriff (ASLRB B28.61, B13.4212)',
  'screen.minefield.clear': 'Betreten und räumen (alle MF, TI, teilweiser TB)',
  'screen.minefield.notFromHere': 'Nicht von hier',
  'screen.minefield.tbToward': 'TB hinaus Richtung {hex}',
  'screen.minefield.tbTowardSide': 'TB hinaus Richtung Hexseite {side}',
  'screen.minefield.tbTowardHint': 'Wenn geräumt, ein Trail Break von der Hexseite {hex} zu dieser',
  'screen.minefield.clearHint':
    'Ohne Angriff: alle MF beim Betreten verbraucht, TI; ein Final DR ≤ 2 am Ende der CCPh legt den TB (ASLRB B24.74)',
  'screen.routWheel.into': 'Nach {hex} fliehen',
  'screen.routWheel.groundHint':
    'Auf den Boden des Hexfelds, außerhalb der Pillbox: offen für Interdiction, wie sein Gelände es bestimmt',
  'screen.routWheel.beneath': 'Unter den {name} fliehen (+{mf} MF)',
  'screen.routWheel.beneathHint':
    'Die zusätzlichen MF beim Betreten bezahlt: keine Interdiction in diesem Hexfeld (ASLRB B27.41)',
  'screen.routWheel.pillbox': 'In die Pillbox fliehen (+{mf} MF, hier keine Interdiction)',
  'screen.routWheel.pillboxHint':
    'Ein Gebäude für die Flucht: Hexfeld und Pillbox in einem Verbrauch, daher keine Interdiction in diesem Hexfeld; ihre MF zählen nicht für das nächste Gebäude (ASLRB B30.5, B30.41, A10.531)',
  'screen.routWheel.onTopHint':
    'Durch das Hexfeld auf dem {name}: offen für Interdiction, wie sein Gelände es bestimmt',
  'screen.routWheel.intoLoc': 'Nach {loc} fliehen',
  'screen.routWheel.connectionHint':
    'Ihre einzige Aktion in dieser Phase: Die Flucht endet dort (S70 SSR 2)',
  'screen.routWheel.caveHint': 'In die Höhlen-Location (S70 SSR 2)',
  'screen.routWheel.outOfPillbox': 'Aus der Pillbox fliehen · 1 MF',
  'screen.routWheel.intoPillbox': 'In die Pillbox fliehen · 1 MF',
  'screen.routWheel.outOfPillboxHint': 'Auf den Boden des Hexfelds, dann weiter (ASLRB B30.4)',
  'screen.routWheel.intoPillboxHint':
    'Ein Gebäude für Flucht und Sammeln: Eine gebrochene Einheit darin muss nie fliehen (ASLRB B30.5)',
  'screen.routWheel.stairsUp': 'Die Treppe hinauf zu Level {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDown': 'Die Treppe hinunter zu Level {level} · {mf} MF (B23.4)',
  'screen.routWheel.stairsDownGround': 'Die Treppe hinunter · {mf} MF (B23.4)',
  'screen.routWheel.stairsHint':
    'Ein Fluchtschritt in eine andere Location dieses Hexfelds (ASLRB A10.51: Flucht erfolgt nach Location; B23.4: die Treppe)',
  'screen.routWheel.stopHere': 'Hier anhalten',
  'screen.routWheel.stopHereHint': 'Die Flucht in diesem Gebäude- oder Wald-Hexfeld beenden',
  'screen.routWheel.endHere': 'Flucht hier beenden',
  'screen.routWheel.endHereHint':
    'Durch das Minenfeld zum HS reduziert: Sie darf ihre Flucht fortsetzen oder hier beenden (ASLRB B28.413)',
  'screen.routWheel.wire': 'Stacheldraht-Ausgangs-dr (unter den Stacheldraht gelangen)',
  'screen.routWheel.wireHint':
    'Ein Würfel: so viele Flucht-MF, um darunter zu gelangen; über den verbleibenden MF bleibt sie oben hängen (ASLRB B26.41)',
  'screen.routWheel.intoHint': 'Die Flucht geht in dieses Hexfeld weiter',
  'screen.routWheel.routOn': 'Weiter fliehen… klicke auf ein bernsteinfarbenes Hexfeld',
  'screen.routWheel.notReachedEnds':
    'Sie hat kein Gebäude- oder Wald-Hexfeld erreicht, in dem sie enden darf ({ends}, markiert mit FLUCHTZIEL): Die bernsteinfarbenen Hexfelder zeigen, wohin sie als Nächstes darf',
  'screen.routWheel.notReached':
    'Sie hat kein Gebäude- oder Wald-Hexfeld erreicht, in dem sie enden darf (markiert mit FLUCHTZIEL): Die bernsteinfarbenen Hexfelder zeigen, wohin sie als Nächstes darf',
  'screen.routWheel.rout': '{unit} fliehen lassen',
  'screen.routWheel.stay': 'Hier bleiben',
  'screen.routWheel.mustRout': 'Muss fliehen: {reason}',
  'screen.routWheel.inPillbox':
    'Muss nicht fliehen: in einer Pillbox (ASLRB B30.5); sie kann trotzdem DM werden',
  'screen.routWheel.noRout': 'Flieht nicht',
  'screen.routWheel.noHex': 'Kein Hexfeld zum Fliehen',
  'screen.routWheel.noHexHint': 'In dieser Phase keine zulässige Flucht',
  'screen.routWheel.alone': 'Allein fliehen… klicke auf ein Hexfeld',
  'screen.routWheel.clickHex': 'Fliehen… klicke auf ein Hexfeld',
  'screen.routWheel.clickHexHint':
    'Wähle sie aus; die bernsteinfarbenen Hexfelder zeigen, wohin sie darf, klicke auf eines',
  'screen.routWheel.withLeader': 'Mit {leader} fliehen… klicke auf ein Hexfeld',
  'screen.routWheel.withLeaderHint':
    'Der Leader flieht mit: Sein DRM hilft beim Interdiction-MC, aber er stirbt, wenn dieser misslingt',
  'screen.routWheel.withLeaderWoundedHint':
    'Der Leader flieht mit: Sein DRM hilft beim Interdiction-MC, aber er stirbt, wenn dieser misslingt; er ist verwundet, also fliehen beide nur so weit, wie seine drei MF reichen (SK1 3.6)',
  'screen.routWheel.withLeaderShortHint':
    'Der Leader flieht mit: Sein DRM hilft beim Interdiction-MC, aber er stirbt, wenn dieser misslingt; seine SW (oder eine Verwundung) kosten ihn MF, und beide fliehen nur so weit, wie seine MF reichen (ASLRB A10.711, A4.42, A17.2)',
  'screen.routWheel.withLeaderBarred': 'Mit {leader} fliehen',
  'screen.routWheel.mustRoutUnit': '{unit} (muss fliehen)',
  'screen.routWheel.cannotRout': 'Kann nicht fliehen: {why}',
  'screen.routWheel.mayRout': 'Darf fliehen oder bleiben',
  'screen.routWheel.lowCrawl': 'Low Crawl',
  'screen.routWheel.lowCrawlHint': 'Klicken-zum-Fliehen verwendet Low Crawl',
  'screen.routWheel.select': 'Zum Fliehen wählen',
  'screen.routWheel.selectHint':
    'Wähle die erste gebrochene Einheit hier und einen Leader, der mitgeht (SK1 3.6: Einheiten fliehen einzeln)',
  'screen.loc.cave': 'die Höhle in {hex}',
  'screen.loc.connection': 'die Connection Location',
  'screen.loc.pillbox': 'die Pillbox',
  'screen.loc.level': 'Level {level}',
  'screen.loc.outsidePillbox': 'außerhalb der Pillbox',
  'screen.loc.ground': 'den Boden',
  'screen.preview.hint': 'Zuerst FP, Spalte und DRM in der Leiste zeigen',
  'screen.preview.attack': 'Angriffsvorschau',
  'screen.preview.attackAt': 'Angriffsvorschau · {label}',
  'screen.preview.pillbox': 'Pillbox',
  'screen.preview.pillboxUnknown': 'Pillbox (Inhalt unbekannt)',
  'screen.preview.pillboxNames': 'Pillbox: {names}',
  'screen.preview.outsideNames': 'Außerhalb der Pillbox: {names}',
  'screen.preview.locNames': '{loc}: {names}',
  'screen.preview.pillboxOnly': 'Betrifft nur die Pillbox (ASLRB B30.34). {hint}',
  'screen.preview.outsideOnly':
    'Betrifft nur Einheiten außerhalb der Pillbox (ASLRB B30.34). {hint}',
  'screen.preview.sprayLoc': '{hex}: {fp} FP → Spalte {column} · DRM {drm}',
  'screen.preview.headline': '{fp} FP → Spalte {column} · DRM {drm}',
  'screen.preview.residualOnly': 'keine sich bewegende Einheit hier: nur Residual FP (A9.52)',
  'screen.connection.moveThese': 'Diese {n} hinausbewegen…',
  'screen.connection.moveUnit': '{unit} hinausbewegen…',
  'screen.connection.into': 'Nach {loc} · alle MF',
  'screen.connection.intoHint': 'Sie tauchen verdeckt auf (S70 SSR 2)',
  'screen.connection.advance': 'Nach {loc} vorrücken',
  'screen.connection.rout': '{unit} nach {loc} fliehen lassen',
  'screen.connection.setUpHere': '{unit} hier aufstellen',
  'screen.connection.setUpGroup': '{n} Einheiten hier aufstellen',
  'screen.move.end': 'Bewegung beenden',
  'screen.move.cancel': 'Bewegung abbrechen',
  'screen.move.cancelHint':
    'Noch keine MF verbraucht: Sie dürfen sich später in dieser Phase noch bewegen',
  'screen.scenarioChoice.fallback': 'Szenario-Entscheidung',
  'screen.scenarioChoice.resolveFirst': 'Zuerst {rule} abhandeln',
  'screen.scenarioChoice.resolveHint':
    'Wähle „dr würfeln“ oder „Nicht in diesem Zug“ in der Befehlsleiste, bevor du die Phase fortsetzt.',
  'screen.wheel.selectStack': 'Stapel wählen',
  'screen.wheel.selectStackHint': 'Jede Einheit hier wählen',
  'screen.gun.turnAndFire': 'Turm drehen und auf dieses Hexfeld feuern',
  'screen.gun.fireHere': 'Auf dieses Hexfeld feuern',
  'screen.gun.turnAndFireHint':
    'Das Ziel liegt außerhalb des Turm-Schussfelds: Der Turm dreht sich zuerst (To-Hit-DRM)',
  'screen.gun.fireHereHint': 'To Hit gegen dieses Hexfeld würfeln',
  'screen.gun.preview': 'Schussvorschau',
  'screen.gun.previewHint': 'Zuerst To-Hit-Zahl und DRM in der Leiste zeigen',
  'screen.gun.cancel': 'Schuss abbrechen',
  'screen.bff.fireMgs': 'MGs auf dieses Hexfeld feuern',
  'screen.bff.fireMgsHint':
    'Halbe FP in der MPh, ein Viertel solange nicht angehalten; jedes MG, dessen Schussfeld das Ziel verfehlt, bleibt stumm (SK4 3.3.2.2, 7.8)',
  'screen.bff.cancel': 'MG-Feuer abbrechen',
  'screen.bff.group': 'Bounding First Fire…',
  'screen.bff.groupHint':
    'Feuern während der Bewegung: die MA mit +{from} bis +{to} je nach in LOS des Ziels verbrauchten MP (zuerst anhalten, sonst zählt der niedrigere Würfel doppelt); die MGs mit halben FP, ein Viertel solange nicht angehalten',
  'screen.bff.mgsHint':
    'Halbe FP in der MPh (ein Viertel solange nicht angehalten); dann klicke auf das Ziel-Hexfeld. Das Feuern der MGs verwirkt die Advancing Fire Phase.',
  'screen.bff.mgsHintMany':
    'Halbe FP in der MPh (ein Viertel solange nicht angehalten); dann klicke auf das Ziel-Hexfeld. Das Feuern der MGs verwirkt die Advancing Fire Phase. Jedes MG, dessen Schussfeld das Ziel verfehlt, bleibt stumm.',
  'screen.bff.mgs': 'MGs ({mgs})…',
  'screen.bff.mgOnly': 'Nur {mg}…',
  'screen.setupLevel.cave': 'In der Höhle aufstellen',
  'screen.setupLevel.pillbox': {
    one: 'In der Pillbox aufstellen (Platz für {count} Squad)',
    other: 'In der Pillbox aufstellen (Platz für {count} Squads)',
  },
  'screen.setupLevel.level': 'Auf Level {level} aufstellen',
  'screen.setupLevel.hill': 'Auf dem Hügel aufstellen',
  'screen.setupLevel.outsidePillbox': 'Außerhalb der Pillbox aufstellen',
  'screen.setupLevel.ground': 'Am Boden aufstellen',
  'screen.setupLevel.hint':
    '{who} {where}; hake Einheiten in der Stapelkarte an, um nur einige zu verschieben',
  'screen.setupLevel.pickedHint': '{who} {where}. Nur dieses Hexfeld ändert sich. Danach ist kein Spielstein mehr ausgewählt.',
  'screen.setupLevel.theseUnits': 'Diese {n} Einheiten',
  'screen.setupLevel.inCave':
    'in der Höhlen-Location, unter dem Höhlen-Spielstein (+2 TEM; S70 SSR 2)',
  'screen.setupLevel.inPillbox': 'in der Pillbox, einer eigenen Location (ASLRB B30.1, B30.111)',
  'screen.setup.concealLevel': '{label}: Level {level}',
  'screen.setup.concealGround': '{label}: Bodenebene',
  'screen.setupLevel.onLevel': 'auf Level {level} des Gebäudes (Level-Spielstein, ASLRB B23.421)',
  'screen.setupLevel.onGround': 'auf Bodenebene',
  'screen.setupHide.ssr': 'SSR',
  'screen.setupHide.fieldPhone': 'ASLRB C1.23: ein Feldtelefon und sein Observer',
  'screen.setupHide.showUnit':
    '{unit} und ihre Waffen zeigen: Versteckte Einheiten werden auf die Karte gesetzt, wenn sie feuern oder sich bewegen oder eine feindliche Einheit das Hexfeld betritt oder zu betreten versucht ({rule})',
  'screen.setupHide.hideUnit':
    '{unit} und ihre Waffen verstecken: Versteckte Einheiten werden auf die Karte gesetzt, wenn sie feuern oder sich bewegen oder eine feindliche Einheit das Hexfeld betritt oder zu betreten versucht ({rule})',
  'screen.setupHide.showStack':
    'Diesen Stapel und seine Waffen zeigen: Versteckte Einheiten werden auf die Karte gesetzt, wenn sie feuern oder sich bewegen oder eine feindliche Einheit das Hexfeld betritt oder zu betreten versucht ({rule})',
  'screen.setupHide.hideStack':
    'Diesen Stapel und seine Waffen verstecken: Versteckte Einheiten werden auf die Karte gesetzt, wenn sie feuern oder sich bewegen oder eine feindliche Einheit das Hexfeld betritt oder zu betreten versucht ({rule})',
  'screen.setupHide.gunHip':
    '{hint}; eine Gun versteckt sich per HIP mit ihrer Crew (SK4 6.4), ohne das Kontingent zu belasten',
  'screen.setupHide.gunHipFull':
    '{hint}; eine Emplaced Gun versteckt sich per HIP mit ihrer bemannenden Crew (ASLRB A12.34), ohne das Kontingent zu belasten',
  'screen.setupHide.quota': {
    one: '{hint}; bisher {se} von {count} Squad-Äquivalent versteckt',
    other: '{hint}; bisher {se} von {count} Squad-Äquivalenten versteckt',
  },
  'screen.fortSetup.inTheOpen': '{name}: offen aufstellen',
  'screen.fortSetup.hidden': '{name}: versteckt aufstellen',
  'screen.fortSetup.knownMinesHint':
    'Ein Known- oder Attrappen-Minenfeld wird auf den Spielplan gelegt (ASLRB B28.45, B28.47)',
  'screen.fortSetup.minesHint':
    'Ein Minenfeld wird notiert und liegt nie auf dem Spielplan, bis es angreift (ASLRB B28.1)',
  'screen.fortSetup.inTheOpenHint': 'Für alle sichtbar auf den Spielplan legen',
  'screen.fortSetup.hiddenHint':
    'Versteckt, bis eine feindliche Einheit in Good Order innerhalb von 16 Hexfeldern LOS dazu hat (auf jede Entfernung außerhalb von Concealment Terrain), eine Einheit darin ihre Verdeckung verliert oder sein TEM beansprucht wird (ASLRB A12.33)',
  'screen.fortSetup.roadblockSide': 'Straßensperre: Hexseite wählen…',
  'screen.fortSetup.roadblockSideHint':
    'Die Straßen-Hexseite, die sie versperrt: Wähle eine auf der Karte (ASLRB B29.1)',
  'screen.fortSetup.pillboxFace': 'Pillbox: ausrichten nach…',
  'screen.fortSetup.pillboxFaceHint':
    'Schussfeld: {arc} · wähle eine Hexecke auf der Karte (ASLRB B30.1)',
  'screen.fortSetup.pillboxFaceHintNone':
    'Schussfeld: noch keines · wähle eine Hexecke auf der Karte (ASLRB B30.1)',
  'screen.fortSetup.takeBack': '{name} zurücknehmen',
  'screen.fortSetup.takeBackHint': 'Zurück in die Ablage',
  'screen.setupBeneath.onTopWire': 'Auf dem Stacheldraht aufstellen',
  'screen.setupBeneath.onTop': 'Auf dem {name} aufstellen',
  'screen.setupBeneath.beneathWire': 'Unter dem Stacheldraht aufstellen',
  'screen.setupBeneath.inFoxhole': {
    one: 'Im Schützenloch aufstellen (Platz für {count} Squad)',
    other: 'Im Schützenloch aufstellen (Platz für {count} Squads)',
  },
  'screen.setupBeneath.beneath': 'Unter dem {name} aufstellen',
  'screen.setupBeneath.whereOnTopWire': 'auf dem Spielstein, außerhalb davon (ASLRB B26.4)',
  'screen.setupBeneath.whereBeneathWire': 'unter dem Stacheldraht (ASLRB B26.4)',
  'screen.setupBeneath.whereOnTopFoxhole':
    'auf dem Spielstein, außerhalb davon (ASLRB B27.1, B27.12)',
  'screen.setupBeneath.whereInFoxhole': {
    one: 'im Schützenloch (Platz für {count} Squad) (ASLRB B27.1, B27.12)',
    other: 'im Schützenloch (Platz für {count} Squads) (ASLRB B27.1, B27.12)',
  },
  'screen.setupBeneath.whereOnTopTrench': 'auf dem Spielstein, außerhalb davon (ASLRB B27.51)',
  'screen.setupBeneath.whereBeneath': 'unter dem {name} (ASLRB B27.51)',
  'screen.setupBeneath.vehicleOnTop': '{vehicle}: auf dem {name}',
  'screen.setupBeneath.vehicleBeneath': '{vehicle}: unter dem {name}',
  'screen.setupBeneath.vehicleOnTopHint':
    'Wieder oben: Es darf sich bewegen, aber ein Kettenfahrzeug macht beim Ändern des VCA in einem Graben-Hexfeld einen Bog Check (ASLRB B27.55)',
  'screen.setupBeneath.vehicleBeneathHint':
    'Unter dem {name}: Hull Down, bewegt sich nie (keine Start-MP, VCA-Änderung oder Motion), außerhalb seiner Infanteriekapazität (ASLRB B27.51, B27.52)',
  'screen.dummy.add': 'Ein Attrappen-"?" hinzufügen ({left} von {total} "?" übrig)',
  'screen.dummy.addStack':
    'Einen Attrappenstapel hinzufügen (2 "?") ({left} von {total} "?" übrig)',
  'screen.dummy.notTerrain':
    'Kein auf der Terrain Chart rot aufgeführtes Gelände: Dort darf kein OB-"?" platziert werden (ASLRB A12.12)',
  'screen.dummy.outside': '{why} (ASLRB A2.9)',
  'screen.dummy.big58Here':
    'Hier liegt ein ⅝"-Attrappenstapel: Er nimmt kein ½"-"?" auf (ASLRB A12.11)',
  'screen.dummy.notEnoughOb': 'Nicht genug "?" übrig: Die OB gibt {total}',
  'screen.dummy.notEnoughObStack':
    'Nicht genug "?" übrig: Die OB gibt {total}, und ein Attrappenstapel braucht zwei (A12.1 Fußnote 18)',
  'screen.dummy.addHint':
    'Ein "?" ohne etwas darunter: Es bewegt sich, als trüge es eine echte Einheit, bis der Gegner es aufdeckt (ASLRB A12.11)',
  'screen.dummy.takeBack': 'Ein Attrappen-"?" zurücknehmen',
  'screen.dummy.loneBack':
    'Ein einzelnes "?" darf nicht allein stehen: Beide gehen zurück (A12.1 Fußnote 18)',
  'screen.dummy.oneBackTray': 'Ein "?" zurück in die Ablage',
  'screen.dummy.oneBack': 'Ein "?" zurück',
  'screen.dummy.notEnoughEntering':
    'Nicht genug "?" übrig: Die eintretenden Kräfte bringen {total}',
  'screen.dummy.notEnoughEnteringStack':
    'Nicht genug "?" übrig: Die eintretenden Kräfte bringen {total}, und ein Attrappenstapel braucht zwei (A12.1 Fußnote 18)',
  'screen.dummy.addEnteringHint':
    'Ein OB-"?" ohne etwas darunter, das nur in diesem Zug mit diesen Verstärkungen eintritt (ASLRB A12.11)',
  'screen.dummy.big58Alone':
    'Ein ⅝"-Attrappenstapel nimmt kein anderes "?" und keine Einheit unter sich in seiner Location auf (ASLRB A12.11)',
  'screen.dummy.add58Vehicle':
    'Einen ⅝"-Attrappenstapel (2 "?") als Vehicle hinzufügen ({left} von {total} "?" übrig)',
  'screen.dummy.add58VehicleHint':
    'Zwei ⅝"-"?" ohne etwas darunter, die ein Vehicle vorgeben; tritt nur in diesem Zug mit diesen Verstärkungen ein (ASLRB A12.11, A12.2)',
  'screen.dummy.add58': 'Ein ⅝"-"?" zum Attrappenstapel hinzufügen',
  'screen.dummy.noneLeftEntering': 'Kein "?" übrig: Die eintretenden Kräfte bringen {total}',
  'screen.dummy.add58Hint': 'Ein weiteres ⅝"-"?" auf den Stapel (ASLRB A12.11)',
  'screen.dummy.takeBack58': 'Ein ⅝"-"?" zurücknehmen',
  'screen.dummy.oneBack58': 'Ein ⅝"-"?" zurück',
  'screen.vehicleSetup.faceVehicle': '{vehicle} ausrichten nach…',
  'screen.vehicleSetup.face': 'Ausrichten nach…',
  'screen.vehicleSetup.vcaHint': 'Vehicle-Schussfeld: {spine} · wähle eine Hexecke auf der Karte',
  'screen.vehicleSetup.tcaHint': 'Turm-Schussfeld: {spine} · wähle eine Hexecke auf der Karte',
  'screen.vehicleSetup.ceHint':
    'CE: Die Crew sieht und feuert besser (kein +1 BU To Hit, Straßenrate ½ MP), kann aber getroffen werden (+2 DRM); BU: sicher vor Feuer, außer wie das AFV selbst (SK4 7.7)',
  'screen.vehicleSetup.notDugIn': 'nicht eingegraben',
  'screen.vehicleSetup.digIn': 'Eingraben',
  'screen.vehicleSetup.digInHint':
    'Ein eingegrabenes AFV bewegt sich nie aus seinem Aufstellungs-Hexfeld und ändert nie seinen VCA; +{drm} To Hit gegen es, und jeder Wannentreffer ist ein Fehlschuss ({rule})',
  'screen.vehicleMove.smokeMortarHere': 'Smoke Mortar hierher (sM{n})',
  'screen.vehicleMove.smokeMortarHereHint':
    'DR ≤ {n} (+1 BU, +2 solange nicht angehalten, plus jede Hindrance auf dem Weg) legt verteilten Smoke (+2) hierher für 1 MP; ein Fehlschlag kostet nichts ({rule})',
  'screen.vehicleMove.moveWaiter': '{vehicle} bewegen',
  'screen.vehicleMove.stillMoving': {
    one: '{mover} bewegt sich noch: Beende zuerst diese Bewegung',
    other: '{mover} bewegen sich noch: Beende zuerst diese Bewegung',
  },
  'screen.vehicleMove.endMovers': 'Bewegung von {mover} beenden',
  'screen.vehicleMove.endMoversHint':
    '{mover} beendet die Bewegung; danach kann sich dieses Vehicle bewegen',
  'screen.vehicleMove.endMoversDelayHint':
    '{mover} verbraucht die übrigen MP hier als Delay und beendet die Bewegung; danach kann sich dieses Vehicle bewegen',
  'screen.vehicleMove.movesAs': 'Bewegt sich als …',
  'screen.vehicleMove.movesAsHint':
    'Ein 5/8"-Attrappenstapel, der ein Vehicle vorgibt, fährt als ein noch im Spiel befindlicher Vehicle-Typ deiner Seite (ASLRB A12.11)',
  'screen.vehicleMove.start': 'Starten (1 MP)',
  'screen.vehicleMove.startAgain': 'Erneut starten (1 MP)',
  'screen.vehicleMove.carryOn': 'weiterfahren (in Motion)',
  'screen.vehicleMove.startLower': 'starten (1 MP)',
  'screen.vehicleMove.bogHint':
    'Ein Versuch, Bog zu beseitigen: farbiger Würfel × weißer Würfel MP zum Starten; farbiger Würfel 5 Mired, 6 Immobilized (SK4 7.6)',
  'screen.vehicleMove.redMpHint':
    'Rote MP: ein Mechanical-Reliability-DR bei jedem Start (SK4 3.3.2)',
  'screen.vehicleMove.startHint':
    'Dann klicke auf ein grünes Hexfeld voraus; drehe die Wanne, um anderswohin zu fahren',
  'screen.vehicleMove.stayPut': 'stehen bleiben (keine Start-MP)',
  'screen.towing.withSmc': ' (mit {units})',
  'screen.towing.limber': '{gun} aufprotzen',
  'screen.towing.limberHint':
    'Ihre Crew protzt sie zum Schleppen auf (ASLRB C10.2): Keine von beiden darf für den Rest des Spielerzugs feuern; dann wähle ihr Schussfeld auf der Karte (die aktuelle Hexecke behält es)',
  'screen.towing.unlimber': '{gun} abprotzen',
  'screen.towing.unlimberHint':
    'Ihre Crew protzt sie ab, um wieder normal zu feuern (ASLRB C10.2): Keine von beiden darf für den Rest des Spielerzugs feuern; dann wähle ihr Schussfeld auf der Karte',
  'screen.towing.hook': '{gun} anhängen',
  'screen.towing.hookLoad': '{gun} anhängen und ihre Crew laden',
  'screen.towing.hookHint':
    'Die Hälfte der MP des Vehicle, zwei Drittel bei eingekreister M# (ASLRB C10.11); erfolgt nach Defensive First Fire, wenn die Crew noch nicht pinned und in Good Order ist; Gun, Crew und Vehicle sind dann TI. Wähle das Schussfeld der Gun auf der Karte',
  'screen.towing.unhook': '{gun} abhängen',
  'screen.towing.unhookHint':
    'Die Hälfte der MP des Vehicle, zwei Drittel bei eingekreister M# (ASLRB C10.12): Eine Crew oder ein HS an Bord steigt mit der Gun aus, die TI ist und in diesem Spielerzug nicht geschoben werden darf. Wähle ihr Schussfeld auf der Karte',
  'screen.towing.abandon': '{vehicle} verlassen',
  'screen.towing.abandonHint':
    'Die Inherent Crew steigt in Good Order aus, und das Vehicle ist Abandoned (ASLRB D5.41); seine Passengers steigen darunter aus',
  'screen.towing.abandonUnhook': 'Verlassen und {gun} abhängen',
  'screen.towing.abandonUnhookHint':
    'Die Crew steigt aus und hängt dabei die geschleppte Gun ab (ASLRB D5.41, C10.12); wähle das Schussfeld der Gun auf der Karte',
  'screen.towing.portee': '{gun} en portee auf {vehicle} laden',
  'screen.towing.porteeHint':
    'Die Crew verbraucht ihre ganze MPh (ASLRB C10.51); ist sie noch nicht pinned und in Good Order, kommt die Gun mit Ausrichtung nach vorne in das Vehicle, und Crew und Vehicle sind TI',
  'screen.towing.porteeRear': '{gun} en portee auf {vehicle} laden, nach hinten ausgerichtet',
  'screen.towing.porteeRearHint':
    'Wie Laden en portee, mit der Gun zum Heck des Vehicle ausgerichtet (ASLRB C10.53)',
  'screen.towing.unportee': '{gun} von {vehicle} abladen',
  'screen.towing.unporteeHint':
    'Die Crew verbraucht ihre ganze MPh (ASLRB C10.51), um die Gun neben dem Vehicle abzusetzen',
  'screen.towing.reenter': '{vehicle} als dessen Crew besteigen',
  'screen.towing.reenterHint':
    'Die Crew verbraucht ihre ganze MPh und wird zur Inherent Crew des Vehicle (ASLRB D5.42); das Vehicle darf sich im nächsten Spielerzug bewegen',
  'screen.towing.reenterHook': '{vehicle} besteigen und {gun} anhängen',
  'screen.towing.reenterHookHint':
    'Wie das Besteigen, und zusätzlich die Gun anhängen (ASLRB D5.42, C10.11); wähle das Schussfeld der Gun auf der Karte',
  'screen.passengers.board': '{vehicle} besteigen',
  'screen.passengers.boardHint':
    'Ein MF zum Einsteigen (ASLRB D6.4): Sie sind an Bord, sobald die Bewegung endet, wenn noch nicht pinned und in Good Order; das Vehicle behält ein Viertel seiner MP für jedes MF, das sie übrig haben',
  'screen.passengers.unload': 'Passengers abladen',
  'screen.passengers.unloadHint':
    '{units} unter dem Vehicle abladen (ASLRB D6.5): ein Viertel seiner MP; sie dürfen mit dem Rest von vier MF weiterziehen, bevor sich eine andere Einheit bewegt',
  'screen.passengers.routBeneath': '{unit} unter das Vehicle fliehen lassen',
  'screen.passengers.routBeneathHint':
    'Ein gebrochener Passenger darf an Bord bleiben, frei von Fluchtpflichten, oder unter sein angehaltenes Vehicle fliehen, was seine ganze Flucht verbraucht (ASLRB D6.1, D5.311)',
  'screen.vehicleMove.stayPutHint':
    'Die MPh angehalten am Standort beginnen: Delay, Turm richten, Bounding First Fire feuern oder den Nebelwerfer nutzen, dann starten (1 MP) oder die Bewegung beenden (ASLRB D3.3; SK4 3.3.2.2)',
  'screen.vehicleMove.stayPutHintAsl':
    'Die MPh gestoppt an Ort und Stelle beginnen: Delay, den Turm drehen, Bounding First Fire feuern oder den Smoke Dispenser einsetzen, dann losfahren (1 MP) oder die Bewegung beenden (ASLRB D3.3)',
  'screen.vehicleMove.wreck': 'auf Wrack drehen',
  'screen.vehicleMove.wreckHint':
    'Nur ein Vehicle pro Seite darf die MPh in einem Hexfeld beenden: Bewege eines weiter oder mache eines zum Wrack (SK4 3.3.2)',
  'screen.vehicleMove.enterAll': 'Mit allen MP betreten ({mp} MP)',
  'screen.vehicleMove.enterAllHint':
    'Alle verbleibenden MP zum Betreten dieses Hexfelds ohne Anhalten verbrauchen, damit das Vehicle seine Bewegung in Motion beenden kann ({rule})',
  'screen.vehicleMove.stopFree': 'Anhalten (frei)',
  'screen.vehicleMove.stop': 'Anhalten (1 MP)',
  'screen.vehicleMove.stopHint':
    'Ein angehaltenes Vehicle darf Delay nutzen und startet für 1 MP erneut',
  'screen.vehicleMove.delayHint':
    'MP im Stand verbrauchen: eine Defensive-First-Fire-Gelegenheit für das ganze Delay; die MP zählen für den Bounding-First-Fire-DRM (SK4 3.3.2.2). S verzögert 1 MP; die Seitenleiste nimmt jede Anzahl.',
  'screen.vehicleMove.delay': 'Delay…',
  'screen.vehicleMove.delayMp': '{n} MP',
  'screen.vehicleMove.delayMpHint': 'Hier {n} MP Delay ({left} übrig)',
  'screen.vehicleMove.delayAll': 'Alle {n} MP',
  'screen.vehicleMove.delayAllHint': 'Die restlichen MP hier als Delay; dann die Bewegung beenden',
  'screen.vehicleMove.hullNote': '1 MP pro Hexecke (2 und ein Bog Check in Wald oder Gebäude)',
  'screen.vehicleMove.turretNote': 'frei bei jedem MP-Verbrauch',
  'screen.vehicleMove.vcaHint': 'VCA: {spine} · wähle eine Hexecke auf der Karte',
  'screen.vehicleMove.tcaHint': 'TCA: {spine} · wähle eine Hexecke auf der Karte',
  'screen.vehicleMove.smokeMortar': 'Smoke Mortar (sM{n})',
  'screen.vehicleMove.smokeMortarHint':
    'Rechtsklick auf ein Hexfeld 1 bis 3 Hexfelder entfernt, in LOS und Turm-Schussfeld des AFV, und wähle "Smoke Mortar hierher" ({rule})',
  'screen.vehicleMove.smokeDispenser': 'Nebelwerfer ({kind}{n})',
  'screen.vehicleMove.smokeDispenserHint':
    'DR ≤ {n} (+1 BU) legt verteilten Smoke (+2) in dieses Hexfeld für 1 MP; ein Fehlschlag kostet nichts ({rule})',
  'screen.vehicleMove.exit': 'Karte verlassen',
  'screen.vehicleMove.exitHint': 'Die Karte verlassen',
  'screen.vehicleMove.exitMp': 'Karte verlassen · {mp} MP',
  'screen.vehicleMove.exitEdgeHint':
    'Die Karte über diesen Rand verlassen (auch: auf das Hexfeld dahinter klicken)',
  'screen.vehicleMove.endStopped': 'Bewegung beenden (angehalten)',
  'screen.vehicleMove.endInMotion': 'Bewegung beenden (in Motion)',
  'screen.vehicleMove.endStoppedHint': 'Übrige MP werden hier als Delay verbraucht',
  'screen.vehicleMove.endInMotionHint': 'Ein Vehicle, das nicht anhält, bleibt in Motion',
  'screen.vehicleMove.endShortOf': 'Bewegung in Motion vor {hex} beenden',
  'screen.vehicleMove.endShortOfHint':
    '{why}. Ohne die MP, um das gewünschte Hexfeld zu betreten, darf ein Vehicle seine Bewegung in Motion beenden ({rule})',
  'screen.vehicleMove.cancelHint':
    'Noch nichts verbraucht: Das Vehicle darf später in dieser Phase noch handeln',
  'screen.dcCharge.group': 'DC-Angriff auf…',
  'screen.dcCharge.entry': '{unit} → {vehicle} in {hex}',
  'screen.dcCharge.entryHint':
    'Ein einzelner Banzai-Angriff auf das AFV; ungebrochen in dessen Hexfeld nach Defensive First Fire, ein CC-Angriff darauf mit CCV 5 und -3 DRM, die DC verbraucht (SSR 2). Die Einheit muss das AFV sehen: Das wird bei der Erklärung geprüft',
  'screen.dcCharge.groupHint':
    'Ein einzelner Banzai-Angriff auf ein feindliches AFV durch eine Einheit mit DC (SSR 2)',
  'screen.infantryMove.manhandle': '{gun} manhandlen',
  'screen.infantryMove.manhandleMany': '{gun} manhandlen ({n})',
  'screen.infantryMove.manhandleHint':
    'Die Gun Hexfeld für Hexfeld schieben: doppelte MF, ein DR gegen M{m} pro Hexfeld; Hazardous Movement',
  'screen.infantryMove.ewdHint': '{ewd}. {hint}',
  'screen.infantryMove.move': 'Bewegen',
  'screen.infantryMove.moveMany': 'Bewegen ({n})',
  'screen.infantryMove.moveAs': 'Bewegen als…',
  'screen.infantryMove.doubleTime': 'Double Time (CX)',
  'screen.infantryMove.doubleTimeHint': 'Zusätzliche MF; die Einheiten werden CX',
  'screen.infantryMove.assault': 'Assault Move',
  'screen.infantryMove.assaultHint': 'Nur ein Hexfeld; kein Defensive-First-Fire-Bonus dagegen',
  'screen.infantryMove.dashNoRoad': 'Kein Straßen-Hexfeld neben diesem Stapel (ASLRB A4.63)',
  'screen.infantryMove.dash': 'Dash…',
  'screen.infantryMove.dashHint':
    'Über die Straße in eine Location auf ihrer anderen Seite, beide Zwei-Hexfeld-Eintritte innerhalb der MF: dann klicke auf ein bernsteinfarbenes End-Hexfeld. First Fire auf den Stapel auf der Straße ist Area Fire, Ordnance +2 (Case J), für jeden Schützen, für den beide Enden kein Open Ground sind (ASLRB A4.63)',
  'screen.infantryMove.removeMines': 'Die A-T-Minen entfernen (1 MF; am Ende der MPh weg)',
  'screen.infantryMove.removeMinesHint':
    'Infanterie, die bis dahin nicht pinned oder gebrochen ist, entfernt sie am Ende der MPh (ASLRB B28.53)',
  'screen.infantryMove.wire': 'Unter den Stacheldraht gelangen (Stacheldraht-Ausgangs-dr)',
  'screen.infantryMove.wireHint':
    'Jede Einheit oben wirft einen Würfel und verbraucht so viele MF, um darunter zu gelangen (kein Leadership-DRM); ein dr über ihren verbleibenden MF lässt sie in dieser MPh oben hängen. Der VERTEIDIGER sieht den dr, bevor er feuert (ASLRB B26.4)',
  'screen.infantryMove.lateDoubleTime': 'Jetzt Double Time…',
  'screen.infantryMove.lateDoubleTimeHint':
    'Ein MF mehr und sofort ein CX-Spielstein (IPC um eins niedriger) für den Rest der Bewegung (ASLRB A4.5)',
  'screen.infantryMove.stillMovingIn': {
    one: '{units} in {hex} bewegt sich noch: Beende zuerst diese Bewegung',
    other: '{units} in {hex} bewegen sich noch: Beende zuerst diese Bewegung',
  },
  'screen.infantryMove.stillMoving': {
    one: '{units} bewegt sich noch: Beende zuerst diese Bewegung',
    other: '{units} bewegen sich noch: Beende zuerst diese Bewegung',
  },
  'screen.infantryMove.endMoveIn': 'Bewegung in {hex} beenden',
  'screen.infantryMove.endOthersHint': '{units} halten an; danach kann sich dieser Stapel bewegen',
  'screen.infantryMove.stopTicked': '{units} hier anhalten',
  'screen.infantryMove.stopTickedHint':
    'Ihre Bewegung für diese Phase beenden; der Rest ({rest}) bewegt sich weiter',
  'screen.infantryMove.goOnWith': 'Zuerst mit {units} weiter',
  'screen.infantryMove.goOnWithHint':
    '{rest} warten hier und bewegen sich als Nächstes, mit ihren verbleibenden MF',
  'screen.infantryMove.endGroup': 'Bewegung beenden (diese Gruppe)',
  'screen.infantryMove.endResumedHint':
    '{units} halten für diese Phase hier mit ihren verbleibenden MF an; klicke stattdessen auf ein Hexfeld, um sie weiterzubewegen',
  'screen.infantryMove.stopHere': 'Hier anhalten…',
  'screen.infantryMove.stopHereHint':
    'Die Bewegung einer Einheit für diese Phase beenden; der Rest bewegt sich weiter',
  'screen.infantryMove.cancelIn': 'Bewegung in {hex} abbrechen',
  'screen.infantryMove.cancelHint':
    'Noch keine MF verbraucht: {units} dürfen sich später in dieser Phase noch bewegen',
  'screen.infantryMove.exitHint': 'Die Karte für Exit-VP verlassen',
  'screen.split.ownNew': 'mit eigenem neuem "?"',
  'screen.split.withN': 'mit {n} "?"',
  'screen.split.ownNewHint':
    'Sie zieht unter einem neu erzeugten "?" ab (A12.11); der Stapel behält sein "?"',
  'screen.split.withNHint':
    'Sie nimmt {n} der "?" des Stapels mit, und ihr eigenes neues kommt hinzu (A12.11)',
  'screen.split.unitHint': 'Diese Einheit vom verdeckten Stapel abspalten (A12.11)',
  'screen.split.dummies': '{n} "?"',
  'screen.split.dummiesFirstHint':
    'Ein Attrappenstapel aus {n} "?" zieht ab; {stay} bleiben und er erhält sein eigenes neues "?" (A12.11; Q&A: 3 zu 2 + 2)',
  'screen.split.dummiesHint':
    'Ein Attrappenstapel aus {n} "?" zieht ab; {stay} bleiben (A12.11; Q&A: 3 zu 2 + 2)',
  'screen.split.group': 'Abspalten…',
  'screen.split.groupHint':
    'Ein Teil dieses verdeckten Stapels bewegt sich; jeder Teil behält ein "?" (A12.11)',
  'screen.split.asLeader': 'Wie mit einem Leader bewegen (6 MF)',
  'screen.split.asLeaderHint':
    'Ein Attrappenstapel bewegt sich, als trüge er eine echte Einheit, Leader-Bonus inbegriffen (A12.11); der Gegner sieht verbrauchte MF, nie verbleibende (A12.16)',
  'screen.entrenchMove.into': 'In den {name} ({mf} MF)',
  'screen.entrenchMove.outOf': 'Aus dem {name} ({mf} MF)',
  'screen.entrenchMove.intoHint':
    'Ein eigenes MF, auf das der VERTEIDIGER zuerst feuern darf (ASLRB A8.12); darunter: +2 TEM, kein FFMO (B27.3, B27.42)',
  'screen.entrenchMove.intoFreeHint':
    'Ein eigenes MF, auf das der VERTEIDIGER zuerst feuern darf (ASLRB A8.12); darunter: +2 TEM, kein FFMO (B27.3, B27.42). Frei, solange der Spielstein versteckt ist (A12.33)',
  'screen.entrenchMove.outOfHint':
    'Ein eigenes MF, auf das der VERTEIDIGER feuern darf (ASLRB A8.12, B27.4); oben gilt das TEM des Hexfelds und FFMO in Open Ground',
  'screen.pillboxMove.out': 'Aus der Pillbox ({mf} MF)',
  'screen.pillboxMove.into': 'In die Pillbox ({mf} MF)',
  'screen.pillboxMove.outHint':
    'Ein eigenes MF, auf den Boden des Hexfelds, wo der VERTEIDIGER auf den Stapel feuern darf (ASLRB B30.4, B30.33)',
  'screen.pillboxMove.intoHint':
    'Ein eigenes MF nach jedem First Fire auf das Hexfeld (ASLRB B30.4 EX, B30.33); drinnen: CA- oder NCA-Defense-Modification der Pillbox, LOS nach außen nur durch ihr Schussfeld (B30.112, B30.113, B30.2)',
  'screen.pillboxMove.intoFreeHint':
    'Ein eigenes MF nach jedem First Fire auf das Hexfeld (ASLRB B30.4 EX, B30.33); drinnen: CA- oder NCA-Defense-Modification der Pillbox, LOS nach außen nur durch ihr Schussfeld (B30.112, B30.113, B30.2). Frei, solange sie versteckt ist (A12.33)',
  'screen.pillboxMove.trench': 'In den Graben ({mf} MF)',
  'screen.pillboxMove.trenchHint':
    'Vom Bunker unter den Graben seines Hexfelds, als wäre der Bunker ein Graben: das Pillbox-MF, kein Graben-MF (ASLRB B30.8)',
  'screen.stairs.level': 'Level {level} · {mf} MF',
  'screen.stairs.ground': 'Boden · {mf} MF',
  'screen.stairs.upHint':
    'Die Treppe von {hex} hinauf (ASLRB B23.4); der Verteidiger darf dort auf den Stapel feuern',
  'screen.stairs.downHint':
    'Die Treppe von {hex} hinunter (ASLRB B23.4); der Verteidiger darf dort auf den Stapel feuern',
  'screen.caveMove.into': 'Nach {loc} · {mf} MF',
  'screen.caveMove.connectionHint':
    'Außer Sicht, geheim notiert; das Betreten ist die einzige Aktion der Einheit in dieser Phase (S70 SSR 2)',
  'screen.caveMove.intoHint':
    'Unter dem Höhlen-Spielstein: +2 TEM, keine LOS zu den Hügeln (S70 SSR 2)',
  'screen.caveMove.hill': 'Auf den Hügel · {mf} MF',
  'screen.caveMove.hillHint': 'In {hex} selbst, über der Höhle',
  'screen.placeDc.none': 'Kein benachbartes Hexfeld, in das die DC gelegt werden darf',
  'screen.placeDc.label': 'DC platzieren…',
  'screen.placeDc.hint':
    'Dann klicke auf ein bernsteinfarbenes Hexfeld: ein benachbartes Hexfeld, auch vom Gegner gehaltene. Das Platzieren kostet die MF, die das Betreten kosten würde, verbraucht in diesem Hexfeld; platziere sie also, bevor die MF des Stapels aufgebraucht sind oder er seine Bewegung beendet (SK1 4.3; ein feindliches AFV dort ist das Ziel: zuerst ein PAATC, SK4 4.3)',
  'screen.locTask.where': ' (Level {level})',
  'screen.locTask.labelWhere': '{label}{where}',
  'screen.kindle.notBurnable': '{terrain} ist kein Burnable Terrain (ASLRB B25.1)',
  'screen.kindle.ablaze': 'Die Location brennt bereits',
  'screen.kindle.needsLeader':
    'Nur eine Einheit, die mit einem Leader in Good Order gestapelt ist, darf Kindle versuchen, oder eine SMC allein (ASLRB B25.11)',
  'screen.kindle.noInfantry':
    'Hier keine nicht pinned Infanterie in Good Order, die in dieser Phase nicht gefeuert hat',
  'screen.kindle.label': 'Kindle…{where}',
  'screen.kindle.hint':
    'Versuche, im Gelände {terrain} eine Flamme zu entfachen: Kindle # {n}; jeder Versuch hier wird sofort vorab bestimmt (ASLRB B25.11)',
  'screen.entrench.alreadyBeneath': 'Bereits unter dem {name} (ASLRB B27.11)',
  'screen.entrench.alreadyEntrenched': 'Bereits unter der Verschanzung (ASLRB B27.11)',
  'screen.entrench.noMmc':
    'Hier keine nicht pinned MMC in Good Order, die in dieser Phase weder gefeuert noch eine Aufgabe erhalten hat (ASLRB B27.11)',
  'screen.entrench.label': 'Eingraben…',
  'screen.entrench.hint':
    'Jeder angehakte Squad oder HS macht seinen eigenen DR: ein Schützenloch 1S bei einem Final DR ≤ 5; jeder Beteiligte ist für den Spielerzug TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrm':
    'Jeder angehakte Squad oder HS macht seinen eigenen DR: ein Schützenloch 1S bei einem Final DR ≤ 5 ({drms}); jeder Beteiligte ist für den Spielerzug TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintGrow':
    'Jeder angehakte Squad oder HS macht seinen eigenen DR: ein Schützenloch 1S bei einem Final DR ≤ 5, wodurch der {name} hier um eine Größe wächst; jeder Beteiligte ist für den Spielerzug TI (ASLRB B27.11, A4.8)',
  'screen.entrench.hintDrmGrow':
    'Jeder angehakte Squad oder HS macht seinen eigenen DR: ein Schützenloch 1S bei einem Final DR ≤ 5 ({drms}), wodurch der {name} hier um eine Größe wächst; jeder Beteiligte ist für den Spielerzug TI (ASLRB B27.11, A4.8)',
  'screen.rallyName.in': '{unit} in {hex}',
  'screen.rallyName.inDm': '{unit} in {hex} (DM)',
  'screen.rallyName.dm': '{unit} (DM)',
  'screen.rallyWheel.rallyAll': '{leader} sammelt alle',
  'screen.rallyWheel.selfRally': '{unit} sammelt sich selbst',
  'screen.rallyWheel.rally': '{leader} sammelt {unit}',
  'screen.rallyWheel.rallyBroken': '{leader} sammelt {n} gebrochene Einheiten',
  'screen.rallyWheel.group': 'Sammeln',
  'screen.usmc.deploy': '{unit} aufteilen (NTC)',
  'screen.usmc.deployHint':
    'Bestehe einen Normal Task Check, um den Squad in zwei 3-4-8-Half-Squads aufzuteilen: seine einzige Aktion in der Rally Phase (SK4 8.4)',
  'screen.usmc.recombine': 'Zu einem 7-6-8 zusammenführen ({leader})',
  'screen.usmc.recombineHint':
    'Zwei 3-4-8-Half-Squads in Good Order mit einem Leader in Good Order werden zu einem 7-6-8: ihre einzige Aktion in der Rally Phase (SK4 8.4.1)',
  'screen.usmc.deployNtc': 'Aufteilen (NTC)',
  'screen.dm.entry': '{label}: {unit}',
  'screen.dm.group': 'DM…',
  'screen.fireWheel.atHex': 'Auf dieses Hexfeld feuern',
  'screen.fireWheel.banzaiHint':
    'Banzai-Impuls vorbei: Der Verteidiger darf auf jedes Banzai-Hexfeld feuern (SK4 8.1.8.6). {hex} kommt nach diesem wieder dran',
  'screen.fireWheel.banzaiNow': 'Jetzt auf dieses Banzai-Hexfeld feuern',
  'screen.fireWheel.banzaiNowHint':
    'Zuerst diesem Banzai-Hexfeld zuwenden, dann die Schützen wählen; {hex} kommt danach wieder dran (SK4 8.1.8.6)',
  'screen.fireWheel.blind': 'Auf dieses Hexfeld feuern (kein Gegner gesehen)',
  'screen.fireWheel.blindHint':
    'Area Fire auf ein Hexfeld, in dem du keinen Gegner siehst: Alles, was dort versteckt ist, wird mit halben FP angegriffen und bei Wirkung aufgedeckt ({rule}); andernfalls ist das Feuer verbraucht',
  'screen.fireWheel.ftAfvHint':
    'Das AFV vorab bestimmen: ein To-Kill-Wurf auf der HE-&-Flammen-Tabelle (TK 8, ½ auf 2 Hexfelder, +1 CE, +2 Open-Topped), Panzerung ignoriert; bei oder unter dem TK wird es zerstört (ASLRB C7.5), sonst erleidet eine CE-Crew einen Kollateralangriff (SK4 4.2, 7.12)',
  'screen.fireWheel.ftAt': 'Flammenwerfer auf {vehicle}',
  'screen.fireWheel.ftHexHint':
    'Ein IFT-Angriff auf das Hexfeld: Er schadet nie einem zugeknöpften AFV, nur einer CE-Crew (SK4 4.2, 7.7)',
  'screen.fireWheel.atHexHint': 'Das erklärte Feuer gegen dieses Hexfeld abhandeln',
  'screen.fireWheel.atPillbox': 'Auf die Pillbox feuern',
  'screen.fireWheel.atPillboxUnknown': 'Auf die Pillbox feuern (Inhalt unbekannt)',
  'screen.fireWheel.atPillboxUnits': 'Auf die Pillbox feuern: {units}',
  'screen.fireWheel.atLoc': 'Auf {loc} feuern: {units}',
  'screen.fireWheel.pillboxHint': 'Betrifft nur die Pillbox (ASLRB B30.34)',
  'screen.fireWheel.outsidePillboxHint':
    'Betrifft nur Einheiten außerhalb der Pillbox (ASLRB B30.34)',
  'screen.fireWheel.atLocHint': 'Das erklärte Feuer nur gegen {hex} abhandeln',
  'screen.fireWheel.fire': 'Feuern',
  'screen.fireWheel.fireN': 'Feuern ({n})',
  'screen.fireWheel.noLeader': 'Kein Leader',
  'screen.fireWheel.fireHint': 'Diese Einheiten als feuernd markieren, dann das Ziel wählen',
  'screen.fireWheel.rofAgain': '{weapons} erneut feuern (ROF)',
  'screen.fireWheel.rofHint':
    'Nur die Waffe, mit der behaltenen Rate of Fire; ein Leader, der sie geleitet hat, darf sie erneut leiten (SK4 1.2.3)',
  'screen.fireWheel.ftPinned': 'Eine pinned Einheit kann keinen FT abfeuern ({rule})',
  'screen.fireWheel.ftBy': 'Flammenwerfer feuern ({unit})',
  'screen.fireWheel.ft': 'Flammenwerfer feuern',
  'screen.fireWheel.ftHint':
    'Der FT feuert allein, ohne Fire Group und ohne Leader ({rule}): Wähle das Ziel, 24 FP auf 1 Hexfeld oder 12 auf 2',
  'screen.fireWheel.addToGroup': 'Zur Fire Group hinzufügen',
  'screen.fireWheel.noLeaderUndirected': 'Kein Leader (ungeleitet)',
  'screen.fireWheel.addToGroupHint':
    'Zusammen mit den erklärten Einheiten feuern (nur benachbarte Hexfelder)',
  'screen.fireWheel.addNoLeaderHint':
    'Hier kein Leader: Eine geleitete Fire Group braucht einen in jedem Hexfeld',
  'screen.fireWheel.cancel': 'Feuer abbrechen',
  'screen.fireWheel.cancelHint': 'Den Feuermarker wieder entfernen',
  'screen.fireWheel.cancelGun': 'Gun-Schuss abbrechen',
  'screen.fireWheel.directedBy': 'Geleitet von {leader}',
  'screen.pf.hint':
    'PF-Check: braucht {need}, ein Endergebnis 1-3: dann To Hit {toHit}; HEAT To Kill 31 oder 16 FP auf eine Einheit in einem Gebäude; eine ursprüngliche 6 macht pinned',
  'screen.pf.toHitAt': '{th} auf {range}',
  'screen.pf.fireAtVehicle': 'Panzerfaust auf {vehicle} feuern',
  'screen.pf.fireAtHex': 'Panzerfaust auf dieses Hexfeld feuern',
  'screen.pf.cancel': 'Panzerfaust abbrechen',
  'screen.gunShot.fireAtVehicle': 'Auf {vehicle} feuern',
  'screen.gunShot.turnFireAtVehicle': 'Gun drehen und auf {vehicle} feuern',
  'screen.gunShot.atVehicleHint':
    'To Hit gegen {vehicle} würfeln; ein Fehlschuss um weniger als {n} kann noch ein anderes Vehicle im Hexfeld treffen (ASLRB A5.132)',
  'screen.gunShot.previewVehicle': 'Schussvorschau auf {vehicle}',
  'screen.gunShot.previewHint': 'Zuerst To-Hit-Zahl und DRM in der Leiste zeigen',
  'screen.gunShot.turnFireAtHex': 'Gun drehen und auf dieses Hexfeld feuern',
  'screen.gunShot.turnHint':
    'Das Ziel liegt außerhalb des Schussfelds: Die Gun dreht sich zuerst (To-Hit-DRM)',
  'screen.gunShot.atHexHint': 'To Hit gegen dieses Hexfeld würfeln',
  'screen.gunShot.preview': 'Schussvorschau',
  'screen.reaction.kindSquad': 'Squad',
  'screen.reaction.kindHs': 'HS',
  'screen.reaction.kindCrew': 'Crew',
  'screen.reaction.label': '{unit}: CC Reaction Fire',
  'screen.reaction.labelSff': '{unit}: CC Reaction Fire (Subsequent First Fire)',
  'screen.reaction.labelFpf': '{unit}: CC Reaction Fire (Final Protective Fire)',
  'screen.reaction.ccvFired': '{ccv} −1 (bereits gefeuert)',
  'screen.reaction.hint':
    'Zuerst PAATC (DR ≤ Moral), dann CCV {ccv}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE',
  'screen.reaction.hintFpf':
    'Zuerst PAATC (DR ≤ Moral), dann CCV {ccv}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE; FPF: ein NMC auf den DR',
  'screen.reaction.hintLeader':
    'CCV {ccv}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE',
  'screen.reaction.hintLeaderFpf':
    'CCV {ccv}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE; FPF: ein NMC auf den DR',
  'screen.reaction.withLabel': '{unit} mit {leader}: CC Reaction Fire',
  'screen.reaction.atmmLabel': '{unit}: CC Reaction Fire mit ATMM',
  'screen.reaction.withAtmmLabel': '{unit} mit {leader}: CC Reaction Fire mit ATMM',
  'screen.reaction.atmmHint':
    'Zuerst ATMM-Check-dr (ASLRB C13.7): +1 HS/Crew, +1 CX, +1 ungepanzertes Vehicle; 1-3 gibt dem Angriff -3 (nicht bei einer Original 12), eine Original 6 macht pinned (CCV -1)',
  'screen.reaction.ccvLeader': '{ccv} (+1 für den Leader)',
  'screen.reaction.ccvLeaderFired': '{ccv} (+1 für den Leader) −1 (bereits gefeuert)',
  'screen.reaction.withHint':
    'Ein gemeinsamer Angriff: zuerst PAATC für den {kind}, dann CCV {ccv}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE. Beide werden als gefeuert markiert (SK4 3.3.4, 3.8)',
  'screen.reaction.withHintLead':
    'Ein gemeinsamer Angriff: zuerst PAATC für den {kind}, dann CCV {ccv}, Leadership {lead}: DR < CCV zerstört das Vehicle, = Immobilized; +2 solange es Non-Stopped ist, −1 bei CE. Beide werden als gefeuert markiert (SK4 3.3.4, 3.8)',
  'screen.pfWay.notFirePhase': 'Keine Feuerphase',
  'screen.pfWay.vehicleNoBackblast': 'Auf ein Vehicle · +2 To Hit (kein Backblast)',
  'screen.pfWay.vehicleBackblast': 'Auf ein Vehicle · Backblast in Kauf nehmen',
  'screen.pfWay.vehicle': 'Auf ein Vehicle',
  'screen.pfWay.infantryNoBackblast': 'Auf Infanterie in einem Gebäude oder eine Gun · +2 To Hit',
  'screen.pfWay.infantryBackblast': 'Auf Infanterie in einem Gebäude oder eine Gun · Backblast',
  'screen.pfWay.infantry': 'Auf Infanterie in einem Gebäude oder eine Gun',
  'screen.pfWay.desperationOnly':
    'Von hier nur mit der Desperation-Strafe: der Backblast-Angriff auf alle in der Location (ASLRB C13.8, C13.81)',
  'screen.pfWay.pinnedBackblast':
    'Ein pinned Schütze darf nicht +2 statt des Backblast nehmen (ASLRB C13.8)',
  'screen.pfWay.directed': '{label} · geleitet von {leader}',
  'screen.pfWay.directedHint':
    'Sein Leadership-DRM modifiziert den To Hit DR; er leitet in dieser Phase kein anderes Feuer',
  'screen.pfWay.unit': 'Panzerfaust: {unit}',
  'screen.pfWay.unitGroup': 'Panzerfaust: {unit}…',
  'screen.pfWay.left': {
    one: '{count} PF-Schuss in diesem Szenario übrig; zuerst ein PF-Check-dr ≤ 3 ({rule}), dann das Ziel-Hexfeld wählen',
    other:
      '{count} PF-Schüsse in diesem Szenario übrig; zuerst ein PF-Check-dr ≤ 3 ({rule}), dann das Ziel-Hexfeld wählen',
  },
  'screen.gunFire.atVehicle': '{name} auf ein Vehicle',
  'screen.gunFire.menuOne': '{label} · {shot}',
  'screen.gunFire.menu': '{label}…',
  'screen.gunFire.swFiredOwnFp':
    '{sw} hat in dieser Phase gefeuert (eine SW kann kein Intensive Fire nutzen); die Einheit, die sie hält, darf noch ihre eigenen FP feuern',
  'screen.gunFire.swFiredOwnFpToo':
    '{sw} hat in dieser Phase gefeuert (eine SW kann kein Intensive Fire nutzen); die Einheit, die sie hält, hat in dieser Phase auch ihre eigenen FP gefeuert',
  'screen.gunFire.swHolderFirstFire':
    'Die Einheit, die {sw} hält, ist mit First Fire markiert, und {sw} mit ihr ({rule}); eine SW kann kein Intensive Fire nutzen',
  'screen.gunFire.ifeAdjacent': '{name}: {ife} auf eine benachbarte Einheit',
  'screen.gunFire.ifeFpf': '{name}: {ife} als FPF',
  'screen.gunFire.ifeSff': '{name}: {ife} als Subsequent First Fire',
  'screen.gunFire.fire': '{name} feuern',
  'screen.gunFire.rclPair': 'Feuern ({pair}, ohne Abzug)',
  'screen.gunFire.rclPairHint':
    'Zwei SMC ihrer Nationalität feuern ein rückstoßfreies Geschütz ohne Abzug; keiner darf in diesem Spielerzug anderes Feuer leiten, und kein Leader leitet den Schuss (ASLRB C12.21)',
  'screen.gunFire.intensive': 'Intensive Fire: {name}',
  'screen.gunFire.intensiveHint':
    'Ein weiterer Schuss nach Verlust der ROF: +2 To Hit, B# -2 (SK4 3.2.4)',
  'screen.gunFire.intensiveHintAsl':
    'Ein weiterer Schuss nach Verlust der ROF: +2 To Hit, B# -2 (ASLRB C5.6)',
  'screen.gunFire.noIntensive':
    'Sie darf kein Intensive Fire nutzen: "No IF" auf dem Spielstein (SK4 3.2.4)',
  'screen.gunFire.noIntensiveAsl':
    'Sie darf kein Intensive Fire nutzen: "No IF" auf dem Spielstein (ASLRB C5.6)',
  'screen.gunFire.intensiveCrewHint':
    'Ihre Crew ist mit First Fire markiert: ein Schuss als Intensive Fire auf ein benachbartes Hexfeld, +2 To Hit, B# -2 (SK4 3.2.4, 3.3.3)',
  'screen.gunFire.intensiveCrewHintAsl':
    'Ihre Crew ist mit First Fire markiert: ein Schuss als Intensive Fire auf ein benachbartes Hexfeld, +2 To Hit, B# -2 (ASLRB A8.4, C5.6)',
  'screen.gunFire.ifeAdjacentHint':
    'Mit First Fire markiert: Ihr IFE feuert mit halben FP (verdoppelt bei PBF) auf eine benachbarte Einheit, B# -2 ({rule})',
  'screen.gunFire.againIntensive': '{name} erneut (Intensive)',
  'screen.gunFire.againIntensiveHint':
    'Eine mit First Fire markierte Gun feuert nur als Intensive Fire erneut ({rule})',
  'screen.gunFire.ifeFpfHint':
    'Final Protective Fire wie ein MG: halbe FP (verdoppelt bei PBF), B# -2; danach macht ihre Crew einen NMC auf den ursprünglichen DR ({rule})',
  'screen.gunFire.ifeSffHint':
    'Subsequent First Fire wie ein MG: halbe FP, B# -2; kein Intensive Fire ({rule})',
  'screen.gunFire.fireHint': 'Wähle, wie die Gun feuert, dann das Ziel',
  'screen.gunFire.fireHintSw': 'Wähle, wie {sw} feuert, dann das Ziel',
  'screen.street.label': '{unit}: Straßenkampf in {hex} (A11.8)',
  'screen.street.vehicle': 'Vehicle',
  'screen.street.hint':
    'CC Reaction Fire auf {vehicle}: zuerst PAATC, dann ein CC-Angriff darauf mit -1 Street-Fighting-Ambush (+2 solange es Non-Stopped ist); das Vehicle greift nicht zurück an, und die Einheit kehrt nach {hex} zurück (ASLRB A11.8, D7.211)',
  'screen.street.hintLeader':
    'CC Reaction Fire auf {vehicle}: ein CC-Angriff darauf mit -1 Street-Fighting-Ambush (+2 solange es Non-Stopped ist); das Vehicle greift nicht zurück an, und die Einheit kehrt nach {hex} zurück (ASLRB A11.8, D7.211)',
  'screen.defVehicle.motion': 'Motion-Versuch',
  'screen.defVehicle.motionHint':
    'dr ≤ {mp} (die MP/MF, die der Bewegende in LOS dieses Vehicle verbraucht hat); bei Erfolg ist es in Motion (kein Feuermarker nötig) und darf dann VCA/TCA frei ändern',
  'screen.defVehicle.motionHintInMotion':
    'dr ≤ {mp} (die MP/MF, die der Bewegende in LOS dieses Vehicle verbraucht hat); bei Erfolg ist es in Motion und darf dann VCA/TCA frei ändern',
  'screen.defVehicle.smoke': 'Nebelwerfer ({kind}{n})',
  'screen.defVehicle.smokeHint':
    'Verteilter Smoke im eigenen Hexfeld bei DR ≤ seiner Zahl (+1 BU); keine Waffe, es darf trotzdem feuern',
  'screen.vehicleTurn.afterPfph':
    'es feuert in dieser Phase nicht mehr und bewegt sich in diesem Spielerzug nicht (ASLRB C3.22)',
  'screen.vehicleTurn.after': 'es feuert in dieser Phase nicht mehr',
  'screen.vehicleTurn.partHull': 'Wanne',
  'screen.vehicleTurn.partTurret': 'Turm',
  'screen.vehicleTurn.partBoth': 'Wanne und Turm',
  'screen.vehicleTurn.turnHull': 'Wanne drehen',
  'screen.vehicleTurn.turnTurret': 'Turm drehen',
  'screen.vehicleTurn.turnBoth': 'Wanne und Turm drehen',
  'screen.vehicleTurn.note': 'keine MP; {after}',
  'screen.vehicleTurn.hint':
    'Am Ende der Phase ohne MP drehen, statt zu feuern ({rule}); {after}. Wähle eine Hexecke auf der Karte.',
  'screen.vehicleTurn.hullFirst': 'zuerst die Wanne wählen',
  'screen.vehicleTurn.bothHint':
    'Wanne und Turm am Ende der Phase gemeinsam ohne MP drehen, statt zu feuern ({rule}); {after}. Wähle die Hexecke der Wanne, dann die des Turms.',
  'screen.vehicleTurn.withoutFiring': 'drehen ohne zu feuern',
  'screen.vehicleFire.mg': '{mg} feuern',
  'screen.vehicleFire.mgs': 'MGs feuern ({mgs})',
  'screen.vehicleFire.mgsHint':
    'BMG durch das Wannen-Schussfeld, CMG durch das Turm-Schussfeld, AAMG nur bei CE; dann das Ziel wählen. Ein Ziel außerhalb eines Schussfelds dreht zuerst die Wanne für das BMG (der Turm dreht mit) und den Turm für das CMG; beim gemeinsamen Feuern zahlt der Angriff den schlechtesten Schussfeld-DRM ({rule})',
  'screen.vehicleFire.ife': 'MA-IFE + MGs feuern ({ma} IFE {ife} + {mgs})',
  'screen.vehicleFire.ifeHint':
    'Ein einziger Angriff auf der IFT mit addierten FP; das Ziel muss im Schussfeld der MA und jedes MG liegen. Danach das Ziel wählen',
  'screen.vehicleFire.oneMg': 'ein MG feuern…',
  'screen.gunTurn.turn': '{gun} drehen',
  'screen.gunTurn.note':
    'ohne zu feuern: beendet das Feuer von Gun und crew in dieser Phase, und sie können sich in diesem Spielerzug nicht bewegen',
  'screen.gunTurn.hint':
    'Schussfeld: {spine} · drehen ohne zu feuern: Gun und crew haben in dieser Phase ausgefeuert und können sich in diesem Spielerzug nicht bewegen (SK4 3.2.4).',
  'screen.gunTurn.hintFull':
    'Schussfeld: {spine} · am Ende dieser Feuerphase drehen, ohne zu feuern, solange die crew noch damit feuern könnte: Gun und crew haben in dieser Phase ausgefeuert; in der PFPh können sie sich in diesem Spielerzug nicht bewegen, die Gun darf aber in der AFPh noch feuern (ASLRB C3.22).',
  'screen.motionFacing.vcaHint': 'VCA: {spine} · wähle eine Hexecke auf der Karte (Q/E)',
  'screen.motionFacing.tcaHint': 'TCA: {spine} · wähle eine Hexecke auf der Karte (A/D)',
  'screen.motionFacing.done': 'Drehen beendet',
  'screen.motionFacing.doneHint':
    'Diese Ausrichtung behalten und zum Defensive First Fire zurückkehren',
  'screen.motionFacing.hint':
    '{vehicle} ist in Motion und darf Wanne und Turm jetzt beliebig ausrichten (SK4 3.3.2.1): Rechtsklick darauf, um für beide eine Hexecke zu wählen, oder Q/E für die Wanne und A/D für den Turm. In Wald oder Gebäude erfordert die erste Wannendrehung einen Bog Check.',
  'screen.routWire.lowCrawl': 'Low Crawl unter den Stacheldraht',
  'screen.routWire.withLeaders': 'Stacheldraht-Ausgangs-dr, dann Flucht mit {leaders}',
  'screen.routWire.alone': 'Stacheldraht-Ausgangs-dr, dann Flucht',
  'screen.routWire.lowCrawlHint':
    'Die gesamte Flucht: der dr wird darauf verwendet, unter den Stacheldraht zu gelangen, nicht weiter (ASLRB B26.4)',
  'screen.routWire.hint':
    'Ein Würfel: so viele Flucht-MF, um darunter zu gelangen, der Rest zum Weiterfliehen; mehr als die verbleibenden MF: oben hängen geblieben (ASLRB B26.41)',
  'screen.routWire.mustHint':
    'Ein Würfel: so viele Flucht-MF, um darunter zu gelangen, der Rest zum Weiterfliehen; mehr als die verbleibenden MF: oben hängen geblieben und wegen Failure to Rout eliminiert (ASLRB B26.41)',
  'screen.routWire.leadersHint':
    'Je ein Würfel (auch für den Leader, wenn er oben ist): so viele Flucht-MF, um darunter zu gelangen, der Rest zum Weiterfliehen; mehr als die verbleibenden MF: oben hängen geblieben (ASLRB B26.41; der Leader flieht mit, A10.711)',
  'screen.routWire.leadersMustHint':
    'Je ein Würfel (auch für den Leader, wenn er oben ist): so viele Flucht-MF, um darunter zu gelangen, der Rest zum Weiterfliehen; mehr als die verbleibenden MF: oben hängen geblieben und wegen Failure to Rout eliminiert (ASLRB B26.41; der Leader flieht mit, A10.711)',
  'screen.volBreak.label': 'Freiwillig brechen: {unit}',
  'screen.volBreak.hint':
    'Sie bricht jetzt, unter DM, um in dieser RtPh zu fliehen; ein so gebrochener Leader verursacht einen LLTC (ASLRB A10.41, A10.62, A10.2)',
  'screen.volBreak.done': 'Brechen beendet',
  'screen.volBreak.doneHint':
    'Den Schritt Voluntary Break beenden: die Fluchten beginnen (ASLRB A10.41)',
  'screen.prisoner.noRoom': 'Für keinen von ihnen ist Platz (ASLRB A20.51)',
  'screen.prisoner.take': 'Gefangen nehmen: {unit}',
  'screen.prisoner.takeHint': 'Die Kapitulation gegenüber dieser Einheit annehmen (ASLRB A20.21)',
  'screen.prisoner.massacre': 'Massaker',
  'screen.wa.forfeit': 'Wall Advantage aufgeben ({unit})',
  'screen.wa.claim': 'Wall Advantage beanspruchen ({unit})',
  'screen.wa.forfeitHint':
    'Zurück zum TEM im Hexfeld; der Gegner auf der anderen Seite darf ihn dann beanspruchen (ASLRB B9.31, B9.322)',
  'screen.wa.claimHint':
    'Der TEM der Mauer gegen Feuer über ihre Hexseite und kein TEM im Hexfeld; verwehrt dem Gegner auf der anderen Seite den WA (ASLRB B9.31, B9.321)',
  'screen.advanceWheel.advance': 'Vorrücken…',
  'screen.advanceWheel.clickHex': 'Vorrücken… Hex anklicken',
  'screen.advanceWheel.clickHexHint':
    'Diese Einheiten auswählen; die grünen Hexfelder sind die, in die sie vorrücken dürfen, klicke eines an',
  'screen.advanceWheel.clickHexExitHint':
    'Diese Einheiten auswählen; die grünen Hexfelder sind die, in die sie vorrücken dürfen, klicke eines an (das grüne Hexfeld jenseits des Kartenrands lässt sie die Karte verlassen)',
  'screen.advanceWheel.intoPillbox': 'In die Pillbox vorrücken',
  'screen.advanceWheel.outOfPillbox': 'Aus der Pillbox vorrücken',
  'screen.advanceWheel.intoPillboxHint':
    'In die Pillbox dieses Hexfelds: eine Location (ASLRB A4.7)',
  'screen.advanceWheel.outOfPillboxHint':
    'Aus der Pillbox heraus, mit Halt in ihrem Hexfeld, auch neben dem Gegner (ASLRB B30.6)',
  'screen.advanceWheel.up': 'Hinauf auf Ebene {level} vorrücken',
  'screen.advanceWheel.down': 'Hinunter auf den Boden vorrücken',
  'screen.advanceWheel.downTo': 'Hinunter auf Ebene {level} vorrücken',
  'screen.advanceWheel.stairsHint':
    'Die Treppe dieses Hexfelds hinauf oder hinunter: ein Vorrücken um eine Location (ASLRB A4.7, B23.422)',
  'screen.advanceWheel.bunker': 'Durch den Graben in den Bunker in {hex} vorrücken',
  'screen.advanceWheel.bunkerHint': 'Als wäre der Bunker ein Graben (ASLRB B30.8)',
  'screen.advanceWheel.connectionHint': 'Außer Sicht, geheim notiert (S70 SSR 2)',
  'screen.advanceWheel.caveHint': 'Unter dem Höhlen-Spielstein: +2 TEM (S70 SSR 2)',
  'screen.ccWheel.begin': 'Nahkampf beginnen',
  'screen.ccWheel.beginHint': 'Dieses Hexfeld jetzt auskämpfen; die anderen folgen',
  'screen.sw.pass': 'Gegenstand übergeben…',
  'screen.sw.passHint': 'Eine SW an eine andere Einheit hier übergeben (RPh/APh)',
  'screen.sw.drop': 'Ablegen…',
  'screen.sw.assemble': '{sw} zusammensetzen',
  'screen.sw.assembleHint':
    'Auf die funktionsfähige Seite drehen: zählt als SW-Einsatz in dieser Phase; sie feuert ab der nächsten Feuerphase',
  'screen.sw.destroy': 'Zerstören…',
  'screen.sw.destroyHint':
    'Eine SW oder Gun unbrauchbar machen, damit der Gegner sie nicht nutzen kann; zählt als Waffeneinsatz (SK1 4.0; Guns als SW, SK4 1.2.6)',
  'screen.sw.repair': 'Reparieren…',
  'screen.obaCall.label': '{mission}-Feuer anfordern (noch {left})',
  'screen.obaCall.hint':
    'Contact bei dr ≤ {contact}; die Salve schlägt zu Beginn der AFPh ein, eventuell neben dem Ziel. Der Beobachter wird mit Prep Fire markiert. Seine LOS zum Hexfeld wird bei der Anforderung geprüft: ohne LOS ist der Versuch dieser Phase verbraucht.',
  'screen.obaCall.oneObserver': '{label}: {observer} in {hex} beobachtet',
  'screen.obaCall.observer': '{observer} in {hex} beobachtet',
  'screen.obaContact.contact': 'Funk-Contact ({battery})',
  'screen.obaContact.phone': 'Feldtelefon-Contact ({battery})',
  'screen.obaContact.maintain': 'Contact halten ({battery})',
  'screen.obaContact.offboard': 'Offboard Observer: {battery} anfordern',
  'screen.obaContact.hint':
    'DR ≤ {need}{drm}; bei Erfolg wird vor beiden Spielern ein Battery-Access-Chit gezogen. Eine Original 12 lässt das Funkgerät ausfallen. Der Observer darf in dieser Phase nichts anderes tun{noMove} (C1.2, C1.6).',
  'screen.obaContact.hintMission':
    'DR ≤ {need}{drm}; bei Erfolg wird kein Battery-Access-Chit gezogen, da die Batterie eine SR oder FFE auf der Karte hat. Eine Original 12 lässt das Funkgerät ausfallen. Der Observer darf in dieser Phase nichts anderes tun{noMove} (C1.2, C1.21, C1.6).',
  'screen.obaContact.hintPhoneMission':
    'DR ≤ 11{drm}; bei Erfolg wird kein Battery-Access-Chit gezogen, da die Batterie eine SR oder FFE auf der Karte hat. Eine Original 12 eliminiert das Feldtelefon. Der Observer darf in dieser Phase nichts anderes tun{noMove} (C1.21, C1.23, C1.6).',
  'screen.obaContact.hintPhone':
    'DR ≤ 11{drm}; bei Erfolg wird vor beiden Spielern ein Battery-Access-Chit gezogen. Eine Original 12 eliminiert das Feldtelefon. Der Observer darf in dieser Phase nichts anderes tun{noMove} (C1.23, C1.6).',
  'screen.obaContact.hintOffboard':
    'Contact ist automatisch (C1.63); vor beiden Spielern wird ein Battery-Access-Chit gezogen.',
  'screen.obaContact.noMove': ', und sich in der MPh nicht bewegen',
  'screen.obaContact.drm': ' ({drm} Maintenance)',
  'screen.obaContact.plane': 'Beobachtungsflugzeug: {battery} anfordern',
  'screen.obaContact.hintPlane':
    'DR ≤ {need}{drm}; bei Erfolg wird vor beiden Spielern ein Battery-Access-Chit gezogen. Das Flugzeug muss zuerst ein Ziel sichten (E7.61).',
  'screen.obaContact.ir': 'Contact für eine IR Fire Mission ({battery})',
  'screen.obaContact.irHint':
    'Contact-DR ≤ {need}{drm}, mit Ansage einer IR Fire Mission: mit Access feuert der Observer statt einer AR eine IR, insgesamt drei, eine pro Phase (E1.931).',
  'screen.ir.mortar': 'IR feuern ({mortar})…',
  'screen.ir.mortarHint':
    'Ein IR-Usage-dr ≤ 4, dann sein To-Hit-DR: wähle das Hexfeld auf der Karte, dann die Methode (E1.931, E1.932).',
  'screen.ir.oba': 'IR feuern…',
  'screen.ir.obaHint':
    'IR {n} der drei der IR Fire Mission: wähle das Hexfeld auf der Karte, dann die Methode (E1.931, E1.932).',
  'screen.plane.sight': 'Beobachtungsflugzeug ({battery})…',
  'screen.plane.sightHint':
    'Ein Sighting TC: wähle sein Hexfeld am Friendly Board Edge, dann das Hexfeld der geplanten Blast Area (E7.61).',
  'screen.plane.sightHereHint':
    'Ein Sighting TC von diesem Randhexfeld: wähle das Hexfeld der geplanten Blast Area (E7.61).',
  'screen.planeMistake.hint':
    '{battery}: ein Mistaken Attack trifft eine der nächstgelegenen Einheiten in der LOS des Flugzeugs: klicke ihr Hexfeld auf der Karte an oder wähle sie hier (E7.62).',
  'screen.planeMistake.unit': '{unit} ({hex})',
  'screen.obaMission.group': 'Fire Mission ({battery})',
  'screen.obaMission.groupHint':
    'Der Artillery Request, die Spotting Round und das Fire for Effect (C1.3-C1.4)',
  'screen.obaMission.choiceHint':
    'Mit einer SR oder FFE auf der Karte muss eines davon gewählt werden, bevor die Seite feuert oder die Phase beendet (C1.33, C1.34)',
  'screen.obaMission.mustHint':
    'Er sieht weder ihre Blast Height noch eine Known gegnerische Einheit daneben: Correct oder Cancel (C1.335)',
  'screen.obaMission.rocketAr': 'Raketen-FFE…',
  'screen.obaMission.rocketArHint':
    'Klicke ein Hexfeld an, das der Observer sieht: die AR wird nicht auf Accuracy geprüft, ihr Error ist automatisch, und ein FFE:1 schlägt dort ein, wo sie endet, mit der 19-Hexfeld-Blast-Area des Harassing Fire bei vollen FP (C1.9)',
  'screen.obaMission.rocketMissions': 'Andere Fire Missions',
  'screen.obaMission.rocketMissionsHint': 'Raketen-OBA feuert nur HE Concentration (C1.9)',
  'screen.obaMission.ar': 'Eine AR platzieren…',
  'screen.obaMission.arHint':
    'Klicke ein beliebiges Hexfeld auf der Karte an. Ihre LOS wird geprüft, sobald die AR liegt; dann der Accuracy-dr (≤ {need}) oder ein Error-DR, und die SR schlägt ein. Seine OBA-Aktionen enden für diese Phase (C1.3, C1.31, C1.322).',
  'screen.obaMission.leaveSr': 'SR liegen lassen',
  'screen.obaMission.leaveSrHint':
    'Die SR bleibt, wo sie ist; die Batterie tut in dieser Phase nichts weiter (C1.331).',
  'screen.obaMission.leaveFfe': 'FFE liegen lassen',
  'screen.obaMission.leaveFfeHint':
    'Das FFE bleibt und wird in dieser Phase abgehandelt (C1.334, C1.5).',
  'screen.obaMission.ffeNow': 'FFE ohne Contact feuern',
  'screen.obaMission.ffeNowHint':
    'Kein Contact-Versuch in dieser Phase: das FFE wird jetzt abgehandelt, und ein bestehender Contact geht verloren (C1.5, C1.22).',
  'screen.obaMission.ffeWaitGroup': 'FFE ({battery})',
  'screen.obaMission.ffeWaitHint':
    'Das FFE wird zu Beginn dieser Phase abgehandelt: versuche zuerst Contact oder feuere es ohne (C1.5, C1.22).',
  'screen.obaMission.correctSr': 'SR korrigieren…',
  'screen.obaMission.correctSrHint':
    'Klicke ein Hexfeld innerhalb von 18 der SR für die neue AR an; ein Fehler weicht höchstens ein Hexfeld je drei korrigierte ab (C1.4).',
  'screen.obaMission.correctFfe': 'FFE korrigieren…',
  'screen.obaMission.correctFfeHint':
    'Klicke ein Hexfeld innerhalb von 3 des FFE für die neue AR an (C1.4).',
  'screen.obaMission.correctMistaken': 'Mistaken-Attack-FFE korrigieren…',
  'screen.obaMission.correctMistakenHint':
    'Klicke ein Hexfeld innerhalb von 3 des FFE an, das näher an der getroffenen Einheit oder der ursprünglichen AR liegt (E7.62, C1.4).',
  'screen.obaMission.movePlane': 'Beobachtungsflugzeug bewegen…',
  'screen.plane.move': 'Beobachtungsflugzeug bewegen ({battery})…',
  'screen.plane.moveHint':
    'Klicke das Hexfeld am Friendly Board Edge an, von dem es beobachtet: seine Aerial LOS Checks werden ab jetzt von dort gemacht. Ein gesichtetes Ziel bleibt gesichtet (E7.61).',
  'screen.obaMission.movePlaneHint':
    'Du steuerst das Flugzeug für diese Fire Mission: klicke das Hexfeld am Friendly Board Edge des Besitzers an, von dem es beobachtet; deine Correction-AR braucht von dort seine LOS (E7.61, E7.62, C1.3).',
  'screen.obaMission.mistakenHint':
    'Ein nicht genau platziertes Mistaken-Attack-FFE: es muss in Richtung der getroffenen Einheit oder der ursprünglichen AR korrigiert werden, bevor es angreift (E7.62)',
  'screen.obaMission.correctConvert': 'Korrigieren, dann umwandeln…',
  'screen.obaMission.correctConvertHint':
    'Conversion vorab bestimmen: die SR korrigieren (+1 Accuracy-drm bei 7-12 Hexfeldern, +2 bei 13-18), dann wird sie ein FFE:1 der jetzt angesagten Fire Mission (C1.332, C1.7).',
  'screen.obaMission.convert': 'In FFE:1 umwandeln',
  'screen.obaMission.convertHint':
    'Die SR wird ein FFE:1 in ihrem Hexfeld, abgehandelt in dieser Phase; ihre Fire Mission wird jetzt angesagt (C1.333, C1.5, C1.7).',
  'screen.obaMission.missionHint.he':
    'HE Concentration: das Hexfeld und die sechs umliegenden werden mit den FP der Batterie angegriffen (C1.5).',
  'screen.obaMission.missionHint.harass':
    'Harassing Fire: 19 Hexfelder in der Harassing-Spalte, ein blaues FFE; keine LOS-Hindrance (C1.72).',
  'screen.obaMission.missionHint.smoke':
    'SMOKE: kein HE-Angriff, ein SMOKE-Spielstein in jedem Hexfeld der Blast Area, in der DFPh verteilt (C1.71).',
  'screen.obaMission.missionHint.wp':
    'WP: WP in jedem Hexfeld der Blast Area; jede verwundbare Einheit dort legt einen NMC ab (C1.71, C3.76).',
  'screen.obaMission.missionHint.barrage':
    'Barrage: neun Hexfelder entlang der Pre-Registered Hex Grain, in der Barrage-FP-Spalte; +1 Hindrance; nur von einem Barrage-fähigen Hexfeld (E12.1, E12.5).',
  'screen.obaMission.missionHint.smokeBarrage':
    'SMOKE Barrage: ein SMOKE-Spielstein in jedem der neun Barrage-Hexfelder; nur von einem Barrage-fähigen Hexfeld (E12.6).',
  'screen.obaMission.missionHint.wpBarrage':
    'WP Barrage: WP in jedem der neun Barrage-Hexfelder; nur von einem Barrage-fähigen Hexfeld (E12.6, C1.71).',
  'screen.obaMission.preRegDirect': 'FFE:1 auf ein Pre-Registered-Hexfeld',
  'screen.obaMission.preRegDirectHint':
    'Keine SR: die AR in einem Pre-Registered-Hexfeld wird ein FFE:1 der angesagten Fire Mission; Accurate bei dr ≤ 4 (C1.731, C1.732).',
  'screen.obaMission.preRegNone': 'Dieser Batterie bleibt kein Pre-Registered-Hexfeld (C1.73)',
  'screen.obaMission.cancelSr': 'SR abbrechen',
  'screen.obaMission.cancelSrHint':
    'Die SR wird entfernt; eine AR darf erneut platziert werden (C1.336).',
  'screen.obaMission.cancelFfe': 'FFE abbrechen',
  'screen.obaMission.cancelFfeHint':
    'Das FFE wird entfernt und die Fire Mission endet; Battery Access muss erneut gezogen werden (C1.337, C1.35).',
  'screen.obaMission.ffeCSr': 'FFE:C durch eine SR ersetzen',
  'screen.obaMission.ffeCSrHint':
    'Eine SR tritt an seine Stelle, die liegen gelassen oder korrigiert wird (C1.341).',
  'screen.obaMission.ffeCConvert': 'FFE:C in FFE:1 umwandeln',
  'screen.obaMission.ffeCConvertHint':
    'Ein neues FFE:1 in seinem Hexfeld, mit der jetzt angesagten Fire Mission (C1.342, C1.7).',
  'screen.obaMission.ffeCRemove': 'FFE:C entfernen',
  'screen.obaMission.ffeCRemoveHint': 'Es wird entfernt; eine AR darf platziert werden (C1.343).',
  'screen.obaMission.done': 'Fertig für diese Phase',
  'screen.obaMission.doneHint':
    'Die OBA-Aktionen dieser Batterie und ihres Observers sind für diese Phase beendet (C1.21, C1.3, C1.322).',
  'screen.obaMission.stopPick': 'Hexfeldwahl beenden',
  'screen.obaMission.stopPickHint': 'Die AR vorerst weglegen (Esc)',
  'screen.obaCancel.hint':
    'Die AR von {battery} in {hex} hat keine LOS von ihrem Observer. Du darfst die aktuelle Fire Mission dieser Batterie abbrechen: ihre SR oder ihr FFE wird entfernt und ihr Battery Access geht verloren (C1.3).',
  'screen.obaCancel.cancel': 'Fire Mission abbrechen',
  'screen.obaCancel.keep': 'Bestehen lassen',
  'screen.obaPreReg.hint':
    'Bevor eine Seite aufstellt, klicke die Hexfelder auf der Karte an, die deine Pre-Registered-Batterien kennen sollen. Sie bleiben geheim, bis eine Fire Mission eines davon nutzt (C1.73). Klicke ein gewähltes Hexfeld erneut an, um es zurückzunehmen.',
  'screen.obaPreReg.battery': '{battery}: {hexes} ({n} von {of})',
  'screen.obaPreReg.clear': 'Leeren',
  'screen.obaPreReg.record': 'Notieren',
  'screen.obaPreReg.recordHint': 'Diese Hexfelder geheim notieren (C1.73)',
  'screen.obaPreReg.recordNotYet': 'Wähle zuerst die Pre-Registered-Hexfelder jeder Batterie',
  'screen.obaPreReg.barrage': '{hex}: Barrage-Hexfelder ({n} von 2)',
  'screen.obaPreReg.barrageHint':
    'Dieses Hexfeld Barrage-fähig machen: klicke auf der Karte zwei Hexfelder an, die an es angrenzen, aber nicht aneinander (E12.2). Erneut klicken zum Beenden.',
  'screen.obaPreReg.barrageRocket':
    'Eine Raketen-OBA-Batterie kann für keine Art von Barrage eingesetzt werden (E12.1)',
  'screen.obaPreReg.barragePicking':
    'Klicke zwei Hexfelder an, die an {hex} angrenzen, aber nicht aneinander: seine Barrage-Ausrichtung (E12.2). Jedes Barrage-fähige Hexfeld einer Batterie hat dieselbe Ausrichtung.',
  'screen.obaPreReg.barrageNotAdjacent':
    'Ein Barrage-Hexfeld grenzt an das Pre-Registered-Hexfeld an (E12.2)',
  'screen.obaPreReg.barrageTwo':
    'Zwei Barrage-Hexfelder: klicke zuerst eines erneut an, um es zu entfernen (E12.2)',
  'screen.obaPreReg.barrageAdjacentPair':
    'Die zwei Barrage-Hexfelder dürfen nicht aneinander angrenzen (E12.2)',
  'screen.obaPreReg.barrageHalf':
    'Wähle das zweite Barrage-Hexfeld oder entferne das erste (E12.2)',
  'screen.creepRecord.hint':
    'Bevor irgendetwas aufgestellt wird, notiere dein Creeping Barrage geheim auf der Karte: sein Pre-Registered-Hexfeld, seine Barrage-Ausrichtung parallel zu dem Rand, an dem deine Einheiten eintreten, sein Aiming Hex am gegenüberliegenden Rand entlang einer Hex Grain dieses Hexfelds, wann es korrigiert und für wie viele Spielzüge (E12.71).',
  'screen.creepRecord.battery': '{battery}: von {hex} Richtung {aim}, {turns} Spielzüge',
  'screen.creepRecord.pickHex': 'Pre-Registered-Hexfeld',
  'screen.creepRecord.pickHexHint':
    'Klicke das Hexfeld an, auf das es zuerst fällt; der Aiming Hex rückt auf den nächstgelegenen zulässigen (E12.71)',
  'screen.creepRecord.pickGrain': 'Barrage-Ausrichtung',
  'screen.creepRecord.pickGrainHint':
    'Klicke zwei Hexfelder an, die an das Pre-Registered-Hexfeld angrenzen, nicht aneinander, in einer Linie parallel zu deinem Eintrittsrand (E12.2, E12.71)',
  'screen.creepRecord.pickAim': 'Aiming Hex',
  'screen.creepRecord.pickAimHint':
    'Klicke ein Hexfeld am gegenüberliegenden Rand entlang einer Hex Grain oder Alternate Hex Grain des Pre-Registered-Hexfelds an (E12.71)',
  'screen.creepRecord.pickingHex': 'Klicke das Pre-Registered-Hexfeld auf der Karte an.',
  'screen.creepRecord.pickingGrain':
    'Klicke die Barrage-Hexfelder neben dem Pre-Registered-Hexfeld an ({n} von 2).',
  'screen.creepRecord.pickingAim': 'Klicke den Aiming Hex am gegenüberliegenden Rand an.',
  'screen.creepRecord.noAim':
    'Kein Hexfeld des gegenüberliegenden Rands liegt entlang einer Hex Grain dieses Hexfelds (E12.71)',
  'screen.creepRecord.notParallel':
    'Seine Barrage-Ausrichtung muss parallel zu dem Rand sein, an dem deine Einheiten eintreten (E12.71)',
  'screen.creepRecord.modeFfe12': 'Korrigiert in PFPh und DFPh ("FFE:1-2")',
  'screen.creepRecord.modeFfe1': 'Korrigiert nur in der PFPh ("FFE:1")',
  'screen.creepRecord.modeHint':
    'Zwischen Korrekturen nur in deiner PFPh und in deiner PFPh und DFPh umschalten (E12.71, E12.731)',
  'screen.creepRecord.turns': '{n} Spielzüge',
  'screen.creepRecord.turnsHint':
    'Die Spielzüge, in denen es eingesetzt wird, Vor-Spielzüge eingeschlossen (E12.71, E12.76)',
  'screen.creepRecord.turnsMin': 'Es wird mindestens einen Spielzug lang eingesetzt (E12.71)',
  'screen.creepRecord.turnsMax': 'Nicht mehr Spielzüge, als das Szenario hat',
  'screen.creepRecord.record': 'Notieren',
  'screen.creepRecord.recordHint': 'Das Creeping Barrage geheim notieren (E12.71)',
  'screen.creepCorrect.hint':
    '{battery} korrigiert zwei Hexfelder entlang ihrer Hex Grain in Richtung ihres Aiming Hex; zwei Hexfelder kommen infrage: klicke eines auf der Karte an (E12.74).',
  'screen.obaMission.notNow': 'Nicht jetzt: warte auf deine eigene Entscheidung',
  'screen.chit.deselect': 'Abwählen',
  'screen.chit.select': 'Auswählen',
  'screen.chit.passTo': 'Übergeben an…',
  'screen.chit.drop': 'Ablegen',
  'screen.chit.dropHint': 'In diesem Hexfeld zurücklassen',
  'screen.chit.destroy': 'Zerstören',
  'screen.chit.destroyHint':
    'Unbrauchbar machen, damit der Gegner sie nicht nutzen kann; zählt als Waffeneinsatz (SK1 4.0; Guns als SW, SK4 1.2.6)',
  'screen.chit.repair': 'Reparieren',
  'screen.chit.selfRallyMust': 'Selbst sammeln (Pflicht)',
  'screen.chit.selfRallyMustHint':
    'Ein gebrochener Kommissar muss immer versuchen, sich selbst zu sammeln: wird es nicht versucht, wird am Ende deiner RPh dafür gewürfelt (ASLRB A25.221)',
  'screen.chit.selfRally': 'Selbst sammeln',
  'screen.chit.volBreak': 'Freiwillig brechen',
  'screen.chit.ralliedBy': 'Gesammelt von {leader}',
  'screen.chit.routed': 'In dieser Phase geflohen',
  'screen.chit.routedHint': 'Fertig für diese Rout Phase',
  'screen.chit.stays': 'Bleibt (keine Flucht)',
  'screen.recover.byHint': 'durch {unit}',
  'screen.recover.by': 'Durch {unit}',
  'screen.recover.pickHint': 'Wähle die Einheit, die sie tragen soll',
  'screen.recover.group': 'Bergen',
  'screen.deploy.group': 'Aufteilen…',
  'screen.deploy.recombineGroup': 'Wieder vereinen…',
  'screen.wheelEmpty.over': 'Die Partie ist vorbei.',
  'screen.wheelEmpty.resolving': 'Die letzten Ergebnisse werden noch angezeigt.',
  'screen.wheelEmpty.waiting': 'Warte auf die Seite {side}.',
  'screen.wheelEmpty.endPhase': 'Wenn du fertig bist: {label} findest du in der oberen Leiste.',
  'screen.wheelEmpty.answer': 'Antworte in der Leiste rechts.',
  'screen.wheelEmpty.answerOnMap': 'Antworte auf der Karte bei {hex}, bernsteinfarben umrandet.',
  'screen.readout.offboard': 'außerhalb der Karte',
  'screen.readout.control': 'Kontrolle: {side}',
  'screen.bypassConfirm.label': 'Bypass bestätigen',
  'screen.bypassConfirm.bypass': 'Bypass',
  'screen.bypassConfirm.dash': 'Dash',
  'screen.pointPick.label': 'Punkt wählen',
  'screen.pointPick.text':
    '{hex}: die LOS zur Hexfeldmitte oder zu einer nummerierten Ecke ziehen (ASLRB A4.34)',
  'screen.pointPick.centre': 'Hexfeldmitte',
  'screen.dialog.cancel': 'Abbrechen',
  'screen.dialog.goBack': 'Zurück',
  'screen.czSettings.title': 'Verdeckung',
  'screen.czSettings.ask': 'Jedes Mal fragen',
  'screen.czSettings.askHelp':
    'Aus („Nicht fragen“): deine Dauerbefehle, eingestellt am Rad jedes Stapels, beantworten die Entscheidungen, vor denen deine „?“- und versteckten Einheiten stehen, während der Gegner wartet, und dein Scharfschütze nutzt jeden wirksamen dr, statt darauf zu verzichten, um sich zu versetzen (A14.2). An: du wirst auf der Karte gefragt. Ein Scharfschützentest nach einem gegnerischen Scharfschützenangriff (A14.4) wird in beiden Modi abgefragt; bleibt er unbeantwortet, findet keiner statt. So oder so wartet der Gegner dieselben wenigen Sekunden, die Wartezeit verrät also nichts (A12.1 Fußnote 18).',
  'screen.czSettings.searchCasualty': 'Search Casualties würfeln',
  'screen.czSettings.searchCasualtyHelp':
    'Dein Dauerbefehl, wenn der Gegner dort Searched oder Mops Up, wo dir etwas einen Search-Casualty-dr erlaubt: an, er wird gemacht; aus, nicht (ASLRB A12.154 „may“). Das Fenster öffnet sich in beiden Fällen, der Gegner erfährt also nichts daraus.',
  'screen.integrity.attempt': 'Versuchen',
  'screen.integrity.decline': 'Ablehnen',
  'screen.wreckAsk.title': 'Zwei Vehicles in {hex}',
  'screen.wreckAsk.text':
    'Jede Seite darf am Ende der Movement Phase nur ein Vehicle pro Hexfeld haben. Eines davon muss auf seine Wrack-Seite gedreht werden (SK4 3.3.2).',
  'screen.wreckAsk.moveOnText':
    'Oder bewege dasjenige, das sich noch nicht bewegt hat, aus dem Hexfeld.',
  'screen.wreckAsk.wreck': '{vehicle} zum Wrack machen',
  'screen.wreckAsk.wreckMoved': '{vehicle} zum Wrack machen (in dieser Phase bewegt)',
  'screen.wreckAsk.wreckThere': '{vehicle} zum Wrack machen (schon dort)',
  'screen.wreckAsk.moveOn': 'Eines weiterbewegen',
  'screen.blaze.title': 'Großbrand: verlassen oder bleiben?',
  'screen.blaze.text':
    'Infanterie in einem Großbrand muss ihn bis zum Ende dieser Rout Phase verlassen, sonst wird sie eliminiert (ASLRB B25.4). Gepinnte Einheiten und Einheiten im Handgemenge können ihn nicht verlassen.',
  'screen.blaze.at': '{hex} · Großbrand',
  'screen.blaze.atLevel': '{hex} Ebene {level} · Großbrand',
  'screen.blaze.break': 'Brechen und hinausfliehen',
  'screen.blaze.moveOut': 'Hinaus nach {hex}',
  'screen.blaze.stay': 'Bleiben (am Ende der RtPh eliminiert)',
  'screen.deploySplit.title': '{unit} aufteilen: Waffen verteilen',
  'screen.deploySplit.kicker': 'Rally Phase',
  'screen.deploySplit.text':
    'Der Besitz eines Squads wird beim Aufteilen frei auf seine Half-Squads verteilt (ASLRB A1.31). Wähle für jede Waffe den Half-Squad, zu dem sie geht; das gilt nur, wenn der NTC bestanden wird.',
  'screen.deploySplit.first': 'Half-Squad 1',
  'screen.deploySplit.second': 'Half-Squad 2',
  'screen.deploySplit.roll': 'NTC würfeln',
  'screen.fortConfirm.title': 'Unbenutzte Befestigungs-Spielsteine',
  'screen.fortConfirm.kicker': 'Aufstellung',
  'screen.fortConfirm.text':
    'Jetzt zu bestätigen verwirkt, was noch in der Ablage liegt ({rule}): Spielsteine, die zu Beginn des Szenarios nicht aufgestellt sind, werden später nicht platziert.',
  'screen.fortConfirm.confirm': 'Trotzdem bestätigen',
  'screen.fortConfirm.back': 'Zurück zur Ablage',
  'screen.routAsk.title': 'Nach {hex} fliehen?',
  'screen.routAsk.warn':
    '{unit} würde ihre Flucht in {hex} beenden: von dort käme sie nicht weiter, und {hex} liegt neben {enemy}.',
  'screen.routAsk.warnIn':
    '{unit} würde ihre Flucht in {hex} beenden: von dort käme sie nicht weiter, und {hex} liegt neben {enemy} in {enemyHex}.',
  'screen.routAsk.rule':
    'Eine gebrochene Einheit, die die Rout Phase neben einer nicht gebrochenen Known Enemy Unit beendet, wird wegen Failure to Rout eliminiert (SK1 3.6).',
  'screen.routAsk.confirm': 'Dorthin fliehen und eliminiert werden',
  'screen.endAsk.offBoard': 'außerhalb der Karte',
  'screen.endAsk.anyway': 'Trotzdem: {label}',
  'screen.side.showWaiting': 'Befehlsleiste zeigen: die Partie wartet auf dich',
  'screen.side.show': 'Befehlsleiste zeigen',
  'screen.side.orders': 'Befehle',
  'screen.side.lobby': '← Lobby',
  'screen.side.undo': 'Rückgängig',
  'screen.side.askUndo': 'Deinen Gegner bitten, deine letzte Aktion zurückzunehmen',
  'screen.side.hideHint': 'Befehlsleiste ausblenden, um der Karte mehr Platz zu geben',
  'screen.side.hide': 'Befehlsleiste ausblenden',
  'screen.result.win': 'Sieg: {side}',
  'screen.result.draw': 'Unentschieden',
  'screen.resolving.who': 'Abhandlung',
  'screen.resolving.title': 'Die Würfel rollen',
  'screen.resolving.hint':
    'Der Spielplan folgt den Würfen, während sie aufgedeckt werden. Befehle sind wieder möglich, sobald der letzte angezeigt ist.',
  'screen.resolving.skipHint': 'Ergebnis jetzt zeigen (die Würfe bleiben im Würfelprotokoll)',
  'screen.resolving.skip': 'Zum Ergebnis springen ▸',
  'screen.panel.theirOrders': '{side} — ihre Befehle',
  'screen.panel.waitingOrders': '{side} — warte auf ihre Befehle',
  'screen.panel.yourOrders': '{side} — deine Befehle',
  'screen.panel.czAnswerOnMap':
    '{title}. Antworte auf der Karte bei {hex}: die Wahlmöglichkeiten liegen auf dem Hexfeld, bernsteinfarben umrandet.',
  'screen.panel.theirPlaced':
    '{placed} bisher platziert. Ihre Spielsteine erscheinen, sobald sie sie ablegen, blass, bis sie bestätigen.',
  'screen.panel.theirTray': 'Ihre zu platzierenden Einheiten',
  'screen.panel.theirTrayHint':
    'Was sie noch ablegen müssen. Ein bereits platzierter Spielstein ist abgedunkelt und zeigt sein Hexfeld.',
  'screen.panel.theirFortifyLocations':
    'Sie wählen ihre befestigten Locations, bevor sie ihre Einheiten aufstellen. Die Wahl ist geheim: nichts davon wird hier gezeigt, und eine Befestigung wird erst aufgedeckt, wenn sie eine Rolle spielt.',
  'screen.panel.theirFortifyBuildings':
    'Sie wählen ihre befestigten Gebäude, bevor sie ihre Einheiten aufstellen. Die Wahl ist geheim: nichts davon wird hier gezeigt, und eine Befestigung wird erst aufgedeckt, wenn sie eine Rolle spielt.',
  'screen.panel.watching': 'Du schaust dieser Partie zu.',
  'screen.panel.theyAct': 'Der Spielplan aktualisiert sich, sobald sie handeln.',
  'screen.panel.nowMoving':
    'Jetzt in Bewegung: {units} in {hex}, die dort warteten, als sich der Stapel teilte, mit ihren verbleibenden MF (SK1 3.3). Klicke ein Hexfeld an, um sie weiterzubewegen; Bewegung beenden stoppt sie für diese Phase.',
  'screen.panel.goingOn':
    'Nur {units} ziehen weiter: der nächste Schritt nimmt sie mit, und {waiting} warten in {hex}, um danach mit ihren verbleibenden MF zu ziehen (SK1 3.3). Hake jede Einheit an, um den Stapel zusammenzuhalten.',
  'screen.hwDraft.title': 'Menschenwelle',
  'screen.hwDraft.hint':
    '{leader} führt. Klicke deine Hexfelder auf der Karte an, um ihre Einheiten anzuhaken (eine Kette von drei oder mehr angrenzenden Hexfeldern, im Schnitt zwei MMC pro Hexfeld), ein gegnerisches Hexfeld als Ziel (eine Einheit muss es innerhalb von 8 Hexfeldern sehen), dann einen HW-Direction-Spielstein für die Hex Grain. Sage sie am Rad des Leaders an (ASLRB A25.23, A25.231).',
  'screen.hwDraft.mmc': {
    one: '{mmc} MMC in {count} Hexfeld (Schnitt {average}).',
    other: '{mmc} MMC in {count} Hexfeldern (Schnitt {average}).',
  },
  'screen.hwDraft.target': 'Ziel: {hex}.',
  'screen.hwDraft.noTarget': 'Ziel: noch keines.',
  'screen.hwDraft.grainChosen': {
    one: 'Hex Grain: gewählt ({count} Kandidat).',
    other: 'Hex Grain: gewählt ({count} Kandidaten).',
  },
  'screen.hwDraft.grainDrawn': {
    one: 'Hex Grain: {count} Kandidat auf der Karte eingezeichnet.',
    other: 'Hex Grain: {count} Kandidaten auf der Karte eingezeichnet.',
  },
  'screen.hwDraft.noGrain': 'Hex Grain: noch keine.',
  'screen.hwImpulse.title': 'Menschenwelle — Impuls {n}',
  'screen.hwImpulse.hint':
    'Richtung {hex}. Jede HW Unit tut eine Sache pro Impuls: grüne Locations sind Forward, bernsteinfarbene Side Locations mit einer gegnerischen Einheit, ein roter Ring markiert, wo sie hineinmuss (ASLRB A25.233); Aktionen im Hexfeld (hinauf oder hinunter, Stacheldraht, ein Entrenchment) und das Ablegen einer SW sind auf ihrem Rad. Eine Einheit mit nur einer Option bewegt sich von selbst. Dann darf der Verteidiger auf jede HW-Location feuern (ASLRB D14.32).',
  'screen.hwImpulse.progress': '{done} von {total} in diesem Impuls fertig.',
  'screen.hwImpulse.progressNow':
    '{done} von {total} in diesem Impuls fertig; jetzt {unit} (klicke ein anderes HW-Hexfeld an, um eine andere Einheit zu wählen).',
  'screen.hwImpulse.mfLeft': '{mf} MF übrig',
  'screen.hwImpulse.done': 'fertig',
  'screen.hwImpulse.stays': 'bleibt',
  'screen.banzaiDraft.clickTarget': 'Klicke das gegnerische Hexfeld an, auf das der Angriff zielt',
  'screen.banzaiDraft.title': 'Banzai Charge',
  'screen.banzaiDraft.hint':
    '{leader} führt. Ziel: {hex}. Hake die angreifenden Einheiten an oder klicke ihre Hexfelder auf der Karte an: eine Kette angrenzender, unbewegter japanischer Infanterie in Good Order. Nur eine von ihnen muss das Ziel innerhalb von 8 Hexfeldern sehen (SK4 8.1.8.6).',
  'screen.banzaiDraft.hintNoTarget':
    '{leader} führt. Ziel: klicke ein gegnerisches Hexfeld auf der Karte an. Hake die angreifenden Einheiten an oder klicke ihre Hexfelder auf der Karte an: eine Kette angrenzender, unbewegter japanischer Infanterie in Good Order. Nur eine von ihnen muss das Ziel innerhalb von 8 Hexfeldern sehen (SK4 8.1.8.6).',
  'screen.banzaiDraft.declare': 'Banzai!',
  'screen.banzaiImpulse.title': 'Banzai Charge — Impuls {n}',
  'screen.banzaiImpulse.hint':
    'Ziel {hex}. Jede Einheit bewegt sich in diesem Impuls ein Hexfeld (auf das Ziel zu, in ein gegnerisches Hexfeld, das nicht weiter davon entfernt ist, oder daneben); eine Einheit, die sich bewegt hat, wartet auf die anderen, dann darf der Gegner vor dem nächsten Impuls auf jedes Banzai-Hexfeld feuern. {moved} von {total} bewegt. Klicke ein grünes Hexfeld an, um {unit} zu bewegen, oder ein Banzai-Hexfeld, um eine andere Einheit zu wählen.',
  'screen.banzaiImpulse.hintNext':
    'Ziel {hex}. Jede Einheit bewegt sich in diesem Impuls ein Hexfeld (auf das Ziel zu, in ein gegnerisches Hexfeld, das nicht weiter davon entfernt ist, oder daneben); eine Einheit, die sich bewegt hat, wartet auf die anderen, dann darf der Gegner vor dem nächsten Impuls auf jedes Banzai-Hexfeld feuern. {moved} von {total} bewegt. Klicke ein grünes Hexfeld an, um die nächste Einheit zu bewegen, oder ein Banzai-Hexfeld, um eine andere Einheit zu wählen.',
  'screen.banzaiImpulse.mf': '{spent}/{allowance} MF',
  'screen.banzaiImpulse.moved': 'bewegt',
  'screen.banzaiImpulse.endHint': 'Den Angriff dieser Einheit neben dem Ziel beenden (SK4 8.1.8.6)',
  'screen.banzaiImpulse.end': 'Angriff hier beenden',
  'screen.onceDr.title': 'Zuerst {rule} abhandeln',
  'screen.onceDr.answerFirst': 'Beantworte diese Wahl, bevor die Phase weitergeht.',
  'screen.onceDr.rule':
    'Spielzug {turn}: der dr muss < {turn} sein. Er darf einmal pro Partie gemacht werden; wird er jetzt nicht gemacht, bleibt er für einen späteren Zug.',
  'screen.onceDr.ruleText': '{rule}: {text}',
  'screen.onceDr.skip': 'Nicht in diesem Zug',
  'screen.onceDr.roll': 'dr würfeln',
  'screen.leaderPtc.hint':
    '{leader}: 2W6 +1 gegen seine Moral; darüber ist er für diesen Spielerzug pinned.',
  'screen.leaderPtc.take': '1PTC ablegen',
  'screen.acq.hint':
    'Die Einheiten, die {gun} erfasst hatte, haben sich getrennt. Behalte den Acquired-Target-Spielstein auf einer von ihnen (SK4 6.10): klicke ein bernsteinfarbenes Hexfeld an oder wähle hier. Die anderen sind nicht mehr erfasst.',
  'screen.acq.keep': 'In {hex} behalten: {units}',
  'screen.czRtph.hint': {
    one: 'Vor dem gegnerischen Fluchtschritt: {units} sieht eine gebrochene gegnerische Einheit. Eine verdeckte Einheit wird in der Rout Phase ignoriert (SK4 8.3.4): lege das "?" jetzt ab, um eine Known Enemy Unit zu sein (DM, erzwungene Flucht, Interdiction), oder behalte es.',
    other:
      'Vor dem gegnerischen Fluchtschritt: {units} sehen eine gebrochene gegnerische Einheit. Eine verdeckte Einheit wird in der Rout Phase ignoriert (SK4 8.3.4): lege das "?" jetzt ab, um eine Known Enemy Unit zu sein (DM, erzwungene Flucht, Interdiction), oder behalte es.',
  },
  'screen.czRtph.keep': 'Verdeckung behalten',
  'screen.czRtph.drop': '"?" ablegen',
  'screen.fortifyPanel.intro':
    '{step} Deine Einheiten werden im nächsten Schritt platziert, sobald diese Wahl bestätigt ist; sie kann danach nicht mehr geändert werden.',
  'screen.fortifyPanel.stepLocations':
    'Schritt 1 der Aufstellung: zuerst die befestigten Locations wählen.',
  'screen.fortifyPanel.stepBuildings':
    'Schritt 1 der Aufstellung: zuerst die befestigten Gebäude wählen.',
  'screen.fortifyPanel.locHowTo':
    'Klicke ein grünes Gebäude-Hexfeld an, um sein Erdgeschoss zu befestigen (bernsteinfarben), erneut, um Ebene 1 hinzuzufügen (violett, wo das Haus eine hat: zuerst das Erdgeschoss, ASLRB B23.912), und noch einmal, um es zu löschen.',
  'screen.fortifyPanel.exactly': {
    one: 'Genau {count} Location: {chosen} gewählt.',
    other: 'Genau {count} Locations: {chosen} gewählt.',
  },
  'screen.fortifyPanel.upTo': {
    one: 'Bis zu {count} Location: {chosen} gewählt.',
    other: 'Bis zu {count} Locations: {chosen} gewählt.',
  },
  'screen.fortifyPanel.chosen': '{n} von {max}',
  'screen.fortifyPanel.then': 'Dann {label} in der oberen Leiste.',
  'screen.fortifyPanel.buildings': {
    one: 'Klicke bis zu {max} grünes Gebäude an, um es zu befestigen (erneut klicken macht es rückgängig), dann {label} in der oberen Leiste.',
    other:
      'Klicke bis zu {max} grüne Gebäude an, um sie zu befestigen (erneut klicken macht es rückgängig), dann {label} in der oberen Leiste.',
  },
  'screen.fortifyPanel.open': 'Die Szenariokarte nennt die Wahl: die andere Seite sieht sie.',
  'screen.fortifyPanel.secret': 'Die Wahl bleibt geheim, bis sie eine Rolle spielt.',
  'screen.fortifyPanel.pickLoc': 'Befestigt: {loc}',
  'screen.fortifyPanel.pickBuilding': 'Befestigt: Gebäude {building}',
  'screen.fortifyPanel.undo': 'Rückgängig',
  'screen.fortifyPanel.noLoc': 'Noch keine Location gewählt',
  'screen.fortifyPanel.noBuilding': 'Noch kein Gebäude gewählt',
  'screen.taskDialog.tickOne': 'Hake mindestens eine Einheit an',
  'screen.taskDialog.directs': 'führt',
  'screen.taskDialog.declare': 'Ansagen (TI)',
  'screen.kindleDialog.need': 'DR ≥ {need}',
  'screen.kindleDialog.needDrm': 'DR ≥ {need} ({drms})',
  'screen.kindleDialog.molHint':
    'Zuerst ein MOL Check; bei Erfolg +2 auf diesen Kindling-DR, bei Misserfolg geht der Versuch ohne DRM weiter; kein Risiko zu brechen (ASLRB A22.613)',
  'screen.kindleDialog.withMol': 'mit einem MOL',
  'screen.kindleDialog.title': '{hex} in Brand setzen',
  'screen.kindleDialog.titleLevel': '{hex} Ebene {level} in Brand setzen',
  'screen.kindleDialog.terrain': '{title}: {terrain}, Kindle # {n}.',
  'screen.kindleDialog.director': '{leader} führt (zuerst NTC; sein Modifikator wird umgekehrt).',
  'screen.kindleDialog.prepFire':
    'Jede angehakte Einheit wird unabhängig vom Ergebnis mit Prep Fire markiert; alle Versuche hier werden jetzt vorab bestimmt (ASLRB B25.11).',
  'screen.entrenchDialog.title': 'In {hex} eingraben',
  'screen.entrenchDialog.terrain': '{title}: {terrain}.',
  'screen.entrenchDialog.terrainEnt': '{title}: {terrain}, {name} hier.',
  'screen.entrenchDialog.terrainRoom': {
    one: '{title}: {terrain}, {name} hier (Platz für {count} weiteren Squad).',
    other: '{title}: {terrain}, {name} hier (Platz für {count} weitere Squads).',
  },
  'screen.entrenchDialog.dig':
    'Ein Final DR ≤ 5 gräbt ein Foxhole 1S und setzt den Grabenden hinein.',
  'screen.entrenchDialog.digGrow':
    'Ein Final DR ≤ 5 gräbt ein Foxhole 1S (vergrößert dieses um eine Stufe) und setzt den Grabenden hinein.',
  'screen.entrenchDialog.director':
    '{leader} führt jeden DR hier, ist TI und geht mit ihnen hinein.',
  'screen.entrenchDialog.ti':
    'Jede angehakte Einheit ist unabhängig vom Ergebnis für den Spielerzug TI (ASLRB B27.11, A4.8).',
  'screen.entrenchDialog.need': 'DR ≤ {need}',
  'screen.entrenchDialog.needDrm': 'DR ≤ {need} ({drms})',
  'screen.entrenchDialog.directs':
    'führt: {drm} auf jeden DR hier; TI, mit ihnen im Foxhole (ASLRB B27.11)',
  'screen.douse.noFlame': 'Hier ist keine Flamme mehr',
  'screen.douse.title': 'Das Feuer in {hex} bekämpfen',
  'screen.douse.titleLevel': 'Das Feuer in {hex} Ebene {level} bekämpfen',
  'screen.douse.hint':
    '{title}: Clearance-DR {drm} · ≤ 2 löscht · 3–6 Hampers in diesem Spielerzug. Die Einheiten sind für den Spielerzug TI; der DR wird sofort gemacht, ohne MF-Ausgabe, kein Feuer trifft sie also dabei; ein Misserfolg bringt einen Arbeitsmarker (ASLRB B24.72, B24.8).',
  'screen.douse.hintDrms':
    '{title}: Clearance-DR {drm} ({drms}) · ≤ 2 löscht · 3–6 Hampers in diesem Spielerzug. Die Einheiten sind für den Spielerzug TI; der DR wird sofort gemacht, ohne MF-Ausgabe, kein Feuer trifft sie also dabei; ein Misserfolg bringt einen Arbeitsmarker (ASLRB B24.72, B24.8).',
  'screen.douse.foughtHint':
    'Jede Einheit hier hat diese Flamme bereits bekämpft, oder keine darf sie bekämpfen (ASLRB B24.72)',
  'screen.douse.flame': 'Flamme {n}',
  'screen.douse.hampered': '(Hampered)',
  'screen.douse.fought': '— von diesen Einheiten bereits bekämpft',
  'screen.clearance.toward': 'Richtung {hex}',
  'screen.clearance.hexside': 'Hexseite {k}',
  'screen.clearance.wire': 'Stacheldraht in {hex} räumen',
  'screen.clearance.rubble': 'Trümmer in {hex} räumen',
  'screen.clearance.mines': 'Minenfeld in {hex} räumen',
  'screen.clearance.setDc': 'Set DC Clearance in {loc}',
  'screen.clearance.roadblock': 'Straßensperre aus {hex} entfernen',
  'screen.clearance.die':
    '{title}: Final DR ≤ 2 am Ende der CCPh · DRM {drm}, also ein DR von {max} oder weniger.',
  'screen.clearance.dieDrms':
    '{title}: Final DR ≤ 2 am Ende der CCPh · DRM {drm} ({drms}), also ein DR von {max} oder weniger.',
  'screen.clearance.ti':
    'Jede angehakte Einheit ist für den Spielerzug TI (ASLRB A4.8); ein Misserfolg bringt einen Arbeitsmarker (ASLRB {rule}, B24.8).',
  'screen.clearance.tiMines':
    'Jede angehakte Einheit ist für den Spielerzug TI (ASLRB A4.8); eine Original 12 (11 oder 12 bei Inexperienced) bewirkt Verlustreduzierung bei jedem Räumenden; Erfolg legt einen Trail Break: Eintritt über seine Hexseiten zu doppelten MF ohne Angriff, und sobald jede Hexseite überquert ist, sind die Minen weg; ein Misserfolg bringt einen Arbeitsmarker (ASLRB {rule}, B24.8).',
  'screen.clearance.tiHazardous':
    'Jede angehakte Einheit ist für den Spielerzug TI (ASLRB A4.8); bis zum DR gilt Hazardous Movement: -2 auf Angriffe gegen sie, kein FFMO/FFNAM (ASLRB A4.62); ein Misserfolg bringt einen Arbeitsmarker (ASLRB {rule}, B24.8).',
  'screen.clearance.tiRubble':
    'Jede angehakte Einheit ist für den Spielerzug TI (ASLRB A4.8); bis zum DR gilt Hazardous Movement: -2 auf Angriffe gegen sie, kein FFMO/FFNAM (ASLRB A4.62); sie geben alle ihre MF im Hexfeld aus, und Erfolg legt einen Trail Break: Eintritt über seine zwei Hexseiten zu den Kosten vor den Trümmern; ein Misserfolg bringt einen Arbeitsmarker (ASLRB {rule}, B24.8).',
  'screen.clearance.trailAcross': 'Trail Break über',
  'screen.clearance.hero': 'nimmt teil: -1 Held (ASLRB A15.24)',
  'screen.hdChoice.hint':
    '{firer} feuert auf {vehicle}. {label}. Hull Down nehmen oder stattdessen den TEM von {terrain} (+{tem} To Hit, jeder Treffer zählt)? (ASLRB B9.36, D4.2)',
  'screen.hdChoice.hullDown': 'Hull Down',
  'screen.hdChoice.inHex': 'im Hexfeld',
  'screen.hdChoice.inHexCap': 'Im Hexfeld',
  'screen.hdChoice.hdHint':
    'Nur ein Turmtreffer zählt; kein Case-Q-TEM, kein Height Advantage (ASLRB D4.2, D4.22)',
  'screen.hdChoice.hdNeed': 'Hull Down (Treffer bei {need} oder weniger)',
  'screen.hdChoice.temHint':
    'Der TEM im Hexfeld als To-Hit-DRM (Case Q); auch ein Wannentreffer zählt (ASLRB B9.36, D4.2)',
  'screen.hdChoice.tem': 'TEM {terrain} +{tem}',
  'screen.hdChoice.temNeed': 'TEM {terrain} +{tem} (Treffer bei {need} oder weniger)',
  'screen.gunDuel.hint':
    '{firer} sagt einen Schuss auf {vehicle} an (Gun-Duel-DRM {drm}). Mit einem Gun Duel auf den Schützen antworten? Der niedrigere Gun-Duel-DRM feuert zuerst; bei Gleichstand wird ausgewürfelt, beide To-Hit-DR zuerst (ASLRB C2.2401).',
  'screen.gunDuel.hintAgain':
    '{firer} sagt einen weiteren Schuss auf {vehicle} an (Gun-Duel-DRM {drm}, sein ROF eingerechnet). Mit einem weiteren Gun Duel antworten? Der aufgedruckte ROF jeder Seite zählt als negativer DRM (ASLRB C2.2401).',
  'screen.gunDuel.declareFirst': 'Gun Duel, {ammo} ({drm}): zuerst feuern',
  'screen.gunDuel.declareSecond': 'Gun Duel, {ammo} ({drm}): danach feuern',
  'screen.gunDuel.declareDrOff': 'Gun Duel, {ammo} ({drm}): auswürfeln',
  'screen.gunDuel.declareHint':
    'Bounding First Fire auf den Schützen ohne CA-Änderung; der als zweiter feuernde Schuss verfällt, wenn sein Schütze vorher eliminiert, gebrochen, stunned oder shocked wird (ASLRB C2.2401)',
  'screen.gunDuel.declareMgFirst': 'Gun Duel, {mgs} ({drm}): zuerst feuern',
  'screen.gunDuel.declareMgSecond': 'Gun Duel, {mgs} ({drm}): danach feuern',
  'screen.gunDuel.declareMgDrOff': 'Gun Duel, {mgs} ({drm}): auswürfeln',
  'screen.gunDuel.attackShot': '{weapon} {ammo}',
  'screen.gunDuel.attackPf': 'PF ({unit})',
  'screen.gunDuel.bffFirst': 'Gun Duel, {attack} ({drm}): zuerst feuern',
  'screen.gunDuel.bffDrOff': 'Gun Duel, {attack} ({drm}): auswürfeln',
  'screen.gunDuel.declareBffHint':
    'Defensive First Fire auf das Vehicle, bevor es MP ausgibt; der als zweiter feuernde Schuss verfällt, wenn sein Schütze vorher eliminiert, gebrochen, stunned oder shocked wird (ASLRB C5.33, C2.2401)',
  'screen.gunDuel.declineBffHint': 'Das Bounding First Fire des Vehicles wird jetzt abgehandelt',
  'screen.gunDuel.decline': 'Kein Gun Duel',
  'screen.gunDuel.declineHint':
    'Der Defensive-First-Fire-Schuss wird jetzt abgehandelt; das Vehicle darf später in seiner Bewegung noch feuern',
  'screen.multipleHit.hintRoll':
    '{weapon} hat {target} mit einem ursprünglichen Pasch getroffen: zwei Treffer (ASLRB C3.8). Den zweiten IFT-DR würfeln und einen der beiden nutzen, oder den ersten behalten? Ein gewürfelter DR gleich der gegnerischen SAN aktiviert dessen Scharfschützen, auch wenn er nicht genutzt wird (A14.1).',
  'screen.multipleHit.hintPick':
    '{weapon} hat {target} mit einem ursprünglichen Pasch getroffen: zwei Treffer (ASLRB C3.8). Welchen Effects-DR nutzt der Schuss?',
  'screen.multipleHit.roll': 'Zweiten DR würfeln',
  'screen.multipleHit.rollHint':
    'Einen zweiten IFT-DR würfeln und dann einen der beiden nutzen (ASLRB C3.8)',
  'screen.multipleHit.keep': 'Ersten behalten: {option}',
  'screen.multipleHit.keepHint':
    'Den ersten IFT-DR nutzen und keinen zweiten würfeln (Q&A zu ASLRB A14.1 & C3.8)',
  'screen.multipleHit.useFirst': 'Erster Treffer: {option}',
  'screen.multipleHit.useSecond': 'Zweiter Treffer: {option}',
  'screen.multipleHit.optionVtt': 'DR {dr}, {location} {facing}, TK {tk}: {result}',
  'screen.multipleHit.optionItt': 'DR {dr}: {result}',
  'screen.multipleHit.hull': 'Wanne',
  'screen.multipleHit.turret': 'Turm',
  'screen.multipleHit.tk.kill': 'Kill',
  'screen.multipleHit.tk.shock': 'Shock',
  'screen.multipleHit.tk.immobilized': 'Immobilized',
  'screen.multipleHit.tk.possibleShock': 'möglicher Shock',
  'screen.multipleHit.tk.stun': 'Stun',
  'screen.multipleHit.tk.none': 'keine Wirkung',
  'screen.multipleHit.tk.dud': 'Blindgänger',
  'screen.waRph.hintAttacker':
    'Ende der Rally Phase: beanspruche oder verzichte auf Wall Advantage über die Hexfeldmenüs deiner Einheiten neben einer Straßensperre, dann weiter (zuerst der ANGREIFER, dann der VERTEIDIGER; ASLRB B9.322).',
  'screen.waRph.hintDefender':
    'Ende der Rally Phase: beanspruche oder verzichte auf Wall Advantage über die Hexfeldmenüs deiner Einheiten neben einer Straßensperre, dann weiter (der VERTEIDIGER, nach dem ANGREIFER; ASLRB B9.322).',
  'screen.waRph.done': 'Wall Advantage erledigt',
  'screen.ovrEvade.hint':
    '{smc} in {hex} wird von {units} überrannt: bleiben und kämpfen (CC sofort nach dem First Fire) oder unbeschossen in ein Hexfeld entwischen, das der ANGREIFER wählt (ASLRB A4.151).',
  'screen.czOvr.hint':
    'Detection hat in {hex} nur einen {who} aufgedeckt: öffne sein Hexfeldmenü, um ihn zu überrennen oder zurückzugehen (ASLRB A12.15).',
  'screen.ovrPlace.hint': 'Setze {smc} in eines der bernsteinfarbenen Hexfelder (ASLRB A4.151).',
  'screen.tpbf.fallback': 'Pflicht-TPBF (A8.312)',
  'screen.tpbf.fire': 'Feuern (Pflicht, A8.312)',
  'screen.tpbf.fireSw': 'Mit jeder SW feuern ({sw})',
  'screen.tpbf.rule':
    'Die Einheiten in der betretenen Location müssen zuerst feuern (ASLRB A8.312): kein anderes First Fire und kein Passen, bis sie es getan haben.',
  'screen.wireDrop.hint':
    '{unit} hat beim Stacheldraht-Ausgangs-dr eine {dr} gewürfelt, mit {mf} MF übrig. Lass SW oben auf dem Stacheldraht zurück, um MF freizumachen, oder behalte sie und bleib für diese MPh oben hängen (ASLRB B26.4).',
  'screen.wireDrop.leave': '{sw} auf dem Stacheldraht zurücklassen',
  'screen.wireDrop.keep': 'Behalten (hängen bleiben)',
  'screen.breach.hintUnknown':
    'Falls {hex} eine Fortified Building Location ist, erzeugt das KIA eine Breach: die Feuerlinie verlief entlang einer Hexecke, wähle also, welche ihrer zwei Hexseiten gebreacht würde (ASLRB B23.9221). Ob sie es ist, bleibt geheim, bis es aufgedeckt wird (ASLRB B23.911).',
  'screen.breach.hint':
    'Das KIA in {hex} erzeugt eine Breach in der Fortified Building Location: die Feuerlinie verlief entlang einer Hexecke, wähle also, welche ihrer zwei Hexseiten gebreacht wird (ASLRB B23.9221).',
  'screen.breach.side': 'Die Seite von {hex}',
  'screen.setupTray.title': 'Zu platzierende Einheiten',
  'screen.setupTray.setupHint':
    'Wähle Spielsteine in der Ablage oder der Stapelkarte aus und klicke dann ein grünes Hexfeld an, oder ziehe sie dorthin. Eine Einheit nimmt ihre Waffen mit. Entferne den Haken bei der Einheit, um nur ihre Waffen zu bewegen. Klicke einen Stapel mehrmals an, um durch seine Spielsteine zu blättern. Ziehe einen platzierten Spielstein hierher zurück, um ihn zurückzunehmen. Esc hebt die Auswahl auf.',
  'screen.setupTray.setupGunHint':
    'Wähle Spielsteine in der Ablage oder der Stapelkarte aus und klicke dann ein grünes Hexfeld an, oder ziehe sie dorthin. Eine Einheit nimmt ihre Waffen mit. Entferne den Haken bei der Einheit, um nur ihre Waffen zu bewegen. Klicke einen Stapel mehrmals an, um durch seine Spielsteine zu blättern. Ziehe einen platzierten Spielstein hierher zurück, um ihn zurückzunehmen. Esc hebt die Auswahl auf. Eine Gun wählt ihre crew mit aus; entferne bei einem von beiden den Haken, um sie zu trennen. Klicke den Ring um eine platzierte Gun an, um ihr Schussfeld festzulegen.',
  'screen.setupTray.appearHint':
    'Stelle jede Einheit, die in diesem Zug erscheint, in einem grünen Hexfeld auf: den Kartenhexfeldern, die ihre Karte nennt (sie erscheint dort, ohne Rand zum Eintreten). Eine Waffe kommt in ein Hexfeld mit einer Einheit ihrer Gruppe, die sie dann trägt.',
  'screen.setupTray.appearSome':
    'Einheiten, die auf der Karte erscheinen, kommen in die grünen Kartenhexfelder, die ihre Karte nennt.',
  'screen.setupTray.enterHint':
    'Stelle alles, was in diesem Zug eintritt, in die Hexfelder außerhalb der Karte entlang seines Eintrittsrands (grün). Von dort treten sie in der Movement Phase in die Kartenhexfelder ein, die die Karte erlaubt (blau, wo sie sie nennt). Eine Waffe kommt in ein Hexfeld mit einer Einheit ihrer Gruppe, die sie dann trägt.',
  'screen.setupTray.reserve':
    'bis zu {mmc} MMC, {smc} SMC und {sw} SW dürfen hier unplatziert bleiben; sie treten in Zug {turn} am Rand {edges} ein.',
  'screen.setupTray.reserveLabel':
    '{label}: bis zu {mmc} MMC, {smc} SMC und {sw} SW dürfen hier unplatziert bleiben; sie treten in Zug {turn} am Rand {edges} ein.',
  'screen.setupTray.with': 'mit {unit}',
  'screen.setDcSetup.chooseDetonator':
    'Wähle den Zünder jeder gelegten DC: "Zünder…", dann einen Griff auf der Karte',
  'screen.setDcSetup.chooseDetonatorPlace':
    'Wähle den Zünder jeder gelegten DC: "Zünder…", dann einen Griff auf der Karte (platziere zuerst die Einheit: die Griffe sind auf deiner platzierten Infanterie)',
  'screen.setDcSetup.title': 'Gesetzte DC',
  'screen.setDcSetup.specialRule': 'Sonderregel',
  'screen.setDcSetup.hint':
    '{title} ({rule}: bis zu {count}): eine vor Spielbeginn in einer Location deines Aufstellungsbereichs gelegte DC, ab Zug 1 gezündet von der notierten Einheit, 2–6 Hexfelder entfernt in LOS, mit einem NTC: 36 FP mit -3, ohne TEM (ASLRB A23.7, A23.71).',
  'screen.setDcSetup.hintHidden':
    '{title} ({rule}: bis zu {count}, jede auf Wunsch versteckt): eine vor Spielbeginn in einer Location deines Aufstellungsbereichs gelegte DC, ab Zug 1 gezündet von der notierten Einheit, 2–6 Hexfelder entfernt in LOS, mit einem NTC: 36 FP mit -3, ohne TEM (ASLRB A23.7, A23.71). Eine versteckte sieht niemand sonst, bis sie Searched oder gezündet wird (A23.72).',
  'screen.setDcSetup.placed': 'Gesetzt in {loc}, Zünder {detonator}',
  'screen.setDcSetup.placedHidden': 'Gesetzt in {loc} (versteckt), Zünder {detonator}',
  'screen.setDcSetup.unitDc': 'DC von {unit}',
  'screen.setDcSetup.dc': 'DC',
  'screen.setDcSetup.inLoc': 'in {loc} · ▸ {detonator}',
  'screen.setDcSetup.detonatorHint':
    'Klicke dann den Griff an der Einheit an, die sie zündet (Esc oder ein Klick woanders schließt sie)',
  'screen.setDcSetup.detonator': 'Zünder…',
  'screen.setDcSetup.hidden': 'versteckt',
  'screen.setDcSetup.takeBack': 'Zurücknehmen',
  'screen.setDcSetup.setHint':
    'Klicke dann ein grünes Hexfeld an: die DC kommt in seine Boden-Location (ihr Rad verschiebt sie in eine andere Location des Hexfelds)',
  'screen.setDcSetup.clickHex': 'Klicke ein grünes Hexfeld an…',
  'screen.setDcSetup.set': 'Diese DC legen',
  'screen.setDcSetup.sendHint':
    'Die gelegten DC und ihre Zünder jetzt senden; die Einheiten folgen mit Aufstellung bestätigen',
  'screen.setDcSetup.send': 'DC legen',
  'screen.setupDeploy.refused': 'Squads aufteilen: {why}',
  'screen.setupDeploy.quota':
    'Squads aufteilen ({rule}: bis zu {max} von {total}, kostenlos, ohne Leader oder Task Check; {used} geteilt). Ein Squad behält Hexfeld und Waffen in seiner ersten Hälfte; die zweite kommt in die Ablage; jeder darf danach die Waffen des anderen erhalten. Rückgängig nimmt eine Teilung zurück.',
  'screen.setupDeploy.unitIn': '{unit} in {hex}',
  'screen.setupDeploy.aslHint': 'Diesen Squad durch zwei Half-Squads ersetzen (ASLRB A2.9)',
  'screen.setupDeploy.asl': 'In 2 HS aufteilen',
  'screen.setupDeploy.rule':
    '{rule}: du darfst beim Aufstellen bis zu {max} Squads in je zwei Half-Squads teilen ({used} von {total} geteilt). Ein Squad behält Hexfeld und Waffen in seiner ersten Hälfte; die zweite kommt in die Ablage. Rückgängig nimmt eine Teilung zurück.',
  'screen.setupDeploy.usmc':
    'SK4 8.4: ein 7-6-8 des U.S. Marine Corps in Good Order darf sich beim Aufstellen in zwei 3-4-8-Half-Squads teilen. Der Squad behält Hexfeld und Waffen in seiner ersten Hälfte; die zweite kommt in die Ablage. Rückgängig nimmt eine Teilung zurück.',
  'screen.setupDeploy.skHint': 'Diesen Squad durch zwei Half-Squads ersetzen',
  'screen.setupDeploy.sk': 'in 2 HS teilen',
  'screen.caFacing.hint':
    'Ausrichtung von {unit} in {hex}: klicke ein Segment des Rings um sein Hexfeld an, um sein Schussfeld entlang dieser Hexecke auszurichten (zeige auf eines für eine Vorschau des Schussfelds).',
  'screen.caFacing.turret':
    'Turmausrichtung von {unit} in {hex}: klicke ein Segment des Rings um sein Hexfeld an, um sein Turm-Schussfeld entlang dieser Hexecke auszurichten (zeige auf eines für eine Vorschau des Schussfelds).',
  'screen.caFacing.later': 'Später',
  'screen.setupGuns.entry': '{gun} in {hex}: {arc}',
  'screen.setupGuns.needsCa': 'braucht ein Schussfeld',
  'screen.hiddenSetup.forces':
    '{rule}: {groups} stellen versteckt auf: die Engine hält sie und ihre Waffen von der Karte des Gegners fern, bis sie feuern oder sich bewegen oder eine gegnerische Einheit ihr Hexfeld betritt oder zu betreten versucht (oder sie in Open Ground sieht).',
  'screen.hiddenSetup.forcesTerrain':
    '{rule}: {groups} stellen überall dort versteckt auf, wo sie in Verdeckungsgelände platziert werden (Dschungel, Bambus, Kunai, Palmen, Hütten), anderswo offen: die Engine hält sie und ihre Waffen von der Karte des Gegners fern, bis sie feuern oder sich bewegen oder eine gegnerische Einheit ihr Hexfeld betritt oder zu betreten versucht (oder sie in Open Ground sieht).',
  'screen.hiddenSetup.list': 'Versteckt: {units}.',
  'screen.hiddenSetup.lead': '{rule}: {how}',
  'screen.hiddenSetup.leadQuota': '{rule}: {quota} {how}',
  'screen.hiddenSetup.quota':
    'bis zu {se} an MMC ({used} genutzt; Leader bei ihnen, Guns mit HIP frei) dürfen versteckt aufstellen:',
  'screen.hiddenSetup.se': { one: '{count} Squad-Äquivalent', other: '{count} Squad-Äquivalente' },
  'screen.hiddenSetup.byDefault':
    'platzierte Einheiten stellen mit ihren Waffen versteckt auf, fern der Karte des Gegners, bis sie feuern oder sich bewegen oder eine gegnerische Einheit sie findet. Rechtsklick auf einen Stapel und {label} wählen, um ihn zu zeigen.',
  'screen.hiddenSetup.byDefaultOutside':
    'außerhalb von Open Ground platzierte Einheiten stellen mit ihren Waffen versteckt auf, fern der Karte des Gegners, bis sie feuern oder sich bewegen oder eine gegnerische Einheit sie findet. Rechtsklick auf einen Stapel und {label} wählen, um ihn zu zeigen.',
  'screen.hiddenSetup.onRequest':
    'Rechtsklick auf einen Stapel und {label} wählen, um ihn und seine Waffen von der Karte fernzuhalten, bis er feuert oder sich bewegt oder eine gegnerische Einheit ihn findet.',
  'screen.hiddenSetup.onRequestOutside':
    'Rechtsklick auf einen Stapel außerhalb von Open Ground und {label} wählen, um ihn und seine Waffen von der Karte fernzuhalten, bis er feuert oder sich bewegt oder eine gegnerische Einheit ihn findet.',
  'screen.concealSetup.asl':
    'Verdeckung (ASLRB A12.12): deine OB hat {counters} ({used} genutzt), platziert in Gelände, das auf der Terrain Chart rot aufgeführt ist (ein Wald- oder Obstgartenstraßen-Hexfeld für ein Vehicle, A12.2): Rechtsklick auf einen Stapel dort und {label} wählen, oder Attrappenstapel hinzufügen (A12.11).',
  'screen.concealSetup.sk':
    'Verdeckung (SK4 8.3): deine OB hat {counters} ({used} genutzt), einen pro Stapel, der in Verdeckungsgelände aufgestellt ist (Dschungel, Palmen, Kunai, Bambus, Hütten, Gebäude): Rechtsklick auf einen Stapel dort und {label} wählen.',
  'screen.concealSetup.counters': {
    one: '{count} „?“-Spielstein',
    other: '{count} „?“-Spielsteine',
  },
  'screen.concealSetup.conceal': 'Verdecken',
  'screen.setupProgress.hint':
    '{placed} platziert · {confirm} in der oberen Leiste, sobald alle liegen, oder Rechtsklick auf die Karte, um zu bestätigen oder den Rest automatisch zu platzieren.',
  'screen.setupProgress.hintReserve':
    '{placed} platziert · {confirm} in der oberen Leiste, sobald alle liegen (oder der Rest in Reserve bleibt), oder Rechtsklick auf die Karte, um zu bestätigen oder den Rest automatisch zu platzieren.',
  'screen.dcPending.title': 'DC-Platzierung:',
  'screen.dcPending.into': '{placer} platziert eine DC in {loc}.',
  'screen.dcPending.intoVehicle': '{placer} platziert eine DC in {loc} gegen {vehicle}.',
  'screen.dcPending.breach':
    '{placer} platziert eine DC, um von {loc} aus eine Breach in {hex} zu erzeugen.',
  'screen.dcPending.breachVehicle':
    '{placer} platziert eine DC, um von {loc} aus eine Breach in {hex} zu erzeugen, gegen {vehicle}.',
  'screen.dcPending.rule':
    'Sie wird nur platziert, wenn der Platzierende nach deinem Defensive First Fire noch nicht gebrochen und nicht pinned ist (SK4 4.3): feuere jetzt auf ihn, um es zu verhindern.',
  'screen.fireLane.hint':
    'Fire Lane des {mg} platzieren: zeige auf ein umrandetes Hexfeld auf einer beleuchteten Grain, um seine FP zu sehen, klicke zum Wählen (L/R wählt die Seite einer Alternate Hex Grain), dann ✓ Platzieren auf der Karte. Rechtsklick oder Esc bricht ab (ASLRB A9.22, A9.221).',
  'screen.rofResidual.hint':
    '{weapons} hat ihren Rate of Fire behalten, und in {hex} gibt es nichts mehr zu beschießen. Behalte den ROF (die Waffe bleibt unmarkiert und darf in dieser Phase erneut feuern) oder verzichte darauf, um die Residual FP des Angriffs dort für die nächste eintretende Einheit zu hinterlassen (SK1 3.3.1).',
  'screen.rofResidual.hintYours':
    'Deine Waffe hat ihren Rate of Fire behalten, und in {hex} gibt es nichts mehr zu beschießen. Behalte den ROF (die Waffe bleibt unmarkiert und darf in dieser Phase erneut feuern) oder verzichte darauf, um die Residual FP des Angriffs dort für die nächste eintretende Einheit zu hinterlassen (SK1 3.3.1).',
  'screen.pfPanel.title': 'Panzerfaust',
  'screen.pfPanel.aimingAt': 'Ziel',
  'screen.pfPanel.aimVehicle': 'ein Vehicle (HEAT To Kill 31)',
  'screen.pfPanel.aimInfantry':
    'Infanterie in einem Gebäude oder eine Gun (16 FP auf eine Einheit)',
  'screen.pfPanel.fromBuilding': 'Aus dem Gebäude',
  'screen.pfPanel.backblast': 'Backblast auf das Hexfeld (1 FP, farbiger dr)',
  'screen.pfPanel.noBackblast': '+2 To Hit, kein Backblast',
  'screen.pfPanel.check': 'PF Check',
  'screen.pfPanel.needs': 'benötigt {need}',
  'screen.pfPanel.toHit': 'To Hit',
  'screen.pfPanel.shotsLeft': 'Verbleibende Schüsse',
  'screen.pfPanel.shotsOf': '{left} von {cap}',
  'screen.pfPanel.hintMoving':
    'Rechtsklick auf den sich bewegenden Stapel und {label} wählen. Zuerst kommt der Check: ≥ 4 findet keine PF (die Einheit hat nicht gefeuert und kein Schuss ist verbraucht), eine ursprüngliche 6 pinnt sie.',
  'screen.pfPanel.hintTarget':
    'Rechtsklick auf das Zielhexfeld und {label} wählen. Zuerst kommt der Check: ≥ 4 findet keine PF (die Einheit hat nicht gefeuert und kein Schuss ist verbraucht), eine ursprüngliche 6 pinnt sie.',
  'screen.composer.target': 'Ziel',
  'screen.composer.firing': 'Feuernd',
  'screen.composer.directedBy': 'Geführt von',
  'screen.composer.noLeader': 'kein Leader',
  'screen.composer.spray': '{hex} und {other} (Spraying Fire, A9.5)',
  'screen.composer.readyMoving':
    'Markiert und bereit: klicke den sich bewegenden Stapel an, um zu schießen. Rechtsklick auf einen anderen deiner Stapel fügt ihn der Fire Group hinzu (mit Angabe seines Leaders, wenn das Feuer geführt wird), auf den feuernden Stapel bricht ab.',
  'screen.composer.readyEnemy':
    'Markiert und bereit: klicke das gegnerische Hexfeld an, um zu schießen. Rechtsklick auf einen anderen deiner Stapel fügt ihn der Fire Group hinzu (mit Angabe seines Leaders, wenn das Feuer geführt wird), auf den feuernden Stapel bricht ab.',
  'screen.composer.howToFire':
    'Rechtsklick auf deinen Stapel (oder gedrückt halten) und {fire} wählen (auf Wunsch von einem Leader geführt), oder {gun} für eine Gun. Entferne zuerst Haken bei Einheiten in der Stapelkarte, um nur mit einigen zu feuern.',
  'screen.composer.fireGun': 'Gun feuern…',
  'screen.composer.orPass': 'Oder passen (obere Leiste oder P).',
  'screen.moveComposer.start':
    'Rechtsklick auf einen Stapel und {move} wählen, oder {moveAs} Double Time (CX) oder Assault Movement. Hake Einheiten in der Stapelkarte an, um nur einige zu bewegen. Dann klicke die grünen Hexfelder an.',
  'screen.moveComposer.exitHint':
    'Einheiten verlassen die Karte über die violetten Hexfelder: bewege einen Stapel auf eines, dann klicke das grüne Hexfeld jenseits des Kartenrands an, damit der ganze Stapel die Karte verlässt.',
  'screen.moveComposer.moving': 'In Bewegung',
  'screen.moveComposer.mpLeft': 'MP übrig',
  'screen.moveComposer.leftOf': '{left} von {allowance}',
  'screen.moveComposer.leftOfSpent': '{left} von {allowance} · {spent} ausgegeben',
  'screen.moveComposer.status': 'Status',
  'screen.moveComposer.stopped': 'gestoppt',
  'screen.moveComposer.started': 'fährt',
  'screen.moveComposer.notStarted': 'nicht gestartet',
  'screen.moveComposer.dummyAs': 'ein ⅝"-Attrappenstapel, der sich als {name} bewegt',
  'screen.moveComposer.vca': 'VCA {spine}',
  'screen.moveComposer.turret': 'Turm {spine}',
  'screen.moveComposer.delay': 'Delay',
  'screen.moveComposer.delayHint':
    'MP im Stand ausgeben: eine Defensive-First-Fire-Gelegenheit für das gesamte Delay; die MP zählen für den Bounding-First-Fire-DRM',
  'screen.moveComposer.delayAllHint': 'Die restlichen MP hier als Delay ausgeben',
  'screen.moveComposer.delayAll': 'alle {left}',
  'screen.moveComposer.mp': 'MP',
  'screen.moveComposer.go': 'Los',
  'screen.moveComposer.bffMg': 'Bounding First Fire mit den MGs: klicke das Zielhexfeld an.',
  'screen.moveComposer.stoppedHint':
    '{title} Rechtsklick auf das Vehicle und {start}, bevor du die Wanne drehst oder weiterfährst (ASLRB D2.12: ein Vehicle, das nicht in Motion ist, zahlt einen Start-MP, um ein Hexfeld zu betreten oder seinen VCA zu ändern).',
  'screen.moveComposer.stoppedTitle': 'Gestoppt:',
  'screen.moveComposer.drive':
    'Klicke ein grünes Hexfeld voraus an, um weiterzufahren (innerhalb des Vehicle-Schussfelds).',
  'screen.moveComposer.enterHex':
    'Wenn verfügbar, nutze {enterHex} oben, um ein Ziel zu wählen und beim Eintritt mehr als das Minimum auszugeben (SK4 3.3.2).',
  'screen.moveComposer.turn':
    'Die {hull}-Griffe neben dem Vehicle drehen die Wanne (1 MP pro Hexecke) und die {turret}-Griffe den Turm (kostenlos); oder klicke ein benachbartes Hexfeld außerhalb des Schussfelds an, um die Wanne dorthin zu drehen, oder drücke {q}/{e} und {a}/{d}.',
  'screen.moveComposer.hullHandles': 'WANNE',
  'screen.moveComposer.turretHandles': 'TURM',
  'screen.moveComposer.vehicleMenu':
    'Rechtsklick auf das Vehicle, um zu {stop}, {ceBu} zu wechseln, {bff} zu feuern oder {end}.',
  'screen.moveComposer.stop': 'stoppen',
  'screen.moveComposer.ceBu': 'CE/BU',
  'screen.moveComposer.bff': 'Bounding First Fire',
  'screen.moveComposer.endTheMove': 'die Bewegung zu beenden',
  'screen.moveComposer.delayHow':
    'Gestoppt darf es beliebig viele MP am Stück als {delay} ausgeben ({s} für 1 MP, oder die Delay-Zeile oben); ein Vehicle, das nie stoppt, endet in Motion (SK4 3.3.2).',
  'screen.moveComposer.mode': 'Modus',
  'screen.moveComposer.assaultHint':
    'SK1 3.3: höchstens ein Hexfeld, und die Bewegung darf nicht alle MF einer Einheit verbrauchen; kein FFNAM gegen sie',
  'screen.moveComposer.doubleTimeHint':
    'SK1 3.3: +2 MF; die Einheiten sind ab Beginn der Bewegung CX',
  'screen.moveComposer.assault': 'Assault Movement (1 Hex, 1 MF behalten)',
  'screen.moveComposer.doubleTime': 'Double Time (+2 MF, CX)',
  'screen.moveComposer.mfLeft': 'MF übrig',
  'screen.moveComposer.roadBonus':
    '(+1 für einen Straßenschritt: jede bisherige Hexseite ist Straße, SK1 1.1.1)',
  'screen.moveComposer.smoke': 'Smoke',
  'screen.moveComposer.smokeNotTried': 'noch nicht versucht',
  'screen.moveComposer.smokeTried': 'versucht (einmal pro Einheit und MPh)',
  'screen.moveComposer.smokeTriedBy': 'versucht von {tried}; {rest} dürfen es noch versuchen',
  'screen.moveComposer.woodsRoad': 'Waldstraße',
  'screen.moveComposer.woodsRoadRoad':
    'Auf der Straße: kein Wald-TEM und -1 FFMO gegen einen Schützen, der sie nicht durch die Bäume sieht',
  'screen.moveComposer.woodsRoadWoods': 'Im Wald: +1 Wald-TEM',
  'screen.moveComposer.orchardRoad': 'Obstgartenstraße',
  'screen.moveComposer.orchardRoadRoad':
    'Auf der Straße: -1 FFMO gegen einen Schützen, dessen LOS auf der Straße bleibt',
  'screen.moveComposer.orchardRoadOrchard': 'Im Obstgarten: kein FFMO, kein Straßenbonus',
  'screen.moveComposer.bypass': {
    one: '{hex} · {sides} ({count} Hexseite) · {cost} MF',
    other: '{hex} · {sides} ({count} Hexseiten) · {cost} MF',
  },
  'screen.moveComposer.nextIn': 'Als Nächstes in {hex}',
  'screen.moveComposer.bypass2nd': 'eine 2. Hexseite kostet nichts weiter',
  'screen.moveComposer.bypass3rd':
    'eine 3. Hexseite verdoppelt den Bypass von {hex} auf {mf} MF: +{base} MF (ASLRB A4.31)',
  'screen.moveComposer.bypassMore':
    'weitere Hexseiten kosten nichts weiter (die Verdopplung ist bezahlt)',
  'screen.moveComposer.mustLeave': 'Muss weiter',
  'screen.moveComposer.mustLeaveEnter':
    'darf seine Bewegung nicht im Bypass beenden (ASLRB A4.32): {hex} betreten ({mf} MF)',
  'screen.moveComposer.mustLeaveOr':
    'darf seine Bewegung nicht im Bypass beenden (ASLRB A4.32): {hex} betreten ({mf} MF) oder nach {exits} ziehen',
  'screen.moveComposer.stuck': {
    one: '{units} hat keine MF mehr für irgendein Hexfeld von hier.',
    other: '{units} haben keine MF mehr für irgendein Hexfeld von hier.',
  },
  'screen.moveComposer.leaveStuck': {
    one: 'Hier lassen, mit {rest} weiter',
    other: 'Hier lassen, mit {rest} weiter',
  },
  'screen.moveComposer.exitUnitHint':
    'Die Karte hier verlassen (kostet die MF für den Eintritt ins Hexfeld außerhalb der Karte)',
  'screen.moveComposer.manhandle':
    'Manhandling von {gun}: klicke ein grünes Hexfeld an, um sie dorthin zu schieben, in der aktuellen oder einer neuen Ausrichtung (doppelte MF, ein DR gegen M{m}). Rechtsklick auf den Stapel, um {end}.',
  'screen.moveComposer.endItsMove': 'seine Bewegung zu beenden',
  'screen.manhandle.push': 'Die Gun nach {hex} schieben',
  'screen.manhandle.pushHint':
    'Die Gun behält ihr Schussfeld. Doppelte MF, ein DR gegen ihre M# (SK4 6.5)',
  'screen.manhandle.pushTurn': 'Die Gun nach {hex} schieben und drehen',
  'screen.manhandle.pushTurnHint':
    'Wähle ihr neues Schussfeld am Ring, dann wird geschoben: die Gun dreht sich nur, wenn das Schieben gelingt (SK4 6.5)',
  'screen.manhandle.turnNote':
    'sie in dieser Ausrichtung nach {hex} schieben, wenn das Schieben gelingt',
  'screen.moveComposer.everyPush': 'Jedes Schieben hier: {drms}.',
  'screen.moveComposer.noLaborCx': 'kein Arbeitsmarker-, CX-, Helfer- oder Low-Ammo-DRM',
  'screen.moveComposer.pushRoadblock':
    'Eine überquerte bekannte Straßensperren-Hexseite fügt +2 hinzu (ASLRB C10.3).',
  'screen.moveComposer.dashTo':
    'Dash nach {hex} (ASLRB A4.63): mehr als ein Weg führt dorthin; klicke das bernsteinfarbene Straßenhexfeld an, um es zu überqueren, oder eine nummerierte Ecke eines Waldstraßen- oder Gebäudestraßen-Hexfelds, um sein Hindernis im Bypass zu umgehen (Q&A zu A4.63). Der Stapel tritt sofort in die Straßen-Location, und sein nächster Schritt kann nur {hex} sein. Ein anderes bernsteinfarbenes Hexfeld ändert das Zielhexfeld; Esc geht zurück.',
  'screen.moveComposer.dash':
    'Dash (ASLRB A4.63): klicke ein bernsteinfarbenes Hexfeld jenseits der Straße an, um den Dash dorthin anzusagen; der Stapel tritt sofort auf die Straße, und sein nächster Schritt kann nur dieses Hexfeld sein. Esc zum Abbrechen.',
  'screen.moveComposer.click': 'Klicke grüne Hexfelder an, um zu ziehen.',
  'screen.moveComposer.clickExit':
    'Klicke grüne Hexfelder an, um zu ziehen; von einem violetten Hexfeld kann der Stapel die Karte verlassen: klicke das grüne Hexfeld jenseits des Kartenrands an, oder Rechtsklick auf den Stapel und Karte verlassen wählen.',
  'screen.moveComposer.menu':
    'Rechtsklick auf den Stapel, um {end}, Smoke einzusetzen, eine DC zu platzieren, eine SW zu bergen oder die Karte zu verlassen.',
  'screen.moveComposer.menuLeave':
    'Rechtsklick auf den Stapel, um {end}, einige Einheiten zurückzulassen (zuerst anhaken), Smoke einzusetzen, eine DC zu platzieren, eine SW zu bergen oder die Karte zu verlassen.',
  'screen.moveComposer.smokePlan':
    'Gemeinsamer Wurf, {mf} MF für den ganzen Stapel: {throws}. Der Verteidiger darf auf den Stapel feuern, sobald alle gewürfelt sind.',
  'screen.moveComposer.smokeNext':
    'Klicke das {kind}-Zielhexfeld (bernsteinfarben) für {unit} an ({kind}-dr ≤ {need}): 1 MF in dieses Hexfeld, 2 MF in ein benachbartes, für den ganzen Stapel.',
  'screen.moveComposer.smokeNextAsl':
    'Klicke das {kind}-Zielhexfeld (bernsteinfarben) für {unit} an ({kind}-dr ≤ {need}): 1 MF in die eigene Location des Stapels, 2 MF in jede andere, für den ganzen Stapel.',
  'screen.moveComposer.smokeAnother':
    'Eine andere Einheit wirft als Nächste, wenn ihr Griff beim Stapel angeklickt wird.',
  'screen.moveComposer.smokeOthers':
    'Andere Einheiten dürfen dann für dieselben MF werfen (ASLRB A4.2).',
  'screen.moveComposer.smokeKinds': '"Smoke…" und "WP…" am Rad ändern die Art des nächsten Wurfs.',
  'screen.moveComposer.smokeReach':
    'Ein Hexfeld, das die Granaten nicht erreichen, sagt, warum; Esc geht zurück zur Bewegung.',
  'screen.moveComposer.smokeThrow':
    'WERFEN, beim Stapel auf der Karte, würfelt sie; Esc nimmt sie zurück.',
  'screen.moveComposer.dcTarget':
    'Klicke das DC-Zielhexfeld an (bernsteinfarben; ein gegnerisches AFV dort ist das Ziel).',
  'screen.rallyComposer.hint':
    'Rechtsklick auf einen Stapel mit gebrochenen Einheiten, um sie zu sammeln, Waffen zu bergen oder Gegenstände zu übergeben.',
  'screen.rallyComposer.selfRally': '{unit} darf sich selbst sammeln',
  'screen.rallyComposer.rally': '{leader} kann {unit} sammeln',
  'screen.routComposer.routing': 'Flüchtend',
  'screen.routComposer.refigured':
    'Ihr Ziel wird von hier aus neu bestimmt (ASLRB A10.51; das Protokoll sagt, warum): bestimme das neue, ein beleuchtetes Hexfeld auf der Karte (eine Gebäudeebene über ihren Griff) oder über ihr Rad.',
  'screen.routComposer.mayStop':
    'Sie darf ihre Flucht hier beenden oder direkt in ein anderes Gebäude- oder Waldhexfeld weiterziehen (SK1 3.6).',
  'screen.routComposer.stopWhy':
    '{why}. Klicke ein bernsteinfarbenes Hexfeld an, um weiterzufliehen.',
  'screen.routComposer.notReachedEnds':
    'Sie hat noch kein Gebäude- oder Waldhexfeld erreicht, in dem sie enden darf ({ends}, markiert mit FLUCHTZIEL): klicke ein bernsteinfarbenes Hexfeld an, um weiterzufliehen. Open Ground in Sicht eines feuerfähigen Gegners bedeutet Interdiction.',
  'screen.routComposer.notReached':
    'Sie hat noch kein Gebäude- oder Waldhexfeld erreicht, in dem sie enden darf (markiert mit FLUCHTZIEL): klicke ein bernsteinfarbenes Hexfeld an, um weiterzufliehen. Open Ground in Sicht eines feuerfähigen Gegners bedeutet Interdiction.',
  'screen.routComposer.stopHere': 'Hier anhalten',
  'screen.routComposer.endHereHint':
    'Durch das Minenfeld zur HS reduziert: sie darf ihre Flucht fortsetzen oder hier beenden (ASLRB B28.413)',
  'screen.routComposer.endHere': 'Flucht hier beenden',
  'screen.routComposer.designate':
    'Bestimme zuerst ihr Ziel (ASLRB A10.51): die zulässigen sind mit ihren MF beleuchtet, eine Gebäudeebene über den Griff auf ihrem Hexfeld. Zeige auf eines, um den Weg dorthin und mögliche Interdiction zu sehen; klicke es an, um es zu bestimmen. Sie muss dann versuchen, es zu erreichen: die bernsteinfarbenen Hexfelder sind die Schritte, die das noch können.',
  'screen.routComposer.hint':
    'Mit {must} markierte Einheiten müssen fliehen (rot auf der Karte). Klicke eine gebrochene Einheit und dann ein bernsteinfarbenes Hexfeld an, um sie Hexfeld für Hexfeld zu bewegen, oder Rechtsklick auf ihr Hexfeld. Sie muss das nächste Gebäude oder den nächsten Wald ansteuern (markiert mit FLUCHTZIEL): den Weg dorthin wählst du. Zeige auf ein Hexfeld, um zu sehen, warum es gesperrt ist.',
  'screen.routComposer.mustRout': 'muss fliehen',
  'screen.routComposer.oneAtATime':
    '{title} (SK1 3.6; nur ein Leader darf mit einer mitgehen): die erste ausgewählte, die in das angeklickte Hexfeld ziehen kann, bricht auf, und die anderen warten, bis ihre Flucht vorbei ist.',
  'screen.routComposer.oneAtATimeTitle': 'Gebrochene Einheiten fliehen einzeln',
  'screen.routComposer.done': 'fertig',
  'screen.routComposer.notOver': 'flüchtend — noch nicht vorbei',
  'screen.routComposer.mustRoutReason': 'muss fliehen — {reason}',
  'screen.routComposer.staysNoDm': 'bleibt — kein DM',
  'screen.routComposer.staysMelee': 'bleibt — im Handgemenge',
  'screen.routComposer.mayRout': 'darf fliehen',
  'screen.routComposer.escortHint':
    'Ein Good-Order-Leader darf mit der Einheit fliehen: sein DRM hilft beim Interdiction-Moraltest, aber er stirbt, wenn dieser misslingt (SK1 3.6)',
  'screen.routComposer.goesAlong': '{leader} geht mit',
  'screen.routComposer.noBroken': 'Keine gebrochenen Einheiten',
  'screen.routComposer.lowCrawlHint':
    'Eine Flucht um ein Hexfeld, die die gesamten MF verbraucht und nicht interdicted werden kann; sie muss trotzdem das nächste Gebäude oder den nächsten Wald ansteuern (SK1 3.6)',
  'screen.routComposer.lowCrawl': 'Low Crawl',
  'screen.routComposer.lowCrawlOn':
    '— ein Klick auf ein bernsteinfarbenes Hexfeld macht dorthin einen Low Crawl',
  'screen.advanceComposer.hint':
    'Wähle Einheiten (klicke sie an, oder Rechtsklick auf den Stapel und {label} wählen) und klicke ein angrenzendes grünes Hexfeld an.',
  'screen.ccComposer.hex':
    'Rechtsklick auf ein Nahkampf-Hexfeld (rot auf der Karte) und {label} wählen: {hexes}. Du wählst die Reihenfolge.',
  'screen.ccComposer.announce':
    'Vor den Ansagen in {hex} kündige in der Leiste an: ziehe eine Einheit in deine Rückzugszone, um sich aus dem Handgemenge zurückzuziehen (ASLRB A11.2), einen Leader in die Solo-Zone, um allein anzugreifen (A11.14). Eine gebrochene Einheit muss sich zurückziehen (A11.16).',
  'screen.ccComposer.withdrawInfiltration':
    'Infiltration (ASLRB A11.22): ziehe eine Einheit in deine Rückzugszone (oder klicke sie dort an), dann klicke ihre Location auf der Karte an; die erreichbaren sind beleuchtet.',
  'screen.ccComposer.withdraw':
    'Der Nahkampf ist vorbei: ziehe eine Einheit in deine Rückzugszone (oder klicke sie dort an), dann klicke ihre Location auf der Karte an; die erreichbaren sind beleuchtet.',
  'screen.ccComposer.arrange':
    'Vor dem Nahkampf in {hex} darfst du in der Leiste einen Leader auf einen deiner Squads ziehen: er greift mit der Einheit an und verteidigt mit ihr, mit der er gestapelt ist.',
  'screen.ccComposer.declare':
    'Ziehe deine Einheiten und ihre Ziele in der Leiste zu Angriffsgruppen und lege sie dann fest. Jede Einheit greift einmal an und wird einmal angegriffen (SK1 3.8).',
  'screen.ccComposer.declareOvr':
    '{title}, in der MPh: Ziehe deine Einheiten und ihre Ziele in der Leiste zu Angriffsgruppen und lege sie dann fest. Jede Einheit greift einmal an und wird einmal angegriffen (SK1 3.8).',
  'screen.ccComposer.ovrTitle': 'Infanterie-Overrun-CC (A4.152)',
  'screen.endHint.press': 'Drücke {label} in der oberen Leiste.',
  'screen.fortList.locations': {
    one: 'Befestigte Location ({side})',
    other: 'Befestigte Locations ({side})',
  },
  'screen.fortList.buildings': {
    one: 'Befestigtes Gebäude ({side})',
    other: 'Befestigte Gebäude ({side})',
  },
  'screen.fortList.ssr': '(SSR)',
  'screen.fortList.secret': '(geheim)',
  'screen.fortList.revealed': 'aufgedeckt',
  'screen.fortList.hidden': 'versteckt',
  'screen.fortList.building': 'Gebäude {building}',
  'screen.decisionTitle.firstFireEnding': 'Bewegung beendet: Defensive First Fire?',
  'screen.decisionTitle.firstFire': 'Defensive First Fire?',
  'screen.decisionTitle.rofResidual': 'ROF behalten oder Residual FP hinterlassen?',
  'screen.decisionTitle.concealRtph': 'Rout Phase: Verdeckung ablegen?',
  'screen.decisionTitle.motionFacing': 'In Motion: welche Ausrichtung?',
  'screen.decisionTitle.setup': 'Szenario-Aufstellung',
  'screen.decisionTitle.appearAll': 'Verstärkungen auf der Karte aufstellen',
  'screen.decisionTitle.offboard': 'Verstärkungen außerhalb der Karte aufstellen',
  'screen.decisionTitle.appearSome': 'Verstärkungen aufstellen',
  'screen.decisionTitle.fortifyLocsSecret': 'Locations befestigen (geheim)',
  'screen.decisionTitle.fortifyLocs': 'Locations befestigen',
  'screen.decisionTitle.fortifyBuilding': 'Ein Gebäude befestigen',
  'screen.decisionTitle.fortifyBuildingsSecret': 'Gebäude befestigen (geheim)',
  'screen.decisionTitle.breach': 'Breach: welche Hexseite?',
  'screen.decisionTitle.wire': 'Stacheldraht: PP oben lassen?',
  'screen.decisionTitle.czOvr': 'Detection: den SMC überrennen oder zurück?',
  'screen.decisionTitle.ovrEvade': 'Overrun: bleiben oder entwischen?',
  'screen.decisionTitle.ovrPlace': 'Overrun: wohin geht der SMC?',
  'screen.decisionTitle.boreSight': 'Bore-Sight-Locations (C6.42)',
  'screen.decisionTitle.bombard': 'Bombardment: das Gebiet bestimmen (C1.81)',
  'screen.decisionTitle.sniperPlace': 'Scharfschützen-Spielstein platzieren (A14.2)',
  'screen.decisionTitle.sniperReposition': 'Scharfschützen-Spielstein versetzen (A14.2)',
  'screen.decisionTitle.sniperChoice': 'Ziel des Scharfschützen wählen (A14.2)',
  'screen.decisionTitle.tpbf': 'Pflicht-TPBF (A8.312)',
  'screen.decisionTitle.blaze': 'Großbrand: verlassen oder bleiben?',
  'screen.decisionTitle.volBreak': 'Rout Phase: freiwillig brechen? (A10.41)',
  'screen.decisionTitle.scatterPlan': 'Stapel und Sammelhexfelder',
  'screen.decisionTitle.scatterRoll': 'Nächste Gruppe streuen',
  'screen.decisionTitle.entryGroups': 'Eintrittsgruppen (geheim)',
  'screen.decisionTitle.entryTurns': 'Eintrittszüge (geheim)',
  'screen.decisionTitle.secretLength': 'Partielänge (geheim)',
  'screen.decisionTitle.entryStretch': 'Wo die Truppe eintritt',
  'screen.decisionTitle.ccHex': 'Reihenfolge der Nahkämpfe',
  'screen.decisionTitle.obaCancel': 'Fire Mission abbrechen?',
  'screen.decisionTitle.obaPreReg': 'Pre-Registered-Hexfelder',
  'screen.decisionTitle.creepRecord': 'Creeping Barrage notieren',
  'screen.decisionTitle.creepCorrect': 'Creeping-Barrage-Korrektur',
  'screen.decisionTitle.planeMistake': 'Mistaken Attack',
  'screen.decisionTitle.acq': 'Acquired Target',
  'screen.decisionTitle.ccAnnounce': 'Rückzüge für den Nahkampf ankündigen',
  'screen.decisionTitle.ccWithdraw': 'Aus dem Nahkampf zurückziehen',
  'screen.decisionTitle.ccArrange': 'Leader für den Nahkampf anordnen',
  'screen.decisionTitle.ccDeclare': 'Nahkampf ansagen',
  'screen.decisionTitle.surrender': 'Kapitulation: Gefangene nehmen oder ablehnen (A20.21, A20.3)',
  'screen.decisionTitle.multipleHit': 'Multiple Hits: welcher Effects-DR? (C3.8)',
  'screen.decisionTitle.gunDuel': 'Gun Duel? (C2.2401)',
  'screen.decisionTitle.hobHarden': 'Heat of Battle: Battle Harden oder ablehnen? (A15.3)',
  'screen.decisionTitle.integrity':
    'Battlefield Integrity: versuchen, ELR zurückzugewinnen? (A16.3)',
  'screen.decisionTitle.berserkKeep': 'Berserk: welche SW behält sie? (A15.431)',
  'screen.decisionTitle.capture': 'Gefangennahme: eine Einheit abgeben (A20.22)',
  'screen.decisionTitle.escape': 'Flucht: die Gefangenen versuchen es (A20.55)',
  'screen.decisionTitle.guard': 'Gefangene: welche Einheit bewacht sie? (A20.5)',
  'screen.decisionTitle.rearm': 'Neu bewaffnen als welcher Spielstein? (A20.551)',
  'screen.log.title': 'Protokoll',
  'screen.reinf.title': 'Verstärkungen',
  'screen.reinf.drOnTurn': '{dr} in Zug {turn}',
  'screen.reinf.bySsrHint': 'Tritt nur ein, wenn ihre Sonderregel sie bringt (siehe Briefing)',
  'screen.reinf.orderHint': '{rule}: der Eintrittsreihenfolge-dr bestimmt den Zug',
  'screen.reinf.chartDrHint': 'Tritt bei dr ≤ {chart} ein',
  'screen.reinf.timesHint':
    'Ab Zug {from}: tritt bei dr < {times} × aktuelle Zugnummer ein, gewürfelt in der Rally Phase ihrer Seite',
  'screen.reinf.turnHint': 'Ab Zug {from}: tritt bei dr < aktueller Zugnummer ein',
  'screen.reinf.afterFireHint':
    '{rule}: tritt im Zug nach dem ersten Feuerangriff der Seite {side} ein',
  'screen.reinf.turnDr': 'Z{turn} dr',
  'screen.reinf.fromDr': 'Z{from}+ dr',
  'screen.reinf.afterFire': 'nach Feuer',
  'screen.reinf.turn': 'Z{turn}',
  'screen.reinf.dr': 'dr',
  'screen.reinf.anyEdge': 'jeder Rand',
  'screen.reinf.edge': 'Rand {edge}',
  'screen.reinf.setup': 'Aufstellung',
  'screen.reinf.enter': 'Eintritt',
  'screen.reinf.secretHint': 'Ihr Eintrittszug und -rand sind geheim (SSR)',
  'screen.reinf.secretTurn': {
    one: '{count} Einheit, die in einem geheimen Zug eintritt',
    other: '{count} Einheiten, die in einem geheimen Zug eintreten',
  },
  'screen.reinf.secretTurnPlace': {
    one: '{count} Einheit, die in einem geheimen Zug und an einem geheimen Ort eintritt',
    other: '{count} Einheiten, die in einem geheimen Zug und an einem geheimen Ort eintreten',
  },
  'screen.reinf.chartHint':
    '{rule}: ein Wurf auf {chart}, sobald die Seite {side} aufgestellt hat, bestimmt, wie viele',
  'screen.reinf.chartHintAny':
    '{rule}: ein Tabellenwurf, sobald die Seite {side} aufgestellt hat, bestimmt, wie viele',
  'screen.reinf.chart': 'Tabelle',
  'screen.reinf.variableHint': '{rule}: ein dr vor der Rally Phase bestimmt, wie viele ({chart})',
  'screen.setupRules.within': 'Innerhalb von {range} Hexfeldern von {hex}: {counts}',
  'screen.setupRules.stackingAsl':
    'Stapelung: 3 Squad-Äquivalente (fünf SMC = eine HS) und 4 SMC pro Location; keiner darf überstapelt aufstellen, im Spiel ist mehr mit Abzügen erlaubt (ASLRB A2.9, A5)',
  'screen.setupRules.stacking': 'Stapelung: 3 Squad-Äquivalente und 4 Leader pro Hexfeld',
  'screen.banzaiWheel.charge': 'Banzai Charge ({leader})',
  'screen.banzaiWheel.chargeHint':
    'Eine Kette angrenzender Good-Order-Einheiten gegen einen Gegner innerhalb von 8 Hexfeldern in LOS führen: 8 MF, +1 Moral, keine Pins, ein Hexfeld pro Impuls, direkt auf das Ziel (SK4 8.1.8.6)',
} satisfies TranslationOf<typeof english>;
