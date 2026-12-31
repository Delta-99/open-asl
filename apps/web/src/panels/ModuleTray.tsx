import type { DragEvent } from 'react';
import type { HexId } from '@asl/engine';
import { DRAG_TYPE } from '../board/BoardView';
import { markerImage } from '../game/assets';
import type { ModuleTrayCounter } from '../game/gameExtension';
import { t } from '../i18n';

/** The drag payload of a module's setup counter: the prefix, then its key. */
export const MODULE_DRAG = 'module:';

interface Props {
  title: string;
  hint: string;
  counters: ModuleTrayCounter[];
  hexLabel(hex: HexId): string;
  /** The counter in hand, by key. */
  picked: string | null;
  onPick(key: string): void;
  onTakeBack(key: string): void;
}

const acceptDrag = (e: DragEvent) => {
  if (e.dataTransfer.types.includes(DRAG_TYPE)) e.preventDefault();
};

/**
 * The counters a module's order of battle gives the side besides its units (a Roadblock), under the unit tray: each is
 * dragged onto the map (or clicked, then a hex clicked) like a unit. A placed one shows its hex, × takes it back, and
 * dragging it again moves it; dropped back on the tray it comes off the map.
 */
export function ModuleTray({ title, hint, counters, hexLabel, picked, onPick, onTakeBack }: Props) {
  const placed = counters.filter((c) => c.at).length;
  return (
    <div
      className="tray module-tray"
      onDragOver={acceptDrag}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(DRAG_TYPE);
        if (!id.startsWith(MODULE_DRAG)) return;
        e.preventDefault();
        const key = id.slice(MODULE_DRAG.length);
        if (counters.some((c) => c.key === key && c.at)) onTakeBack(key);
      }}
    >
      <h4>
        {title} <span className="muted">{t('panels.setupTray.placedCount', { placed, total: counters.length })}</span>
      </h4>
      <p className="muted small">{hint}</p>
      <div className="tray-grid">
        {counters.map((c) => (
          <button
            key={c.key}
            className={`tray-counter ${picked === c.key ? 'picked' : ''} ${c.at ? 'placed' : ''} ${c.hidden ? 'hidden' : ''}`}
            title={c.label}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE, MODULE_DRAG + c.key);
              e.dataTransfer.effectAllowed = 'move';
              if (picked !== c.key) onPick(c.key);
            }}
            onClick={() => onPick(c.key)}
          >
            <img src={markerImage(c.marker) ?? ''} alt={c.label} width={52} height={52} draggable={false} />
            {c.at && (
              <span
                className="tray-hex"
                role="button"
                title={t('panels.setupTray.takeBack')}
                onClick={(e) => {
                  e.stopPropagation();
                  onTakeBack(c.key);
                }}
              >
                {hexLabel(c.at)} ×
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
