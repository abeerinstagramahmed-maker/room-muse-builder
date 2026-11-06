import { useState } from 'react';
import { Html } from '@react-three/drei';
import { RotateCw, Copy, Magnet, Paintbrush, Trash2 } from 'lucide-react';
import { PlacedFurniture } from '@/types/studio';
import { useStudioStore } from '@/stores/studioStore';
import { FINISHES, finishGroupsForCategory, getFinish } from '@/lib/finishes';
import { clampToFloor } from '@/lib/roomLayout';
import { alignToNearestWall } from '@/lib/placement';

interface Props {
  item: PlacedFurniture;
}

const hudButton =
  'flex h-8 w-8 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground';

/**
 * In-canvas floating action bubble shown above the selected piece:
 * rotate, duplicate, align to wall, quick finish swatches and delete.
 */
export function FloatingHUD({ item }: Props) {
  const updateFurniture = useStudioStore((s) => s.updateFurniture);
  const duplicateFurniture = useStudioStore((s) => s.duplicateFurniture);
  const deleteFurniture = useStudioStore((s) => s.deleteFurniture);
  const beginHistory = useStudioStore((s) => s.beginHistory);
  const room = useStudioStore((s) => s.room);
  const [showFinishes, setShowFinishes] = useState(false);

  const rotate90 = () => {
    const rot = item.rotationY + Math.PI / 2;
    // Rotating swaps the footprint extents, so re-clamp inside the room.
    const halfW = (item.size[0] * item.scale) / 2;
    const halfD = (item.size[2] * item.scale) / 2;
    const sideways = Math.abs(Math.sin(rot)) > 0.5;
    const [x, z] = clampToFloor(item.position[0], item.position[2], room, sideways ? [halfD, halfW] : [halfW, halfD]);
    updateFurniture(item.instanceId, { rotationY: rot, position: [x, item.position[1], z] });
  };

  const alignToWall = () => {
    if (item.mountType === 'wall') return;
    const { position, rotationY } = alignToNearestWall(item, room);
    beginHistory();
    updateFurniture(item.instanceId, { position, rotationY });
  };

  const setFinish = (id: string) => {
    beginHistory();
    updateFurniture(item.instanceId, { finish: item.finish === id ? undefined : id });
  };

  const activeGroups = finishGroupsForCategory(item.category);

  return (
    <Html
      position={[0, item.size[1] * item.scale + 0.55, 0]}
      center
      zIndexRange={[70, 0]}
      style={{ pointerEvents: 'auto' }}
    >
      <div className="flex flex-col items-center gap-1.5 select-none">
        {showFinishes && (
          <div className="flex max-w-[240px] flex-wrap justify-center gap-1.5 rounded-full border bg-background/95 p-2 shadow-elevated backdrop-blur-xl">
            {FINISHES.filter((f) => activeGroups.includes(f.group)).map((f) => {
              const active = item.finish === f.id;
              return (
                <button
                  key={f.id}
                  aria-label={`Finish: ${f.label}`}
                  title={f.label}
                  aria-pressed={active}
                  onClick={() => setFinish(f.id)}
                  className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                    active ? 'border-primary ring-2 ring-primary/40' : 'border-border'
                  }`}
                  style={{ backgroundColor: f.color }}
                />
              );
            })}
          </div>
        )}
        <div className="flex items-center gap-0.5 rounded-full border bg-background/95 p-1 shadow-elevated backdrop-blur-xl">
          <button className={hudButton} title="Rotate 90°" aria-label="Rotate 90 degrees" onClick={rotate90}>
            <RotateCw className="h-4 w-4" />
          </button>
          <button className={hudButton} title="Duplicate" aria-label="Duplicate piece" onClick={() => duplicateFurniture(item.instanceId)}>
            <Copy className="h-4 w-4" />
          </button>
          {item.mountType !== 'wall' && (
            <button className={hudButton} title="Align to nearest wall" aria-label="Align to nearest wall" onClick={alignToWall}>
              <Magnet className="h-4 w-4" />
            </button>
          )}
          <button
            className={`${hudButton} ${showFinishes ? 'bg-muted text-foreground' : ''}`}
            title="Change finish"
            aria-label="Change finish"
            aria-pressed={showFinishes}
            onClick={() => setShowFinishes((v) => !v)}
          >
            <Paintbrush className="h-4 w-4" />
          </button>
          <button className={`${hudButton} hover:text-destructive`} title="Delete" aria-label="Delete piece" onClick={() => deleteFurniture(item.instanceId)}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        {getFinish(item.finish) && !showFinishes && (
          <span className="rounded-full bg-background/90 px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur">
            {getFinish(item.finish)!.label}
          </span>
        )}
      </div>
    </Html>
  );
}
