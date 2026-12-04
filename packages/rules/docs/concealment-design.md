# Concealment as hidden information (Full ASL, A12)

This is the design for concealment in full ASL: "?" counters, Dummies, Right of Inspection, Detection, and how an
online server referees them so that neither client ever holds what its side may not know. It builds on the per-viewer
views of `online-views.md` and on the Starter Kit concealment already in play (`sk4/concealment.ts`, SK4 8.3).

Footnote 18 to A12.1 calls the best concealment "a neutral third person acting as a referee", who "reports to the
opponent only those moves and attacks which he judges the opponent will be able to see". Online, the server is that
referee. Everything below follows from one rule: **a seat receives exactly what a player at the table could see or
lawfully demand to be shown, and nothing that depends on more.**

## 1. What exists today

- **Per-viewer views.** The server keeps the recording and the seed. After each action it writes, per viewer, a
  snapshot (`redactState(engine, state, side)`) and that action's events (`Engine.redactTransition`). Clients fold
  nothing and roll nothing. The recording opens, with the seed, once the match is over.
- **`sk1/known.ts`.** The queries `piece.visibleTo`, `piece.standIn`, `piece.knownTo`, `piece.fireTarget` and
  `piece.redact`. `redactState` drops hidden pieces, puts stand-ins in their place, runs each module's `ext` redactor,
  strips decision data, fixes the dice generator, and scrubs any surviving hidden id.
