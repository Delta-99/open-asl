import type { RuleModule } from '@asl/engine';
import type { ContentExtension } from '../extensions';

/* The historical modules ship apart from Open ASL: this build installs none. */
export const COMMERCIAL_EXTENSIONS: readonly ContentExtension[] = [];
export const COMMERCIAL_SSR_MODULES: Record<string, RuleModule> = {};
