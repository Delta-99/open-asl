# Full ASL Chapter E: coverage ledger

The Chapter E rules the full ASL scenarios use: E1 Night, E3 Weather (the snow rows), E11 Convoys. Chapter E is
optional throughout (E.1): a rule applies only when a scenario's SSR cites it. The E1 rows that Illuminating Rounds
needed first were tracked in `asl-chapter-c.md`; they are listed again here with their current state.

**Legend:**
- ✅ done: implemented and tested.
- ◐ partial: the Missing column says what is left.
- ⏸ deferred, the Missing column giving the concrete reason.
- — not applicable in a computer game (counter notes, historical footnotes, DYO).

**Columns:** Rule is the eASLRB number; Name is the rule's header as printed. Where it is names the file (paths under
`packages/rules/src/` unless they start with `content`) and the test that proves it.

## E1 Night

| Rule | Name | Status | Where it is today | Missing |
|---|---|---|---|---|
| E1. | NIGHT | ✅ | By SSR only (E.1): content `ssr.ts` module `night` (params `baseNvr`, `cloud`, `moon`, `attacker`, `majority`, `cloakPerSquad`, `extraCloaks`, `extraHip`) installs `asl/night.ts`, which installs `nightPlay.ts`, `nightCloaking.ts`, `nightStraying.ts` and `starshells.ts`; test beds TB27N `asl-testbed-night` and TB34 `asl-testbed-night2` (snow, Cloaking, Stealthy/Lax) | — |
| E1.1 | NIGHT VISIBILITY RANGE (NVR) | ✅ | `night.ts` `asl.night.nvr` on `los.trace`, `withinSight`; the Base NVR from the SSR with the cloud/moon modifiers; `test/asl/night.test.ts` › E1.1 | — |
| E1.101 | BEYOND NVR | ✅ | `night.ts` `withinSight` (Illuminated and Gunflash Locations; a unit in an Illuminated Location sees only Illuminated Locations, Gunflashes and ADJACENT ones, Q&A to E1.101) | — |
| E1.11 | DYO | — | DYO | — |
| E1.12 | NVR CHANGE | ✅ | `night.ts` `nvrChangeFor` on each Wind Change DR after the opening Player Turn (coloured 6; white ≤ 3 lowers, ≥ 5 raises, 4 raises only before the first Starshell/IR; Scattered Clouds with a Half/Full Moon a further dr), `asl.night.nvr` | — |
| E1.13 | ZERO NVR | ✅ | `night.ts` `withinSight` | — |
| E1.14 | VEHICULAR NVR | ⏸ | — | BU/CE vehicle NVR. Deferred: no night card (classic H) and no night test bed has a vehicle. |
| E1.15 | SNOW | ◐ | `night.ts` `nvrBounds`: with Ground/Deep Snow the Base NVR runs from two to nine | The EXC "between units in the same building the minimum Base NVR is still 0": not built, the bounds are scenario-wide; H's buildings are single-hex, where the same-Location rule (E1.13) already applies. |
| E1.16 | FORTIFICATIONS | ⏸ | — | Fortifications set up hidden at night regardless of terrain. Deferred: no night card has a Fortification in its OB. |
| E1.17 | FACTORIES | ⏸ | `night.ts` NVR comment | NVR 1 within a Factory. Deferred: no night card's board has a Factory. |
| E1.2 | SCENARIO DEFENDER | ✅ | `nightPlay.ts`: `hiddenUnits.params` quota 25% FRU of onboard squad-equivalents (+ SSR `extraHip`), anywhere (`concealment.setupAnywhere`), "?" for the whole OB (`concealment.obExtra`); `test/asl/nightPlay.test.ts` › E1.2 | — |
| E1.21 | FREEDOM OF MOVEMENT | ✅ | `nightPlay.ts`: `noMove` (lasting) on every onboard Scenario Defender unit as play begins (once, ext `noMoveSet`); freed when it sees a Known enemy unit within NVR/Illuminated, when its Location is attacked, by a leader's FoM dr after the Scenario Attacker's first attack; `move.cannotStart`, `unit.cannotAdvance`, `vehicle.cannotStart`; Q&A: stays while routing, CC elimination frees, armor leader is no leader; `nightPlay.test.ts` › E1.21 (into the next Player Turn), twin test for a hidden unit; random play `content/test/randomPlay/night.test.ts`; web No Move marker | — |
| E1.22 | ELR LOSS | — | Printed on the card's OB (E1.22: "always printed on the OB as … one less") | — |
| E1.23 | RECON | ⏸ | — | Deferred: only by SSR/DYO purchase; no night card grants it. |
| E1.3 | CONCEALMENT | ✅ | `nightPlay.ts` and the `asl/concealment.ts` seams | — |
| E1.31 | LOSS | ✅ | `nightPlay.ts` `concealment.kept`: Infantry moving/advancing keeps "?"/Cloaking unless Non-Assault Movement in an already-Illuminated Location or entering an enemy-occupied Location; vehicles/cavalry as by day | (the option to spend no more MF when Illumination first reaches a moving unit's Location is the ordinary end of its move; a Straying unit there becomes TI, `strayNext`) |
| E1.32 | GAIN | ✅ | `nightPlay.ts` `concealment.gainFree` (no "?" dr needed) | — |
| E1.33 | NVR | ✅ | `nightPlay.ts` `concealment.lossSight`, `seesKnownEnemy` (never Known beyond NVR) | — |
| E1.4 | CLOAKING | ✅ | `nightCloaking.ts` (the Scenario Attacker only, `usesCloaking`); Cloaking counter = a "?" tagged `cloak`, contents tagged `cloaked` (both lasting, `TAG_LIFECYCLE`); `concealment.ts` `czHeight` shows one "?" per Cloaking counter; `test/asl/nightCloaking.test.ts` › E1.4, twin test Cloaked stack vs Dummy | — |
| E1.41 | CONTENTS | ✅ | `nightCloaking.ts`: any Infantry and their SW up to stacking, or none (Dummy, removable at will); no "?" inside | — |
| E1.411 | SETUP | ✅ | `cloaksOf` (`cloakPerSquad` per squad-equivalent, crews/HS half, Q&A to E1.411, plus `extraCloaks`), `concealment.entryExtra`; `setup.illegal`: one Cloaking counter per offboard stack, the rest single Dummies; `setup.defaults` | — |
| E1.42 | MF & SW | ◐ | `unit.mf` 6 MF for a Cloaking counter, no leader bonus/Double Time; road bonus kept | Portage of 4-5PP SW in a Cloaking counter (no fire, dm): no SW of that size in H's Cloaked OB (Germans carry LMG only). |
| E1.421 | MF COSTS | ◐ | Revealed units revert to their own MF minus those spent (the `cloaked` tag gone) | Climbing (Falling DR): no cliffs on board 4. |
| E1.422 | STACKING | ✅ | Each Cloaking counter has a key (`cloakKey`: the `cloaked`/`cloak` tag value, one per offboard stack at setup), so several share a Location as separate stacks (`cloaksAt`, `czHeight` one "?" each; they never combine on their own, `MOVE_FINISH`). Its units move/advance as one stack with its "?" (`move.cannotStart`, `move.startList`, `advance.illegal`); "Remove Cloaking" per counter (`asl.night.uncloak` with `cloak`); units break out as concealed units beneath a "?" of their own while an original unit stays (`asl.night.cloakSplit`); the counters of a Location combine (`asl.night.cloakCombine`); web wheel `uncloakItems` (Remove, Break … out, Combine); `nightCloaking.test.ts` › E1.422 (into the next Player Turn, twin test), web `nightCloakStarshell.test.ts`, random play `night.test.ts`. Overstacking of several Cloaking counters in one Location: A12.14's loss applies to the real units | — |
| E1.423 | HUMAN WAVE | ⏸ | — | Deferred: only the Scenario Attacker is Cloaked, and no night card's attacker may Human Wave (H: Germans). |
| E1.43 | LOSS | ✅ | `nightCloaking.ts` on `sk4.concealment.lost` (contents unconcealed), on any attack but a successful Ambush (contents keep their "?" by the usual rules, Q&A to E1.43); `nightCloaking.test.ts` › E1.43 (into the next Player Turn) | — |
| E1.5 | MOVEMENT | ✅ | `nightPlay.ts`, `nightStraying.ts` | — |
| E1.51 | ON FOOT | ✅ | `nightPlay.ts` +1 MF into Concealment Terrain unless along a road (a path does not negate it, Q&A to E1.51); Cloaked units exempt (`night.cloaked`); `nightPlay.test.ts` › E1.51 | — |
| E1.52 | VEHICULAR | ⏸ | — | Deferred: no night card has a vehicle. |
| E1.53 | STRAYING | ◐ | `nightStraying.ts`: Movement DR on the stack's Majority Squad Type (MST always, Q&A); Straying DR direction by the coloured dr; the stack strays as a stack, enters the hex downwind (TI off the map, into Illumination, water, closer to a Known enemy, or refused); `strays`; `nightCloaking.test.ts` › E1.53; random play `night.test.ts` | Trench, bunker, sewer, FFE, minefield and stairwell cases: none on the night cards' boards/OB. |
| E1.531 | EXCEPTIONS | ✅ | `strayExempt`: on or ADJACENT to road/path/gully/stream/river/Illuminated Location, seeing a Known enemy unit; offboard units only once they enter | — |
| E1.532 | FRIENDLY CONTACT | ✅ | `MOVE_ENTERED`: entering a Good Order friendly unit's Location ends Straying | — |
| E1.533 | BERSERK | ✅ | `strayExempt` | — |
| E1.54 | ROUTING | ✅ | `nightPlay.ts`: never forced to rout, one hex any direction, may end ADJACENT to a Known enemy, DM until rallied, no Failure to Rout elimination, no rout out of Melee (Q&A); `nightPlay.test.ts` › E1.54 | — |
| E1.55 | JITTER FIRE | ✅ | `nightStraying.ts` `jitter`: doubles on a Straying DR once an attack vs an enemy unit has placed a Gunflash | — |
| E1.551 | UNIT DETERMINATION | ✅ | `jitterFirers` (2/4/6: the closest DEFENDER units; 8/10/12: the moving units; Dummy Cloaking counter eliminated by MST) | — |
| E1.552 | EFFECT | ✅ | `jitterFire`: the fire attacks nothing (sk1 `resolveFire` `noTarget`), its DR for breakdown/ROF/Sniper; Gunflash; loss of "?"/Cloaking | — |
| E1.56 | RECOVERY | ✅ | `nightPlay.ts` `recover.drm` +1; `nightPlay.test.ts` › E1.56 | — |
| E1.6 | MAJORITY SQUAD TYPE | ✅ | `night.ts` `nightClass`, `majorityType` (SSR `majority`, else the OB by US#) | — |
| E1.61 | STEALTHY | ✅ | `nightClass` (SSR `stealthy`, `isStealthy`, Good Order SMC) | — |
| E1.62 | LAX | ✅ | `nightClass` (SSR `lax`) | — |
| E1.63 | NORMAL | ✅ | `nightClass` | — |
| E1.7 | COMBAT | ✅ | `nightPlay.ts` +1 LV Hindrance beyond the firer's own Location, not vs Residual FP; `nightPlay.test.ts` › E1.7 | — |
| E1.71 | FIRE LANE | ◐ | `asl/fireLanes.ts` `computeLane` traces the lane with `ignoreNvr`; `nightCloaking.test.ts` › E1.71 | The Bore Sighted Fire Lane EXC: no night card grants Bore Sighting. |
| E1.72 | SNIPERS | ✅ | `sniperResolve.ts`: an effective Sniper dr on a Cloaked unit removes the Cloaking counter, its contents unconcealed, Random Selection then as usual; `nightCloaking.test.ts` › E1.72 | — |
| E1.73 | TO HIT | ⏸ | — | Deferred: no Blind Hex To Hit Case in the engine (C6.4 row), and no night card has ordnance. |
| E1.74 | TARGET ACQUISITION | ✅ | `night.ts`; `night.test.ts` | — |
| E1.75 | FG | ✅ | `nightPlay.ts` `fire.illegal`; `nightPlay.test.ts` › E1.75 | — |
| E1.76 | MISTAKEN FIRE | ✅ | `nightPlay.ts` `sniper.san`: +2, max 7, never reduced below the printed SAN; `nightPlay.test.ts` › E1.76. A captured MG fired at night (`FP.fireResolved`, no-LOS and FPF attacks too: Q&A to A8.31 & E1.76) queues an automatic Sniper attack dr on its Location by the enemy's Sniper (`mistakenFire`, event `asl.sniper.mistaken`, `SniperActivation.loc`): no forfeit or Random Location DR, the counter stays; the target in that Location as A14.2 picks it (`sniperTarget.ts` `sniperAttack` with `loc`); `test/asl/mistakenFire.test.ts` (into the next Player Turn); web log line and Sniper card | — |
| E1.77 | CC | ✅ | `sk1/closeCombat.ts` seam `cc.ambushMargin`, `nightPlay.ts` 2 for the ATTACKER unless Illuminated; `nightPlay.test.ts` › E1.77 | — |
| E1.8 | GUNFLASHES | ✅ | `night.ts` `addGunflash`; `night.test.ts` › E1.8 | E1.84-E1.86 Flame/Fire/Blaze sources (no night Fires) |
| E1.81-E1.89 | Gunflash cases | ✅ | `night.ts` (see the C ledger's E1 rows); E1.83 Mines, E1.84 MOL/FT, E1.85 DC/ATMM, E1.86 Searching/Mopping Up and E1.88 PIAT have no Gunflash of their own here: no night card's OB holds those weapons | — |
| E1.9 | ILLUMINATION | ✅ | `night.ts` `illuminated`, `illumHexes(range)` | E1.94 Fires (no night Fires) |
| E1.91 | INITIAL USE | ◐ | `night.ts` `irUseIllegal` (conditions 2 and 3) | Condition 1 (an enemy vehicle's motion/headlights): no night card has a vehicle. |
| E1.92 | STARSHELLS | ✅ | `starshells.ts`: PFPh ATTACKER, Defensive First Fire / DFPh DEFENDER; one attempt per hex per phase (ext `starTried`); action `asl.night.starshell`; web wheel `starshellItems` + map pick (`irPick.tsx`, mode `starshell`); `nightCloaking.test.ts` › E1.92; web `test/nightCloakStarshell.test.ts`; random play `night.test.ts` | — |
| E1.921 | USAGE RESTRICTIONS | ✅ | `starshellUnitIllegal`: Good Order leader/MMC, not pinned/TI/pillbox/Interior Building/subterranean; Usage dr ≤ 4 leader, ≤ 2 MMC once per Player Turn (ext `starUsage`); after the first Starshell/IR's Player Turn a non-leader only at the start of the PFPh/enemy MPh; no Gunflash, no "?" loss; a hidden/Cloaked firer placed beneath a "?" and not named to the other side (redaction twin test) | CE AFV firers: no night card has an AFV. |
| E1.922 | PLACEMENT | ✅ | `starshellHexes`: method 1 own hex + Random Direction dr one hex; method 2 Gunflash/Known enemy < 9 hexes in LOS, ≤ 6 hexes, white halved FRU; method 3 exactly three hexes, full white | — |
| E1.923 | EFFECTS & DURATION | ✅ | `addIllum` `range: 3` (even offboard), cleared as each Player Turn ends; `nightCloaking.test.ts` › Usage dr ≤ 4… (into the next Player Turn) | — |
| E1.93-E1.933 | ILLUMINATING ROUNDS | ✅ | `asl/ir.ts` (see the C ledger) | — |
| E1.94-E1.942 | FIRES | ⏸ | — | Deferred: no night card has a Fire/Blaze source. |
| E1.95-E1.953 | TRIP FLARES | ⏸ | — | Deferred: PTO-only (U.S. 1944-45 by SSR); no classic card. |

## E3 Weather: snow

| Rule | Name | Status | Where it is today | Missing |
|---|---|---|---|---|
| E3.7 | SNOW | ✅ | The Snow conditions by SSR/weather (`weather.ground` `groundSnow`/`deepSnow`, Falling Snow, `extreme-winter`); see `asl-chapter-d.md` § D7 water and winter terrain | — |
| E3.71 | FALLING SNOW | ✅ | `asl/winterCamouflage.ts` `snowfallChange` on the Wind Change DR; E3.711 Mist `asl.snow.mist`, `asl.snow.mistTh`; `asl/winterGround.test.ts` › Falling Snow, › E3.71 | — |
| E3.712 | WINTER CAMOUFLAGE | ✅ | `asl/winterCamouflage.ts` (SSR `winter-camouflage`, `unit.winterCamo`): +1 LV beyond 8/16 hexes unless a positive non-SMOKE TEM; -1 Concealment dr; Assault Moving/advancing into Open Ground keeps "?" (`concealment.openExempt`); `asl/winterCamoConcealment.test.ts`. At night the "?" is gained without a dr (E1.32), so only the +1 and the Open Ground case matter | — |
| E3.72 | GROUND SNOW | ✅ | `asl/winterGround.ts` (E3.72-E3.724); `asl/winterGround.test.ts`; bed TB33 | — |
| E3.73 | DEEP SNOW | ✅ | `asl/winterGround.ts`, `asl/mines.ts`, `asl/manhandle.ts`, `asl/cavalry.ts` (E3.73-E3.7332, E3.734) | — |
| E3.74 | EXTREME WINTER | ✅ | `asl/extremeWinter.ts` (E3.74-E3.744); `asl/extremeWinter.test.ts`; bed TB33X | — |

## E11 Convoys

| Rule | Name | Status | Where it is today | Missing |
|---|---|---|---|---|
| E11. | CONVOYS | ✅ | By SSR only (E.1): content `ssr.ts` module `convoy` (params `ConvoyParams`: side, forces) installs `asl/convoy.ts`; the Convoy is a platoon record with `convoy`/`line` in ext `asl.platoons` (`asl/platoons.ts`); test bed TB35 `asl-testbed-convoy`. Hidden information (A12.1): the other side's view of `asl.platoons`, `asl.platoonMove`, `asl.platoon.waiting` and `asl.convoy` keeps only the vehicles it sees (`redactPlatoonRecords`, `redactMoveState`, `redactConvoyExt`); `convoyBed.test.ts` › hidden information twins | — |
| E11.1 | COMPOSITION | ✅ | `convoy.ts` `formConvoys` at `SETUP_PLACED`: the setup's `convoys` lines, or each Gap-free run of the force's vehicles along the edge; `setup.illegal` (`convoySetupIllegal`) refuses a Convoy of one or a broken line; never formed in play; lasting tag `convoy` (`TAG_LIFECYCLE`); `content/test/convoyBed.test.ts` › the entering vehicles form one Convoy… | — |
| E11.2 | MOVEMENT | ✅ | Impulse Movement with the D14.3 machinery (`platoonMove.ts`, `platoon.move` on a Convoy record); `vehicle.extraMp` +1 per hex (not +2 when towing), in VBM +1 per hexside instead (`vehicle.vbmSideMp` in `vbm.ts` `vbmCost`; `vbm.test.ts` › E11.2), `vehicle.columnMp` road ≥ 1 MP, `vehicle.cannotStart` after a Convoy Stop (ext `asl.convoy` `stopped`, cleared at MPh end), `move.vovrIllegal` no Overrun; a step that would leave a gap with the vehicle ahead/behind refused unless E11.251 lets it leave (`convoyLineRefusal`); `convoyBed.test.ts` › one MP more per hex…, › no Reverse…; web `platoonMoveUi.ts` "Move Convoy by Impulses", `apps/web/test/convoyUi.test.ts`; `content/test/randomPlay/convoys.test.ts`; an exited vehicle is out of its Convoy's Impulses (`platoonMove.ts` `hasExited`, `convoyBed.test.ts` › E11.8) | Not yet checked in the running app |
| E11.21 | GAPS | ✅ | `platoons.ts` `settleConvoy`: a vehicle eliminated/Immobilized/bogged/leaving cuts the line there; between Impulses a line broken by distance splits (`startImpulse`); the lead part keeps the record, a part of one vehicle is no Convoy (`asl.convoy.split`); `platoonMove.ts` parks the rear Convoys (`resume`) and starts each after the lead one's MPh (`resumeConvoy`); a lone vehicle ahead of a Gap moves alone first (`goSolo`, ext `asl.platoon.waiting`); `convoyBed.test.ts` › a vehicle lost mid-move is a Gap… | — |
| E11.22 | REVERSE | ✅ | `vehicle.cannotReverse`; `vehicle.stepIllegal` refuses re-entering the hex occupied just before the present one (the move's trail); `convoyBed.test.ts` › no Reverse, no re-entering… | — |
| E11.23 | ENTERING VEHICLE/WRECK LOCATION | ✅ | SK seam `vehicle.crowdMp` in `sk3/vehicleMove.ts` `vehicleEntryCost` (identity in the Starter Kit): ×2 for a Convoy vehicle, ×2 again for a Convoy vehicle in the hex; `convoyBed.test.ts` › … E11.23 | — |
| E11.24 | MOTION | ✅ | The Convoy's MPh ends as one unit (`endPlatoon`: Motion unless Stopped); `vehicle.cannotAttemptMotion` refuses a DEFENDER Motion attempt; `convoyBed.test.ts` › Gap test (Motion), › no DEFENDER Motion attempt | — |
| E11.25 | NON-CONVOY MOVEMENT | ✅ | `platoon.leave` at the start of the MPh; `convoy.leave` (`platoonMove.ts`) before an Impulse, after its First Fire: the vehicle moves on its own at once (`goSolo`) and the Convoy's Impulses wait for it (`phase.endBlocked` meanwhile); web "Leave the Convoy" (`platoonUi.ts`, `platoonMoveUi.ts`) greyed with the reason; `convoyBed.test.ts` › E11.251… | — |
| E11.251 | (conditions to leave) | ✅ | `convoy.ts` `convoyLeaveReason` via `platoon.leaveIllegal`: (1) LOS to a Known enemy ground unit, or to a vehicle of its Convoy attacked at the end of the Convoy's last Impulse (ext `attacked`, IFT and ordnance attacks during the Impulse-end windows; cleared at its next Impulse's end) or eliminated/Immobilized this MPh (ext `lost`, cleared at MPh end); (2) a radio AFV whose fellow non-Shocked/Stunned radio AFV's crew meets (1); (3) Recalled leaves at once (`memberFit`); `convoyBed.test.ts` › E11.251…, › E11.251 condition 2, › Gap test | Attacks by Residual FP or a minefield have no test of their own; the PRC's own LOS is the vehicle's |
| E11.252 | RADIOLESS AFV | ⏸ | — | A radioless AFV platoon inside a Convoy needs a platoon record within a Convoy record; no classic card puts an AFV in a Convoy (scenario G's Convoy is trucks and halftracks) |
| E11.253 | RECALL | ◐ | A Recalled Convoy vehicle leaves its Convoy (`memberFit` → `leavePlatoon`, a Gap) | It ends its MPh where it is instead of moving on its own at its next Impulse; no classic Convoy vehicle can be Recalled (no AFV in one) |
| E11.254 | NEW CONVOY | ◐ | A step that opens a Gap is allowed only when E11.251 lets the vehicle leave (`convoyLineRefusal`); at the Impulse's end the line splits there and the part behind is a new Convoy, moving after the lead one (`startImpulse` → `settleConvoy`); `convoyBed.test.ts` › E11.254 (refused without E11.251, allowed with a Known enemy, the new rear Convoy led by the vehicle, moving after the lead one, into the next Player Turn) | Making the Gap by a Stop MP (rather than a move) has no test of its own |
| E11.255 | (MP leaving; lone vehicle) | ✅ | A leaving vehicle moves with its own move state, outside the Convoy's Impulses (its MP and First Fire are its own); a part of one vehicle is no Convoy (`settleConvoy`), the last vehicle of a Convoy whose others exited kept until its MPh ends (E11.8) | — |
| E11.26 | COMBINING | ⏸ | — | Combining two Convoys is the owner's option and needs a declaration merging two records at the highest MP spent; no classic card needs it (scenario G's VC counts one or two Convoys) |
| E11.3 | PP CAPACITY | ◐ | `vehicle.ppCapacity` 0 for any vehicle with the `convoy` tag, also after it leaves; `convoyBed.test.ts` | EXC (a vehicle set up towing a Gun carries that Gun's crew and ammo): no classic card sets up a Convoy vehicle towing a Gun |
| E11.4 | CONVOY HINDRANCE | ✅ | SK seam `vehicle.hindersMoving` in `sk3/wrecks.ts` `coverAt` (false in the Starter Kit): a Convoy vehicle hinders LOS even as a Moving Target (Case J); `convoyBed.test.ts` | — |
| E11.5 | COLUMN | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.51 | SW | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.52 | MOVEMENT | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.521 | TERRAIN | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.522 | DETECTION | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.523 | COMBINING | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.53 | DISBANDMENT | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.531 | MPh | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.532 | OTHER PHASES | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.533 | OBA/AERIAL ATTACKS | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.534 | MINES & WIRE | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.535 | WAGON | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.536 | PIN | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.54 | CONCEALMENT | ⏸ | — | no classic card has a Column; Columns are set up/entered only by SSR (E11.8) |
| E11.6 | STRAYING | ◐ | `convoy.ts` `convoyLeadOf` (the lead vehicle, the only one that may Stray) for the night Straying rule; a vehicle that left its Convoy is no longer in one, so Straying applies to it normally | The Straying check itself is the night rules' (E1.53) |
| E11.7 | PARTIAL ENTRY | ✅ | `platoon.move` on a Convoy offers the whole line or its lead vehicles (never one left offboard alone, `platoonMoveIllegal`); the rest stays a Convoy (`splitConvoyFor`) and enters later by the same road hex (`entryHex`, `vehicle.stepIllegal`); `convoyBed.test.ts` › E11.7… | — |
| E11.8 | APPLICATION | ✅ | Convoys only at setup/entry; the VC `custom` module `convoy-exit` (`ConvoyExitVcParams`: count, convoys, edge) counts the vehicles exited as part of each Convoy (`asl.convoy.exit`, ext `exits`) in the best `convoys` of them (`vc.achieved`, `vc.observe`); `convoyBed.test.ts` › E11.8 and the VC… | — |