- **`redactTransition`.** One view event per real event, with the same `seq`. A `view.patch` replaces any event that
  names a hidden piece or does not fold. Dice keep their values, and their labels show hidden counters as "?". A roll
  made with `{ secret: side }` (B28.47's Secret dr) reaches only that side.
- **SK4 8.3 concealment.** It is installed only by SSR or with PTO Terrain. The `concealed` tag sits on each unit. The
  other side gets one stand-in per side and Location (`?:side:loc`), which tells the stack's height (`counters`) and
  its size (`big`). It covers loss by fire, movement, hits, breaking and leadership, gain at the end of the Player
  Turn, Area Fire, the +2 To Hit, ambush, and the RtPh offer.
- **HIP.** Hidden Guns, hidden units and hidden Fortifications are absent from the other side's view
  (`sk2/hip.ts`, `sk2/hiddenUnits.ts`, the `asl.fortifications` redactor). Legality never depends on a secret: a refusal
  that would expose one is decided at resolution instead (`MOVE_ENTER`, B23.922).
- **The computer opponent** plays from `scrub`, which is `redactState` for its side with the stand-ins presumed and its
  own dice.
- **Super spectators** read the live recording and the seed, in a room closed to the match's players. They can view as
  either side (`seeAs`) through the same `redactState`.
- **Hotseat and computer games** run in the browser with the full state. The screen shows the deciding side's
  redacted view (`screenViewer`), so the secret is kept by the UI only.

## 2. The rules this design must carry

Read in full: A12.1–A12.42, the Concealment Loss/Gain Table, its notes and drm, the examples, footnote 18, A2.9,
A26.15, and the v29 Q&A entries for A12. The sentences that decide hidden information:

- **A12.11.** A unit or stack beneath a "?" "is not a Known enemy unit and cannot be inspected". Unconcealed units go
  on top of concealed ones in a hex. OB "?" may be stacked as Dummies, which move "as if it contains a real unit" (with
  leader and Double Time bonuses) and are removed by Non-Assault Movement or movement into Open Ground in a Good Order
  enemy's LOS. Dummy stacks are created only at setup and with OB "?" reinforcements. Concealed stacks that combine
  remove the top "?" of all but the original. A stack that splits tops each new stack with a newly created "?". An
  unpossessed SW "cannot gain/retain a '?'".
- **A12.12.** The first side sets up "out of vision of his opponent". OB "?" go only in red Terrain Chart terrain.
  After both sides have set up, a non-OB "?" goes on each eligible stack, one per stack. During play, only a Good Order,
  unconcealed Infantry unit gains "?", and only at the end of its own Player Turn. A2.9: "No enemy stack ... may be
  inspected prior to the start of play."
- **A12.121, A12.122.** The Table decides gain and loss, and it "always takes precedence over the body of the rules".
  Concealment dr ≤ 5 is needed for Cases I and K.
- **A12.13.** Fire and CC vs concealed units are halved as Area Fire (except Residual FP, OBA, ordnance, Sniper and
  minefields). Ordnance takes the Case K +2 instead. A mixed target is resolved "once for each type, using a different
  FP column ... but the same DR". EX: for a hidden unit "the owner (or referee) must make these calculations mentally
  and reveal the unit if affected".
- **A12.14.** Loss is immediate. Failing a MC, breaking, Wound or Reduction cause loss regardless of LOS. Berserk,
  overstacking, a PTC or worse, or a Sniper cause loss in a Good Order enemy's LOS at any range. A Dummy stack out of the
  LOS of every enemy ground unit "uses a Morale Level of 7": "the owner declares how many DRs (at least one) he will
  make". The listed activities cause loss in the LOS of a Good Order enemy within 16 hexes, and "such potential LOS
  checks are free". The owner may remove any concealment at any time. When the only Good Order enemy in LOS is itself
  concealed, it "must completely forfeit its '?' momentarily (without revealing its possessions ...)" if it opts to force
  the loss.
- **A12.141.** Any other activity in the LOS of a Good Order enemy within 16 hexes causes loss (Case C), with its
  exceptions.
- **A12.15.** Detection: an enemy Infantry unit's attempt to move into the Location (MPh) makes the DEFENDER reveal at
  least one unit, chosen by Random Selection, after placing hidden units beneath a "?". The mover is forced back. If no
  non-Dummy unit is there, every "?" is removed and the mover goes on. A concealed ATTACKER can first be made to reveal a
  non-Dummy unit.
- **A12.16.** Right of Inspection. An unconcealed stack may be inspected "unless the stack is out of the LOS of all of his
  Good Order ground units, in which case he may only demand verification of action(s) taken". Verification is "limited to
  showing only the information needed". Players "should simply not ask for verification of MF/MP expended by concealed
  moving units". Dummy stacks, not being Good Order, never reveal hidden Fortifications.
- **A12.2.** A concealed vehicle's or Gun's Target Size DRM is shown "only if it turns a miss into a hit (or vice versa)".
- **A26.15.** Dummies neither gain nor deny Control. Control by a concealed or HIP armed unit "need not be declared
  until game end".

The Q&A entries used: [K33] to A12.1 (the forfeit decision may follow the attack DR); to A12.11 (a Dummy stack may be
split in play, 3 "?" into 2 + 2); to A12.11 & A12.12 (two or more OB "?" may go beneath an unconcealed unit; no non-OB
"?" on top of them); to A12.11 & A12.3 (no HIP Dummies); [VFTT #9] to A12.11 (SW share the possessor's status); to A2.9
& A12.16 (informational counters may be looked under, so the top counter of any stack is seen); [K33] to A12.121 &
A12.14 and to A6., A12.121 & A12.14 (the LOS check is the denying player's right, not a duty); [Hadady] to A12.14 (a
momentary forfeit shows no SW); [K33] to A12.14 (no drop after a SFF declaration; a momentary reveal is not a loss); to
A12.14 & A12.3 (a hidden unit may become concealed at will, and must do so to act); [K33-ML] to A12.15 (one DEFENDER
unit, regardless of LOS); [Hadady] to A12.15 (no voluntary drop between the Detection and its Random Selection DR);
[K33] to A12.31 & A12.32 (a HIP unit may be placed under "?" to strip an enemy "?"); [K33-ML] to A12.41 (HIP units passing
a PAATC stay HIP).

## 3. Model

### 3.1 Concealed units and "?" counters

- A real unit under a "?" keeps the existing `concealed` tag, and so do the SW and Guns it possesses (A12.11, A12.2).
  An unpossessed weapon never has the tag.
- **Every "?" counter on the map is a piece.** It has def `asl.cz` (½") or `asl.cz5` (⅝"), kind `concealment`, an
  owner, and a Location. A Dummy is not a different counter: it is a "?" that has no concealed real unit beneath it in
  its stack. Modelling the counters, not a tag, is what makes the A12.11 arithmetic exact:
  - The **concealed stack** of a side in a Location is its "?" pieces plus its concealed units there. A side has at most
    one concealed stack per Location. A concealed unit or "?" that enters, advances or is placed into a Location holding
    its side's concealed stack joins it, and one "?" piece is removed ("remove the top '?' counter from all but the
    original"). This is the reading of "can combine": a Location's counters of one side are one stack, and A12.11 orders
    concealed and unconcealed units within it.
  - A **split** (a moving part leaves) gives the moving part one newly created "?" piece on top of any "?" it takes. A
    part that takes real units and leaves only "?" behind leaves a Dummy stack. The Q&A's 3 → 2 + 2 is the test.
  - The **height** the other side sees is the stack's "?" pieces plus its real counters (units and the weapons they
    hold). This is the same quantity SK4's stand-in already counts (`counters`).
  - **No lone "?".** Footnote 18: "A '?' can exist alone in a hex only when this system is in use." Under standard play,
    no action may leave a Location with a single "?" and nothing beneath it. A split that would do so is refused, and is
    refused alike for a Dummy stack and for a real one.
  - When the last real unit of a stack loses its "?", one "?" piece goes with it. Any "?" left behind is a Dummy stack
    beneath the unconcealed units. Two or more may stay ([K33] to A12.11 & A12.12). A single one is removed (A12.11
    "a single such counter cannot be placed beneath unconcealed units").
- **The Starter Kit keeps its tag-only model** (SK4 8.3 has no Dummies). Its pieces, events and state stay byte-identical.

### 3.2 Dummies in play

- **Movement.** A Dummy stack moves "as if it contains a real unit". Its owner may declare the leader bonus and Double
  Time (A4.5: the CX marker shows, [K33] to A4.72 & A12.11), so its allowance is any that a real stack could have. It
  spends MF by the Terrain Chart like Infantry. A ⅝" Dummy stack moves as the vehicle or Gun it claims (A12.11, with
  A12.2).
- **Loss.** A Dummy stack is removed when:
  - it uses Non-Assault Movement, or moves into Open Ground, in the LOS of a Good Order enemy within 16 hexes (A12.11,
    A12.14);
  - it is attacked in a Good Order enemy's LOS with a PTC or worse (Case A);
  - an enemy Infantry unit attempts to enter its Location, if it is all that is there (A12.15);
  - it fails the Morale Level 7 procedure (A12.14);
  - it is in a building successfully Mopped Up, or a Location successfully Searched (Cases A and F);
  - it is forced to show a non-Dummy unit and cannot (A12.11 mines, A12.15);
  - it enters a minefield of its own side (A12.11).
