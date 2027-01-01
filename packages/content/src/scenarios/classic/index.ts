import type { ScenarioDef } from '@asl/rules';
import { ASL_CLASSIC_E } from './asl-classic-e';
import { ASL_CLASSIC_F } from './asl-classic-f';
import { ASL_CLASSIC_I } from './asl-classic-i';
import { ASL_CLASSIC_J } from './asl-classic-j';
import { ASL_CLASSIC_T2 } from './asl-classic-t2';
import { ASL_CLASSIC_T5 } from './asl-classic-t5';
import { ASL_CLASSIC_T6 } from './asl-classic-t6';
import { ASL_CLASSIC_A } from './asl-classic-a';
import { ASL_CLASSIC_B } from './asl-classic-b';
import { ASL_CLASSIC_C } from './asl-classic-c';
import { ASL_CLASSIC_D } from './asl-classic-d';
import { ASL_CLASSIC_T1 } from './asl-classic-t1';
import { ASL_CLASSIC_T3 } from './asl-classic-t3';
import { ASL_CLASSIC_T4 } from './asl-classic-t4';
import { ASL_CLASSIC_G } from './asl-classic-g';
import { ASL_CLASSIC_H } from './asl-classic-h';

/*
 * The classic ASL scenario cards MMP offers as free downloads (A-J, T1-T6), played under the full ASL rules on the
 * geomorphic boards 1-5 and 22. One file per card; this list keeps card order.
 */

const CARD_ORDER = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6'];

const byCard = (a: ScenarioDef, b: ScenarioDef) => CARD_ORDER.indexOf(a.number ?? '') - CARD_ORDER.indexOf(b.number ?? '');

export const ASL_CLASSIC_SCENARIOS: ScenarioDef[] = [
  // cards
  ASL_CLASSIC_A,
  ASL_CLASSIC_E,
  ASL_CLASSIC_F,
  ASL_CLASSIC_I,
  ASL_CLASSIC_J,
  ASL_CLASSIC_T2,
  ASL_CLASSIC_T5,
  ASL_CLASSIC_T6,
  ASL_CLASSIC_T4,
  ASL_CLASSIC_T3,
  ASL_CLASSIC_T1,
  ASL_CLASSIC_D,
  ASL_CLASSIC_C,
  ASL_CLASSIC_B,
  ASL_CLASSIC_G,
  ASL_CLASSIC_H,
].sort(byCard);
