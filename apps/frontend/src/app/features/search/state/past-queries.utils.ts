import { EntityState } from '@ngrx/entity';
import { pastQueriesAdapter } from './search.adapters';
import { normalizeQuery } from '../../../shared/utils';
import {
  MAX_PAST_QUERIES,
  MIN_QUERY_LENGTH,
  PastQuery,
} from '../../../shared/models';

export function recordPastQuery(
  pastQueries: EntityState<PastQuery>,
  query: string,
  resultCount: number,
): EntityState<PastQuery> {
  if (query.trim().length < MIN_QUERY_LENGTH || resultCount <= 0) {
    return pastQueries;
  }

  const id = normalizeQuery(query);
  const existing = pastQueries.entities[id];
  let next = pastQueries;

  if (existing) {
    next = pastQueriesAdapter.updateOne(
      {
        id,
        changes: {
          timestamp: Date.now(),
          usageCount: existing.usageCount + 1,
          resultCount,
        },
      },
      next,
    );
  } else {
    next = pastQueriesAdapter.addOne(
      {
        id,
        text: query.trim(),
        timestamp: Date.now(),
        usageCount: 1,
        resultCount,
      },
      next,
    );
  }

  const overflow = pastQueriesAdapter
    .getSelectors()
    .selectAll(next)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(MAX_PAST_QUERIES)
    .map((q) => q.id);

  return overflow.length
    ? pastQueriesAdapter.removeMany(overflow, next)
    : next;
}