- **Never.** A Dummy stack is never Known, never Good Order, never fires, never gains or denies Control (A26.15), and
  never reveals a hidden Fortification (A12.16). It is an "unbroken enemy ground unit" for denying "?" gain (A12.1, the
  Index "Unit"). It does not count against stacking limits: A5.1 counts squad-equivalents and SMC.
- **Kind `concealment`.** `mmc()`, `smc()` and every Personnel query exclude it. Movement admits it through one query,
  `move.movable`. The `concealment.active` query replaces the SSR test in `concealmentActive`, so the shared SK4 code
  serves both rulesets. It answers true in full ASL, where A12 is a core rule and needs no SSR.

### 3.3 Hidden units

HIP (A12.3) stays as built: absent from the other view, no stand-in. A hidden unit that must act (A12.32; Q&A [K33] to
A12.14 & A12.3) is first placed beneath a "?" (one new "?" piece) in the same transition. A hidden unit that sacrifices
HIP to strip or deny an enemy "?" does the same. `glimpsed` already makes a view that never saw the unit receive only
the outcome.

## 4. What each seat may see

| What | Its owner | The other seat | The public view |
|---|---|---|---|
| Own units, "?" pieces, which "?" are Dummies | all | — | — |
| An enemy concealed stack | — | one "?" stand-in: Location, height, ½" or ⅝", the CA of a ⅝" stack (Q&A [K33] to A2.9, A12.3 & C3.2), and any marker set above the "?" | as the other seat |
| An enemy unconcealed stack in the LOS of one of the viewer's Good Order ground units, after play begins | all | all (A12.16) | as the stack's enemy sees it |
| An enemy unconcealed stack out of all such LOS, or any stack before play begins (A2.9) | all | its top counter with its own markers, the markers above it, and the height | as the stack's enemy sees it |
| Hidden units and Fortifications | all | nothing | nothing |

- **Inspection is judged per snapshot.** A stack is inspectable to a viewer when any of the viewer's own Good Order
  ground units has a LOS to its Location. The viewer's own concealed and hidden units count, because the viewer knows
  them. Hindrances do not prevent LOS, and there is no range limit. The pieces below the top become invisible to that
  viewer (`piece.visibleTo` false). They are replaced by one `uninspected` stand-in, which carries the count and `known:
  true`: its units are Known, because they are not concealed. They are simply not shown.
- **The top counter.** It is the owner's to choose (A12.16 gives no order beyond A12.11's and A4.43's), through a free
  `stack.top` action ("Put on top" on the wheel) available in any decision its owner holds. The default is the engine's
  stack order.
- **The public view is never more than the stack's enemy sees.** A public view would otherwise let a player
  open a second account and see more. For any piece, the public view is that piece's enemy's view.
- **Known but uninspected is not secret.** A12.16 allows a demand for "verification of action(s) taken". So a fact about
  an uninspected unconcealed unit may reach the other seat through an outcome or a refusal that depends on it, such as
  a rout destination refused because that unit is unbroken. A fact about a concealed or hidden unit may not, until the
  rules reveal it. This is the line every redactor and every legality check is tested against.

## 5. Resolving revealing actions on the server

### 5.1 The pipeline

An action is played on the full state. Each viewer then receives its snapshot and its step, built by the view layer
(5.4). Each module adds what its events need:

- **Event redactors** rewrite events about concealed stacks into stand-in form, so the log reads, and so they fold. For
  example:
  - `asl.cz.moved { from, to, height }` for each expenditure of a "?" stack;
  - `asl.cz.split` and `asl.cz.merged` with the heights;
  - `asl.cz.lost { loc, units }`, where the units are shown as they become visible;
  - `asl.cz.dummyRemoved { loc, reason }`;
  - `asl.cz.shown { loc, def }` for a momentary reveal: the def only, never the id or the SW.

  An event that cannot be rewritten becomes a `view.patch`, as today.
- **Legality never depends on a secret.** The client validates on its own view. Any refusal that only a concealed or
  hidden fact could cause is decided at resolution, where the rules say what happens. Examples:
  - a move into a "?" Location is always legal to attempt (A12.15);
  - a fire at a "?" is always legal (A12.13);
  - a split's lone-"?" refusal (3.1) is judged on the mover's own pieces.
- **Every interrupt the other side sees is asked on public conditions.** In the views model a pending decision's owner
  is visible, so a pause is information. A prompt whose existence would depend on a hidden fact is either asked on
  conditions the waiting side can know, or answered within the fixed wait of 5.5. Two cases exist already and
  must change:
  - the "ending a move" Defensive First Fire chance, offered only when the stack has MF left, is offered for every
    concealed or uninspected moving stack;
  - the on-map MF pill shows a concealed stack's MF spent, never its MF left (A12.16).

### 5.2 The revealing procedures

- **Detection (A12.15).** When a stack attempts to enter a Location holding an enemy "?" or hidden unit, the server
  places any hidden units there beneath a "?". Then:
  - If no real unit is there, every "?" is removed (`asl.cz.dummyRemoved`) and the move goes on.
  - Otherwise the server makes the Random Selection DR among the concealed real units. The dice are public; which unit
    each die belongs to is not. It reveals the one unit chosen; the others keep their "?" (A12.15; question 9). The
    mover is forced back and loses its own "?".
  - If the mover is concealed, the DEFENDER's demand to see a non-Dummy unit is made first, as a standing order (always
    made: it costs the DEFENDER nothing).

  The other side sees the stand-in shrink and the revealed unit appear. That is exactly what the rule shows it.
