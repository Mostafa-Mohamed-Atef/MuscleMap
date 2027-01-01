import { useInfiniteQuery } from '@tanstack/react-query';
import type { AxiosResponse } from 'axios';
import type { PaginatedResponse } from '../types';

/** Load a paginated endpoint page by page and expose it as one list. */
export function usePages<T>(
  queryKey: unknown[],
  fetchPage: (page: number) => Promise<AxiosResponse<PaginatedResponse<T>>>,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam).then((r) => r.data),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });
  return {
    ...query,
    items: query.data?.pages.flatMap((page) => page.results) ?? [],
    total: query.data?.pages[0]?.count ?? 0,
  };
}
