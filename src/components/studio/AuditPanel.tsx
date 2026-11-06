import { useMemo } from 'react';
import { ShieldCheck, ScanSearch, MoveDiagonal, MousePointerClick, X, CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudioStore } from '@/stores/studioStore';
import { auditLayout, nudgeFix, AuditIssue } from '@/lib/clearanceAudit';

/** Shared audit computation for the 3D markers, the panel and the toolbar badge. */
export function useAuditIssues(): AuditIssue[] {
  const auditEnabled = useStudioStore((s) => s.auditEnabled);
  const furniture = useStudioStore((s) => s.furniture);
  const openings = useStudioStore((s) => s.openings);
  const room = useStudioStore((s) => s.room);
  return useMemo(
    () => (auditEnabled ? auditLayout(furniture, openings, room) : []),
    [auditEnabled, furniture, openings, room],
  );
}

const KIND_LABEL: Record<AuditIssue['kind'], string> = {
  collision: 'Overlap',
  walkway: 'Walkway',
  door: 'Door',
  window: 'Window',
};

/** Soft amber floor indicators under flagged items (render inside the Canvas). */
export function AuditMarkers() {
  const issues = useAuditIssues();
  if (issues.length === 0) return null;
  return (
    <group>
      {issues.map((issue) => (
        <mesh key={issue.id} position={[issue.anchor[0], 0.03, issue.anchor[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.9, 40]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Slide-out audit card listing each clearance issue with one-tap fixes. */
export function AuditPanel() {
  const auditEnabled = useStudioStore((s) => s.auditEnabled);
  const toggleAudit = useStudioStore((s) => s.toggleAudit);
  const updateFurniture = useStudioStore((s) => s.updateFurniture);
  const beginHistory = useStudioStore((s) => s.beginHistory);
  const select = useStudioStore((s) => s.select);
  const issues = useAuditIssues();

  if (!auditEnabled) return null;

  const nudge = (issue: AuditIssue) => {
    const furniture = useStudioStore.getState().furniture;
    const room = useStudioStore.getState().room;
    const item = furniture.find((f) => issue.instanceIds.includes(f.instanceId) && f.mountType !== 'wall');
    if (!item) return;
    beginHistory();
    const { position, moved } = nudgeFix(item, furniture, room);
    if (moved) {
      updateFurniture(item.instanceId, { position });
    } else {
      // Item is wedged (e.g. between a wall and another piece) — nudge sideways as a fallback.
      const [x, y, z] = item.position;
      updateFurniture(item.instanceId, { position: [x + 1.5, y, z] });
    }
  };

  return (
    <aside
      aria-label="Layout audit"
      className="absolute bottom-24 left-4 z-20 flex max-h-[45dvh] w-80 flex-col overflow-hidden rounded-lg bg-card shadow-elevated"
    >
      <div className="flex items-center justify-between px-4 pt-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <ScanSearch className="h-4 w-4" /> Check My Layout
        </span>
        <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Close audit" onClick={toggleAudit}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {issues.length === 0 ? (
          <p className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> All Clear — walkways, doors and windows look good.
          </p>
        ) : (
          issues.map((issue) => (
            <div key={issue.id} className="rounded-md border p-2.5">
              <p className="flex items-start gap-2 text-xs">
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <span className="font-medium">{KIND_LABEL[issue.kind]} · </span>
                  {issue.message}
                </span>
              </p>
              <div className="mt-2 flex gap-1.5">
                {(issue.kind === 'collision' || issue.kind === 'walkway') && (
                  <Button size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => nudge(issue)}>
                    <MoveDiagonal className="h-3 w-3" /> Fix: Nudge away
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 text-[11px]"
                  onClick={() => select(issue.instanceIds[0])}
                >
                  <MousePointerClick className="h-3 w-3" /> Select item
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
