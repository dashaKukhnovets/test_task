export interface PaginationParams {
  offset: number;
  limit: number;
}

export function clampPagination(
  offset = 0,
  limit = 50,
  maxLimit = 100,
): PaginationParams {
  return {
    offset: Math.max(0, offset),
    limit: Math.min(Math.max(1, limit), maxLimit),
  };
}