- **Fire at a "?" (A12.13).** The attack is resolved once per type with one DR. The firer sees:
  - the Original DR;
  - the public DRM: the firer's own, and the target Location's terrain and Hindrance;
  - the column used against "?", which is halved as Area Fire and so says nothing new.

  The defender's checks follow with their dice shown. A real unit's Morale is never shown; pass or fail is, because a
  failure removes the "?" (A12.14). A modifier that depends on what is under the "?" (a concealed vehicle's Target Size,
  a hidden Fortification's TEM) is added in secret. It is disclosed only when it changes the outcome, through the
  existing `discloseDrm` and secret contributions (A12.2; A12.13 EX; B23.911 already does this).
- **The Dummy stack's checks (A12.14).** Out of the LOS of every enemy ground unit, a Dummy stack attacked on the IFT
  makes N checks at Morale Level 7, where N is the number of DRs "the owner declares". N is the owner's choice under
  5.5: its standing "Rolls as N units", or its answer when asked. The same wait is taken for a real stack attacked in
  the same place, so no pause marks the stack as a Dummy. A real stack rolls one check per unit: dice
  counts are public at the table, and this rule exists to let a Dummy imitate them. A Dummy attacked in the LOS of
  enemy ground units none of which is Good Order is not covered by either sentence. It takes the same Morale Level 7
  procedure: Case F lists "fails a MC" as a loss cause outside a Good Order LOS, which presupposes a MC, and a Dummy can
  take one only that way.
- **Momentary forfeits.** These cover A12.14's concealed watcher, A12.11's mine and A12.15's ATTACKER demands, and Q&A
  [K33] to A12.15 & B23.922. One event (`asl.cz.shown`) shows the other seat a unit's def under that stand-in. The "?"
  stays. Nothing else changes: the Q&A says a momentary reveal is not a loss, so there is no DM and no Known status.
- **Gain (A12.12, Table).** It happens at the end of the Player Turn and after setup. It is automatic for every eligible
  stack: A12.14 lets the owner drop any "?" at any time, so automatic placement costs the owner nothing. The Case I and K
  drs are rolled then, in public, with labels shown as "?" where the unit is not visible. The other seat sees a "?"
  stand-in replace the stack.
- **Loss.** The other seat sees the stand-in shrink or vanish and the units appear: in full if inspectable, as the top
  counter if not. The log names the cause: `asl.cz.lost` with a reason such as `fire`, `moved`, `open`, `hit`, `broken`,
  `activity`, `detected` or `voluntary`, and the Table Case.
- **Free LOS checks (A12.14).** The server makes them all, so a Good Order unconcealed watcher always imposes the loss.
  Declining to check LOS is the watcher's right ([K33]), but it gives that side nothing. A concealed or hidden watcher's
  momentary forfeit is that side's choice, made under 5.5.
- **Voluntary removal (A12.14)** is available in every decision its owner holds. It is not available between a
  Detection and its Random Selection DR, nor after a SFF declaration (Q&A [Hadady] to A12.15, [K33] to A12.14).
- **Control (A26.15).** The other seat's Control view is built from what it can verify. A Location, hex or building
  whose Control changed only through a "?" stack keeps the Control that seat last saw, until a Search, a Mopping Up, a
  loss of "?", or the end of the game. The end-of-game VC check uses the truth. Victory tallies in the HUD are built from
  each seat's view.
- **Exits.** A12 does not remove "?" for leaving the map. The exit VP are shown when they are scored, because A12.16
  lets the opponent demand verification of an action taken. So a Dummy stack that exits is seen to score nothing, and is
  removed.
- **Undo.** In full ASL, an online undo is refused when the action's step showed the requesting side anything its own
  action did not decide: any dice, a loss of "?", a Dummy removed, a hidden unit or Fortification revealed. Rewinding
  after a reveal would break the no-rewind promise even with consent.

### 5.3 Setup

- **The first side sets up out of the opponent's sight (A12.12).** In full ASL the setup draft is not published to the
  opponent while it is being made. The opponent sees the confirmed setup only as A2.9 allows: top counters and heights,
  "?" stand-ins, no hidden pieces.
- **OB "?" and Dummies** are placed with the regular units, in red terrain only. They come from the force's
  `concealment` count, as SK4 does.
- **Then the sequence:** hidden Fortifications revealed by LOS are placed (A12.33, as built); then the non-OB "?" are
  placed on each eligible stack, one per stack and not on another "?" (automatic, as for gain); then play begins and
  Right of Inspection starts.
- **Reinforcements** may take a "?" at the start of the RPh in which they set up to enter ([K33] to A12.12). OB "?"
  reinforcements may include Dummies in their turn of entry.
- **"?" piece ids** are allocated in Location order, then by position in the stack, never by whether a "?" is a Dummy.

### 5.4 The view layer: side channels

`redactTransition` keeps one view event per real event, with the real `seq`. Several values carry the real event count,
which says how much happened out of sight:

- the number of `view.patch` events in a step: a concealed stack's move emits one `piece.moved` per unit and one tag
  event per SW;
- the snapshot's `state.seq` and every event's `seq`;
- decision ids (`d${seq + 1}`);
- ids and keys built from `state.seq`: a Deployed HS `.d<seq>`, a created leader `.L<seq>`, a hero, a capture, a Flame
  record, a moving stack's number.

This is already a leak for SK4 concealment and HIP online. The fix lives in the view layer, so no recording changes:

- **Coalesce.** Consecutive view events that are `view.patch` become one patch. Dice stay where they fell; their count
  is public (5.2).
- **Renumber.** Each viewer's events and snapshot carry the viewer's own sequence. The server keeps the mapping with the
  snapshot, so undo's `rewindViews` still works.
- **Opaque decision ids.** In a view, a decision id is a keyed hash of the real id and the viewer, keyed by the match
  seed, which never leaves the server. The server finds the decision itself (`currentDecision`), so no client id has to
  be mapped back.
- **Fresh ids in full ASL.** New piece ids, and keys that reach a view, come from `ctx.freshId`. It draws from a
  dedicated generator kept in `ext` and redacted like the dice generator, so the dice sequence is untouched. The Starter
  Kit keeps its `seq` ids: changing them would change its recordings. The residual Starter Kit leak is noted in 10.
- **Canonical order.** Snapshots list pieces, stand-ins first, in sorted id order. JSON key order otherwise follows
  creation order.

Coalescing and renumbering apply to every ruleset, in a commit of their own: they change what `views/*` hold, never an
event or a recording. Online clients accept both forms during the change-over.

### 5.5 The owner's choices: "Don't ask" and "Ask each time"

Three choices belong to the owner of a "?" or a hidden unit at moments the other side is waiting on:

- **Strip.** Whether a concealed watcher momentarily forfeits its "?" to strip an enemy "?" (A12.14, last case), or a
  hidden unit is placed beneath a "?" to do so ([K33] to A12.31 & A12.32).
- **Deny.** Whether a hidden unit sacrifices HIP to deny an enemy "?" gain (A12.32).
- **Checks.** How many Morale Level 7 checks a Dummy stack makes (A12.14).

Each player sets one mode in the game's settings menu (not the right panel):

- **"Don't ask"** (the default). The server applies the stack's standing orders, set from the wheel:
  - "Unmask to strip '?'", on by default;
  - "Reveal to deny '?' gain" for hidden units, off by default;
  - "Rolls as N units" for a Dummy stack, defaulting to its height less one (at least one).
- **"Ask each time".** Each choice is a prompt to the owner. An unanswered prompt takes the standing order.

**The two modes, left alone, would show the opponent different waits.** "Don't ask" never pauses. "Ask each time" pauses
for as long as its owner takes. So the opponent could read the mode, and the owner's thinking time, from the pauses.
**The design is therefore a fixed wait, the same in both modes:**

- **When a window opens.** The server opens a window owned by the choosing side whenever a public condition holds. The
  condition never depends on whether that side has a real unit, a Dummy or a hidden unit that could make the choice:
  - *Strip:* a concealed unit has made a "?"-loss activity (A12.14, A12.141) and has not already lost its "?" to an
    unconcealed watcher. That loss is itself public. During the MPh the choice rides on that side's Defensive First Fire
    prompt whenever one is already open, and no window is added.
  - *Deny:* the end of every Player Turn, before "?" gain.
  - *Checks:* an IFT attack resolved on a "?" stack (real or Dummy) whose Location no Good Order unit of the attacking
    side can see.
- **How long it lasts.** The window lasts a fixed time W, the same in both modes. W is a constant, about 5 seconds, set
  in play-testing, and charged to neither clock. Its deadline is shown to both seats.
- **"Ask each time"** shows the prompt for the window. An answer given early is kept on the server (`private`, never in
  a view) and played when the window closes. An unanswered prompt takes the standing order then.
- **"Don't ask"** shows the owner nothing. The server plays the standing order when the window closes.
- **What the recording holds.** Either way, one recorded action answers the window, carrying the choice. The recording,
  the event counts and the other seat's steps have the same shape in both modes.
- **The mode itself** is kept on the server per seat, never in the match document or any view, and may change at any
  time.

The cost is a short wait at those moments even in "Don't ask". It is the price of not telling the opponent anything;
outside these moments nothing waits. Hotseat and computer games have no remote opponent, so there is no window: the
prompt or the standing order applies at once. Correspondence games use the same W, so a prompt there usually takes the
standing order.

## 6. After the game, spectators, hotseat, the computer opponent

- **Replays and After Action Reports.** The recording and the seed open when the match ends, so the replay shows
  everything: Dummies are drawn as Dummies, and the stack card says "Dummy stack". Every view is a pure function of the
  state, so the replay viewer also offers "as seen by" each side, step by step. This is the same `redactState` the
  players received, which lets a player check afterwards what the opponent could see. The report says plainly when a
  "?" was a Dummy, and when a stack's Control was undeclared until the end (A26.15).
- **Spectators** get the public view (section 4).
- **Hotseat.** As today: the screen shows the deciding side's redacted view, with no hand-over curtain, and nothing is
  secret from two people at one screen. Computer games also run
  in the browser with the full state: the computer opponent is fair (below), but the human could inspect the browser.
  The no-peeking promise is for online play.
- **The computer opponent's fairness.** It still sees only `scrub` = `redactState` for its side, so Dummies,
  uninspected stacks, opaque decision ids and fresh ids reach it as they reach a human. `presumeStandIns` must not run
  on a full ASL "?" (it presumes one squad, which SK4's no-Dummy rule allows): a full ASL presumption works from the
  height and the OB counts. Its standing orders (5.5) are its own decisions. Full ASL is played by humans
  only for now, so this is a contract for later. The test that guards it is in section 8.
- **Super spectators.**
  - **Delayed omniscience.** While either side has a "?" or a hidden unit on the map, the room's full view trails the
    game by one Player Turn: it shows the position at the start of the current Player Turn and the recording up to that
    point, and catches up as each Player Turn ends. The "as a side" views and the public view stay live. They use the
    same `redactState`, uninspected stacks included. With no "?" or hidden unit left, the full view is live again.
  - **Who serves it.** The delay is the server's to keep, not the client's. While the delay applies, the server gives
    the room the full positions and events step by step, up to the last finished Player Turn. The room no longer reads
    the live recording or the seed: the seed also foretells every future die. `firestore.rules` changes to match.
  - **Dummies.** A full view draws them distinctly.
  - **The room** stays closed to the match's players.
  - **As built.** `roomServed` matches, `views/room` and its steps, and the rules are described in
    `online-views.md`. The room's "as a side" views are `redactState` of the delayed full position, so they trail
    with it instead of staying live: never ahead of what that side received, and they need no read of a seat's view.
- **Bug reports** filed during a live match carry only the reporter's own view, and their screenshots are held until
  the end. This is unchanged.

## 7. User interface

- **Own stacks.**
  - Concealed units wear a translucent "?" over them.
  - Each Dummy "?" is drawn as the "?" counter with a corner mark.
  - The stack card lists "? ×3 (2 Dummies)".
  - Wheel entries:
    - "Drop '?'", with the units chosen;
    - "Put on top";
    - "Split", which chooses the "?" that go along;
    - for a Dummy stack, "Moves as …" (the bonuses claimed) and "Rolls as N units";
    - for a concealed or hidden watcher, "Unmask to strip '?'", and for a hidden unit "Reveal to deny '?' gain".
  - The game's settings menu holds the "Don't ask" / "Ask each time" mode (5.5). In "Ask each time" the prompt is drawn
    on the map, at the stack concerned, with the window's countdown.

  A disabled entry shows its reason, for example "would leave a lone '?' (A12.11, footnote 18)".
- **Enemy stacks.**
  - A "?" stand-in shows a height badge.
  - An uninspected stack shows its top counter, a height badge and a closed-eye glyph. Its card reads "Out of the LOS of
    your Good Order ground units: not inspectable (A12.16)". Below that it shows a dimmed "last seen" list: what this
    seat was last shown of the stack, by inspection or a momentary showing, dated by turn and phase. The client builds
    the list from the seat's own earlier snapshots and steps, so it holds nothing the seat was not shown, and a reload
    rebuilds it.
  - Firing at a "?" shows "½ Area Fire (concealed)" before the dice.
- **The log.** Each seat's log is built from its own steps only, so there is nothing to peek at. Example lines: "? in
  uK5 moves to uK6 (1 MF)"; "uK6: the '?' was a Dummy stack, removed (A12.15)"; "? shows a 4-6-7 (A12.14) and keeps its
  '?'"; "4-6-7 in uK6 loses '?' (fired, Case B)".
- **Setup.** The OB "?" are tray counters. They are dropped on own units to conceal them, or on a hex or another "?" to
  build Dummy stacks, as every other OB item is placed. The tray counts what is left.

## 8. Test strategy

1. **Rule tests per sentence.** Each sentence in section 2, and every Table Case for Infantry, gets a test in
   `test/asl/concealment.test.ts` on the board-u test bed. Each is mapped in the ledger, as for every full ASL rule.
2. **Lifecycle.** `concealed` is `lasting`. Standing orders are `lasting` and cleared with their stack. A momentary
   reveal leaves no tag. The random-play runs check every turn boundary. A weighted run with OB "?" and Dummies goes in
   `content/test/randomPlay/`.
3. **Fold invariant.** The existing check, `fold(redact(S_i), steps) ≡ redact(S_j)`, runs over the new scenarios with
   coalesced, renumbered steps. The scrub checks gain new assertions: no hidden id, no Dummy marker, no def under a "?",
   no number equal to the real `seq`, pieces in canonical order.
4. **Non-interference twins: the main guard.** A generator builds twin positions that differ only in a secret:
   - Dummy vs real under a "?";
   - the composition under a "?" of a given height;
   - the contents of an uninspected stack;
   - a hidden unit present or absent.

   For the other seat, the public view and the computer opponent, the harness plays the same actions in both twins.
   Through every step it asserts:
   - identical snapshots, steps (events and their count), decision lists and deadlines;
   - identical `validate` results for every action in that seat's legal list on its view, and for a probe set (move
     into the "?" Location, fire at it, rout through it, advance into it);
   - and that the first divergence is an event the rules make public: a loss of "?", a Dummy removed, a Detection, a
     momentary showing, a verification.

   Every twin pair runs under both modes of 5.5 ("Don't ask" and "Ask each time", answered early, late or not at all).
   A further twin pair differs only in the choosing seat's mode, and must be identical for the other seat, the public
   view and the computer opponent throughout: same windows, deadlines, steps and recordings in shape.

   The existing "reads alike whether the pillbox is there" tests are this pattern; the harness generalises it.
5. **A modified client.**
   - Rules tests (`apps/web/test/firestoreRules.test.ts`): a seat cannot read the other view, `private/**`, `actions`
     while the match is live, or the room.
   - Callable tests that submit forged actions: naming the other side's real or Dummy piece ids (refused with the same
     message as an id that does not exist); acting for the other seat; a stale `seq`; a client-sent decision id (ignored);
     probes whose refusal would differ between twins.
   - The client is told nothing by a refusal that the twin test has not already proved equal.
