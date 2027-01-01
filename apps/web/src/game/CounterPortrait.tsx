import type { Piece } from '@asl/engine';
import { leaderName } from '@asl/rules';
import { counterImage, hasBack } from './assets';
import { leaderNamePlacement } from './leaderNameArt';

/** The same fixed recognition name as the board counter, on either face. */
export function CounterPortrait({ env, piece, src, size = 36, alt = '' }: {
  env: { statics: unknown };
  piece: Piece;
  src: string;
  size?: number;
  alt?: string;
}) {
  const name = leaderName(env, piece);
  const back = hasBack(piece.defId) && src === counterImage(piece.defId, true);
  return <NamedCounterPortrait src={src} size={size} alt={alt} name={name} back={back} />;
}

/** Counter art shared by live pieces and the briefing, which has no game state yet. */
export function NamedCounterPortrait({ src, size = 36, alt = '', name, back = false }: {
  src: string;
  size?: number;
  alt?: string;
  name: string | undefined;
  back?: boolean;
}) {
  const img = <img src={src} alt={alt} width={size} height={size} draggable={false} />;
  if (!name) return img;
  const placement = leaderNamePlacement(back, name);
  return (
    <span style={{ position: 'relative', display: 'inline-flex', flex: 'none', width: size, height: size }}>
      {img}
      <span style={{ position: 'absolute', left: `${placement.x * 100}%`, top: `${placement.y * 100}%`, transform: 'translate(-50%, -50%) rotate(-90deg)', color: '#111', font: `bold ${size * placement.fontSize}px/1 Arial, sans-serif`, whiteSpace: 'nowrap', pointerEvents: 'none' }}>{name}</span>
    </span>
  );
}
