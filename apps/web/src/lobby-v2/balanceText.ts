import type { Balance } from '@asl/platform';
import { t } from '../i18n';

/** The ranked results' balance in words, naming the side by its name on the card, not its id. */
export function balanceText(balance: Balance | null, sides: readonly { side: string; name: string }[]): string | null {
  if (!balance) return null;
  if (balance.kind === 'balanced') return t('lobby.scenarioExplorer.balanced');
  const side = sides.find((x) => x.side === balance.side)?.name ?? balance.side;
  return t(balance.kind === 'leans' ? 'lobby.scenarioExplorer.leans' : 'lobby.scenarioExplorer.favored', { side });
}