6. **The computer opponent.** In twin positions with the same seed for its own dice, it chooses the same action.
   `scrub` contains nothing `redactState` withholds.
7. **The Starter Kit.**
   - Replays of the production dumps, self-play and the arena stay byte-identical.
   - Golden Starter Kit snapshots are unchanged apart from the view-layer coalescing commit, whose diff is reviewed alone.
8. **UI.** Wheel entries and their disabled reasons, the stack card, and the uninspected glyph get unit tests. A headless
   capture on the test bed covers a Dummy stack moving, a Detection and a fire at "?", seen from each seat.

## 9. Build parts

- **Part 1: "?" counters and Dummies.** A12.1, 12.11, 12.12 with A2.9, 12.121 (the Infantry and Emplaced Gun rows),
  12.122, 12.13 (Area Fire, Case K To Hit; A7.23), 12.14, 12.141, 12.15 in the MPh, 12.16, A26.15. It also contains:
  - the "?" piece model, Dummies (½"), and the `concealment.active` and `move.movable` queries;
  - the view-layer side-channel fixes and `ctx.freshId` (5.4);
  - the per-viewer Control view;
  - the standing orders, the "Don't ask" / "Ask each time" mode and its fixed window (5.5);
  - the non-interference harness;
  - the setup tray, wheel and stack-card UI.

  It integrates with `sk1/known.ts` and `sk4/concealment.ts` through queries. Its UI design gate is this document's
  questions, now answered (section 11). It also carries the super spectator delay (section 6).
- **Part 2: Search and Mopping Up.** A12.15, 12.152, 12.153, 12.154, with A12.33's minefield presence and Fortified
  Building reveal, and A26.15's verification. The UI for declaring, choosing the unsearched hexes, and the reveal gets a
  design gate of its own. The hidden-information contract is the one above: the revealed contents are placed beneath a
  "?" or shown as the rules say, and the Search Casualty dr is public.
- **Part 3: concealment elsewhere.**
  - In CC (A11.19) and the Ambush -2 (A11.4); in rout (A10.533), including A12.15's RtPh half; Sniper targets (A14.23).
  - Bypass (A12.151, 12.42); vehicles (A12.4, 12.41's PAATC, which a Dummy takes at Morale Level 7, asked of Dummy and
    real stacks alike); ⅝" counters (A12.2: ⅝" Dummies, the "?" CA, status markers beneath the "?" per [Probst] to A12.2).
  - Full HIP (A12.3, 12.31, 12.32, 12.34); A9.4 at 17 or more hexes.

