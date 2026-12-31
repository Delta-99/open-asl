import type { ScenarioDef } from '../../common/statics';

/*
 * A Campaign Game played as one game. Its rules ship only with the historical modules that have one: this build reads
 * no more of it than a catalogue does.
 */

export interface CampaignDateDef {
  id: string;
  title: string;
  time?: string;
  ssr?: ScenarioDef['ssr'];
}

export interface CampaignDef {
  dates: CampaignDateDef[];
  rgs: { oba?: unknown }[];
  dateForces?: { oba?: unknown }[];
}
