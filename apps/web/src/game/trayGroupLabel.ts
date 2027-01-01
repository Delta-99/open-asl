import type { ScenarioForce } from '@asl/rules';
import { t } from '../i18n';

/**
 * The heading of a scenario group in the set-up tray: the card's name for it. A unit the balance adds to "any group"
 * (`joinsAnyOf`, e.g. "Add one Hero to any German group") is a force of its own built from the groups' ids, so it is named
 * for what it does, never by that id.
 */
export function trayGroupLabel(f: ScenarioForce, index: number): string {
  if (f.group) return f.group;
  if (f.joinsAnyOf?.length) return t('screen.setup.joinsAnyGroup');
  return f.id ?? t('screen.setup.group', { n: index + 1 });
}