## 10. Risks

- **The cost of inspection.** Per viewer, inspection needs LOS from every own Good Order ground unit to every enemy
  unconcealed stack, and `redactTransition` redacts once per event. Without care that is tens of thousands of traces per
  action in a Cloud Function. The answer is a memo per transition, keyed by the Locations involved and the dynamic LOS
  counters (SMOKE, vehicles, wrecks, Blazes), over the static LOS table. It must be measured before Part 1 merges, given
  the hosting costs.
- **The reach of the Dummy kind.** Dummies are pieces that move like units and are not Personnel. Every query that
  counts "units" must be checked. A Dummy that slips into a Personnel path is a rules bug, and possibly a leak. The twin
  harness catches leaks but not every rules slip.
- **Event-count side channels** exist today in Starter Kit concealment and HIP. The view-layer fix covers events, `seq`
  and decision ids for every ruleset. Starter Kit piece ids built from `seq` (a created leader's `.L<seq>`) still show a
  count, and cannot change without breaking Starter Kit replays.
- **Decision existence.** Any new interrupt can leak by its mere pause. The twin test covers decision lists, but only
  for the positions the generator builds.
- **The fixed window** costs a wait of W at each window, even in "Don't ask". If play-testing finds the windows too
  frequent, the answer is a shorter W or a narrower public condition, never a condition that reads a secret.
- **The super spectator delay** needs the server to serve the delayed full view, and closes the room's live access to
  the recording and the seed. Existing room features (the live cursor, checks, the danger map) work on the delayed
  position while the delay applies.
- **Hotseat and computer games** keep secrets by the UI only.
- **Replays.** Full ASL replays recorded before Part 1 will not replay after it: new modules, fresh ids, "?" pieces.
  Full ASL is in development, so no live matches are affected. Starter Kit replays are unaffected by design and checked
  by the replay set.
- **Clients of live matches** during the view-format change-over: both forms are accepted until every live match has
  turned over.

## 11. Questions

**Status: answered.** Every question below is closed, and the body of this document follows the choice made.

1. **How tall does an enemy "?" look?** *Chosen: A, settled from the text.*
   - A. As at the table: the "?" shows the stack's height, and a Dummy stack needs two or more "?" (A12.11; footnote 18
     forbids a lone "?" under standard play).
   - B. Footnote 18's alternative: one "?" per stack, contents kept off the map, no height; a lone "?" allowed as a
     Dummy.

