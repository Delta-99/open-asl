import { gravatarUrl, rankFor, type UserDoc, type WreathId } from '@asl/platform';
import { WreathRing } from '../deployment';
import { RankInsignia } from './RankInsignia';

/**
 * A player's picture: their upload, or their Gravatar (an identicon when they have none).
 * With `xp` the rank insignia sits on its corner, as it does wherever a player is shown in the Lobby. A season wreath
 * the player wears (a public profile's `wreath`) is drawn around it.
 */
export function Avatar({ profile, size = 40, xp }: { profile: Pick<UserDoc, 'photoURL' | 'gravatarHash' | 'displayName'> & { wreath?: WreathId | null }; size?: number; xp?: number }) {
  const src = profile.photoURL ?? gravatarUrl(profile.gravatarHash, size * 2);
  const img = <img className="avatar" src={src} width={size} height={size} alt="" title={profile.displayName} style={{ width: size, height: size }} />;
  const pic = xp === undefined ? img : <span className="avatar-wrap" style={{ width: size, height: size }}>{img}<RankInsignia rank={rankFor(xp)} size={Math.round(size * 0.46)} /></span>;
  return <WreathRing wreath={profile.wreath} size={size}>{pic}</WreathRing>;
}
