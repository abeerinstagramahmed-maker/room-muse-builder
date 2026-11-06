import { useState } from 'react';
import { Wallet, X, ShoppingCart } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useStudioStore } from '@/stores/studioStore';
import { budgetState, formatRoomTotal } from '@/lib/budget';
import { getFinish } from '@/lib/finishes';
import { StudioProduct } from '@/hooks/useStudioProducts';
import { toast } from 'sonner';

export interface BudgetEntry {
  instanceId: string;
  product: StudioProduct;
  finish?: string;
}

interface Props {
  entries: BudgetEntry[];
  onAddAll: () => void;
}

const RING_R = 7;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Live room budget gauge for the Studio toolbar: room total, item count,
 * optional target with a progress ring, and a popover breakdown with
 * per-piece remove and a one-tap "Add all to Cart".
 */
export function BudgetChip({ entries, onAddAll }: Props) {
  const budget = useStudioStore((s) => s.budget);
  const setBudget = useStudioStore((s) => s.setBudget);
  const deleteFurniture = useStudioStore((s) => s.deleteFurniture);
  const [draft, setDraft] = useState(budget != null ? String(Math.round(budget)) : '');

  const total = entries.reduce((sum, e) => sum + e.product.price, 0);
  const state = budgetState(total, entries.length, budget);
  const dash = state.ratio === null ? 0 : Math.min(1, state.ratio) * RING_C;
  const ringColor = state.tone === 'warn' ? '#f59e0b' : state.tone === 'ok' ? '#34d399' : 'hsl(var(--muted-foreground))';

  const applyBudget = () => {
    const v = Number(draft);
    if (draft.trim() === '') {
      setBudget(null);
      toast.success('Budget cleared.');
    } else if (Number.isFinite(v) && v > 0) {
      setBudget(v);
      toast.success(`Budget set to $${Math.round(v).toLocaleString('en-US')}.`);
    } else {
      toast.error('Enter a budget above $0.');
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2" title="Room budget">
          <span className="relative inline-flex h-7 w-7 items-center justify-center">
            <svg viewBox="0 0 20 20" className="absolute inset-0 h-7 w-7 -rotate-90">
              <circle cx="10" cy="10" r={RING_R} fill="none" strokeWidth="2.5" className="stroke-muted" />
              {state.ratio !== null && (
                <circle
                  cx="10"
                  cy="10"
                  r={RING_R}
                  fill="none"
                  strokeWidth="2.5"
                  stroke={ringColor}
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${RING_C - dash}`}
                />
              )}
            </svg>
            <Wallet className="h-3 w-3" />
          </span>
          <span className="text-xs font-medium">{formatRoomTotal(total, entries.length)}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Room Budget</p>
          <span className={`text-xs font-medium ${state.tone === 'warn' ? 'text-amber-600' : 'text-muted-foreground'}`}>
            {state.ratio !== null
              ? `${Math.round(state.ratio * 100)}% of $${Math.round(state.budget!).toLocaleString('en-US')}`
              : 'No target set'}
          </span>
        </div>
        <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
          {entries.length === 0 && (
            <p className="py-4 text-center text-xs text-muted-foreground">No furniture placed yet.</p>
          )}
          {entries.map((e) => (
            <div key={e.instanceId} className="flex items-center gap-2 rounded-md border p-1.5">
              {e.product.thumbnailUrl ? (
                <img src={e.product.thumbnailUrl} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
              ) : (
                <div className="h-10 w-10 shrink-0 rounded-md bg-muted" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{e.product.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {getFinish(e.finish)?.label ?? 'Standard finish'}
                </p>
              </div>
              <span className="text-xs font-semibold">${Math.round(e.product.price).toLocaleString('en-US')}</span>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${e.product.name} from room`}
                onClick={() => deleteFurniture(e.instanceId)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
        <Separator className="my-3" />
        <div className="flex items-center gap-1.5">
          <Input
            className="h-8"
            inputMode="decimal"
            placeholder="Target spend ($)"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyBudget()}
          />
          <Button size="sm" variant="outline" className="h-8 shrink-0" onClick={applyBudget}>
            Set
          </Button>
        </div>
        <Button size="sm" className="mt-2 w-full gap-1.5" disabled={entries.length === 0} onClick={onAddAll}>
          <ShoppingCart className="h-4 w-4" /> Add all to Cart
          {total > 0 && <span className="text-xs opacity-80">(${Math.round(total).toLocaleString('en-US')})</span>}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