2. **What does a seat keep of an enemy stack it can no longer inspect (A12.16)?** *Chosen: B* (section 7).
   - A. Strictly the top counter and the height, nothing remembered.
   - B. The top counter and the height, plus a dimmed "last seen" list that the client builds from its own earlier
     snapshots and momentary showings, dated by turn and phase. It is rebuilt from the seat's own steps, so it shows
     nothing the seat was not shown.
   - C. Do not enforce A12.16's LOS limit: unconcealed stacks are always open.

3. **Who chooses the top counter an uninspecting opponent sees?** *Chosen: B, settled from the text.* The owner orders the
   stack, within A12.11 and A4.43. The engine's order is the default.
   - A. Always the engine's stack order: leader on his MMC, SW on their possessor.
   - B. The owner, with a free "Put on top" entry on the wheel; the engine's order is the default.

4. **Concealed or hidden watchers stripping an enemy "?" (A12.14's last case; A12.32; [K33] to A12.31 & A12.32),** and
5. **How many Morale Level 7 checks a Dummy stack makes (A12.14).**

   *Chosen: a per-player mode in the game's settings menu, "Don't ask" (the default) or "Ask each time"* (5.5).
   - "Don't ask" applies these standing orders, set per stack from the wheel:
     - "Unmask to strip '?'", on by default;
     - "Reveal to deny '?' gain" for hidden units, off by default;
     - "Rolls as N units" for a Dummy stack, defaulting to its height less one (at least one).
   - "Ask each time" prompts for each choice.
   - The mode is never shown to the opponent. The two modes would show the opponent different waits, so both use the same
     fixed window, opened on public conditions only (5.5).

   The options were:
   - for question 4: A, ask each time; B, standing orders; C, always automatic;
   - for question 5: A, ask each time; B, a standing setting; C, always one check.

6. **Hotseat with concealment.** *Chosen: A,* as today (section 6).
   - A. As today: the screen follows the deciding side; no curtain.
   - B. A hand-over curtain each time the deciding side changes while either side has a "?" or hidden unit.
   - C. An open table: hotseat shows everything.

7. **Super spectators during a live match with concealment.** *Chosen: B* (section 6).
   - A. Unchanged: omniscient and live.
   - B. Omniscient one Player Turn behind the game while either side has a "?" or hidden unit. "As a side" views and the
     public view stay live.
   - C. Live matches show only the public view; full knowledge only once the match is over.

8. **Placing OB "?" and Dummies at setup.** *Chosen: A, settled from the text.* Tray "?" counters are placed on the map,
   as other OB items are (section 7).
   - A. "?" counters in the tray, dragged onto own units (conceal) or onto a hex or another "?" (Dummy stacks), as at the
     table.
   - B. A "Conceal" toggle on each placed stack, and an "Add Dummy" stepper per hex.

9. **How many units Detection reveals.** *Chosen: B, settled from the text:* one unit, by Random Selection.
   - A12.15 says the DEFENDER "must immediately reveal at least one concealed unit", and "Random Selection is used to
     determine which of multiple concealed units must lose their concealment".
   - The Q&A [K33-ML] to A12.15: "One DEFENDER unit loses concealment per A12.15, regardless of LOS."
   - A12.14 lists, among the losses in the LOS of a Good Order enemy within 16 hexes, "an enemy Infantry/Cavalry unit
     attempts to enter its Location (see 12.15) during the MPh/RtPh". The Table's Case A has "is in Location that enemy
     Infantry/Cavalry attempt to enter during the MPh/RtPh". Both are read with A12.15, which both cite for this case:
     the Location's concealment is lost as A12.15 says, by revealing the one unit chosen. The rest keep their "?".
   - The options were: A, every concealed unit there by the Table's precedence (A12.121); B, one unit by Random
     Selection.

## 12. Readings taken from the text

- One concealed stack per side and Location; combining removes one "?"; a split tops the moving part with a new "?"
  (A12.11; [K33] 3 → 2 + 2). The Q&A's split creates a Dummy stack in play, which the "only during initial setup"
  sentence does not forbid: that sentence limits creating Dummies, and a split only divides "?" already in play.
- No lone "?" (footnote 18).
- A Dummy stack in the LOS of non-Good Order enemy ground units only takes the Morale Level 7 procedure when attacked (5.2).
- A12.12's setup placement at 17 or more hexes needs no dr and no Concealment Terrain. The Table governs gain "at the end
  of its Player Turn" (A12.121), not setup.
- Inspection uses LOS at any range, hidden and concealed own units included, and Hindrances do not prevent it (A12.16).
- Non-OB "?" at setup and "?" gain in play are automatic for every eligible stack (A12.12, A12.14's voluntary removal).
- Dice are public, and so is their count. Labels hide counters the viewer cannot see. A modifier that depends on a
  concealed fact is disclosed only when it changes an outcome (A12.2, A12.13 EX).
- A Dummy's MF: any allowance a real stack could have, leader and Double Time included. The other seat sees MF spent,
  never MF left (A12.11, A12.16).
- Dummies never reveal hidden Fortifications. A real Good Order stack does, and the owner of the Fortification then
  learns that the stack is real. A12.16 suggests an honour-system house rule for this. The server follows the text and
  adds none.
- Exits are verified at once (A12.16), so an exiting Dummy stack is seen to score nothing and is removed.
- Control changed only by "?" stacks stays undeclared to the other seat until it is verified or the game ends (A26.15).
