import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { RotateCw } from 'lucide-react';
import { getLibrary } from '../../api/library';
import { buildUpNext, CATEGORY_META, UP_NEXT_VISIBLE, type UpNextItem } from '../../utils/upNext.utils';

function Row({
  entry,
  onNavigate,
}: {
  entry: UpNextItem;
  onNavigate: (contentId: string) => void;
}) {
  const { libraryItem, category } = entry;
  const { content } = libraryItem;

  return (
    <div
      className="flex items-center gap-3 py-2.5 cursor-pointer hover:bg-[rgb(var(--color-bg-page))] -mx-2 px-2 rounded transition-colors"
      onClick={() => onNavigate(content.id)}
    >
      <div className="flex-shrink-0 w-14 h-20 rounded overflow-hidden bg-[rgb(var(--color-border-default))]">
        {content.poster_url ? (
          <img src={content.poster_url} alt={content.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <span className="text-base leading-snug font-medium text-[rgb(var(--color-text-primary))] truncate block">
          {content.title}
        </span>
        <span className="text-sm text-[rgb(var(--color-text-secondary))] truncate block mt-0.5">
          {CATEGORY_META[category].reason(libraryItem)}
        </span>
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-2.5 animate-pulse">
      <div className="flex-shrink-0 w-14 h-20 rounded bg-[rgb(var(--color-border-default))]" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-4 w-2/3 rounded bg-[rgb(var(--color-border-default))]" />
        <div className="h-3.5 w-1/3 rounded bg-[rgb(var(--color-border-default))]" />
      </div>
    </div>
  );
}

function Card({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="h-full bg-[rgb(var(--color-bg-surface))] border border-[rgb(var(--color-border-default))] rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-medium text-[rgb(var(--color-text-tertiary))]">Up next</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function ContinueWatching() {
  const [, setLocation] = useLocation();
  const [offset, setOffset] = useState(0);

  const watchingQuery = useQuery({
    queryKey: ['library', 'watching'],
    queryFn: () => getLibrary('watching', undefined, undefined, 1, 100),
    staleTime: 60_000,
  });
  const backlogQuery = useQuery({
    queryKey: ['library', 'plan_to_watch'],
    queryFn: () => getLibrary('plan_to_watch', undefined, undefined, 1, 100),
    staleTime: 60_000,
  });
  const ranked = useMemo(
    () => buildUpNext(watchingQuery.data?.items ?? [], backlogQuery.data?.items ?? []),
    [watchingQuery.data, backlogQuery.data]
  );

  const isLoading = watchingQuery.data === undefined || backlogQuery.data === undefined;

  const handleNavigate = (contentId: string) => {
    setLocation(`/library?open=${contentId}`);
  };

  if (isLoading) {
    return (
      <Card>
        <div className="divide-y divide-[rgb(var(--color-border-default))]">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </Card>
    );
  }

  if (ranked.length === 0) {
    return (
      <Card>
        <p className="text-sm text-[rgb(var(--color-text-secondary))]">
          Nothing to watch next yet.
        </p>
        <button
          onClick={() => setLocation('/search')}
          className="mt-2 text-sm font-medium text-[#646cff] hover:underline cursor-pointer"
        >
          Find something to watch
        </button>
      </Card>
    );
  }

  // When there are more suggestions than fit, cycle through them in place (wrapping around).
  const canCycle = ranked.length > UP_NEXT_VISIBLE;
  const visible = canCycle
    ? Array.from({ length: UP_NEXT_VISIBLE }, (_, i) => ranked[(offset + i) % ranked.length])
    : ranked;

  const refreshAction = canCycle ? (
    <button
      onClick={() => setOffset((o) => (o + UP_NEXT_VISIBLE) % ranked.length)}
      aria-label="Show more suggestions"
      className="flex items-center gap-1 text-[11px] font-medium text-[rgb(var(--color-text-tertiary))] hover:text-[#646cff] transition-colors cursor-pointer"
    >
      <RotateCw size={13} />
      More
    </button>
  ) : undefined;

  return (
    <Card action={refreshAction}>
      <div className="divide-y divide-[rgb(var(--color-border-default))]">
        {visible.map((entry) => (
          <Row
            key={entry.libraryItem.id}
            entry={entry}
            onNavigate={handleNavigate}
          />
        ))}
      </div>

      <button
        onClick={() => setLocation('/library')}
        className="mt-2 text-xs font-medium text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] transition-colors cursor-pointer"
      >
        View all in your library
      </button>
    </Card>
  );
}
