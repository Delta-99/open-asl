import { sha256Hex, type Ctx, type RuleModule } from '@asl/engine';

/*
 * Fresh ids for pieces and records a full ASL rule creates in play (a Deployed HS, a hero, a created leader, a capture,
 * a Flame, a pending choice). Built from the event count (`state.seq`) they would tell a seat how much happened out of
 * its sight (A12.1 footnote 18: the referee "reports to the opponent only those moves and attacks which he judges the
 * opponent will be able to see"). These come from a counter of their own, keyed by the dice generator's state, which no
 * view holds, so the number says nothing of hidden events and cannot be guessed. The Starter Kit keeps its `seq` ids.
 */

const EXT = 'asl.freshId';

/** The next fresh number (its own counter; never the event count). */
export function freshNumber(ctx: Ctx): number {
  const n = ((ctx.state.ext[EXT] as { n: number } | undefined)?.n ?? 0) + 1;
  ctx.emit('asl.freshId.state', { n });
  return n;
}

/** A fresh id: `<prefix><n>.<hash>`, the hash keyed by the dice generator's state (`VIEW_RNG` in every view). */
export function freshId(ctx: Ctx, prefix: string): string {
  const n = freshNumber(ctx);
  return `${prefix}${n}.${sha256Hex(`${JSON.stringify(ctx.state.rng)}:${prefix}:${n}`).slice(0, 6)}`;
}

export const aslFreshIdModule: RuleModule = {
  id: 'asl.freshId',
  ref: 'ASLRB A12.1 footnote 18',
  install(r) {
    r.event<{ n: number }>({ type: 'asl.freshId.state', apply: (d, p) => void (d.ext[EXT] = { n: p.n }) });
    // The count is the server's: a view holds none of it.
    r.redact({ id: 'asl.freshId.redact', ext: EXT, events: ['asl.freshId.state'], redactExt: () => undefined, redactEvent: () => null });
  },
};
