import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import type { QueryEnv } from '@asl/engine';
import type { MatchDoc, UserDoc } from '@asl/platform';

/*
 * What the match functions ask of a deployment's season campaigns. This build has none: no match is a season
 * battle, so there is never anything to score or record.
 */

type User = { ref: DocumentReference<UserDoc>; data: UserDoc };

export const seasonScoreOf = (_match: MatchDoc, _env: QueryEnv, _side: string, _enemy: string, _won: boolean): null => null;
export const seasonBattleEnded = async (_tx: Transaction, _matchId: string, _match: MatchDoc, _user: User, _outcome: string, _score: never): Promise<(() => void) | null> => null;
export const seasonBattleConceded = async (_tx: Transaction, _matchId: string, _match: MatchDoc, _user: User, _fought: boolean): Promise<(() => void) | null> => null;
export const seasonBattleVoided = async (_tx: Transaction, _matchId: string, _match: MatchDoc): Promise<(() => void) | null> => null;
