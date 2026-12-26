import { t } from './i18n';

/**
 * What the interface calls the computer opponent. Every place that shows the name asks here, so a deployment that gives
 * its opponent a name of its own, the same in every language, replaces this one file.
 */
export const computerName = (): string => t('ui.computer');
