export type PaginationResult<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type ApiError = {
  error: string;
  details?: unknown;
};
