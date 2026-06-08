import type { Request } from "express";

export type PaginationOptions = {
  page: number;
  limit: number;
  offset: number;
};

export type SortOrder = "ASC" | "DESC";

export const parsePagination = (req: Request): PaginationOptions => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const rawLimit = Math.max(Number(req.query.limit) || 20, 1);
  const limit = Math.min(rawLimit, 100);

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
};

export const parseSort = (
  req: Request,
  allowedFields: string[],
  defaultField: string,
): [string, SortOrder] => {
  const sortBy = String(req.query.sortBy || defaultField);
  const sortOrder = String(req.query.sortOrder || "DESC").toUpperCase() === "ASC"
    ? "ASC"
    : "DESC";

  return [
    allowedFields.includes(sortBy) ? sortBy : defaultField,
    sortOrder,
  ];
};

export const paginatedResponse = <T>(
  rows: T[],
  count: number,
  pagination: PaginationOptions,
) => ({
  items: rows,
  pagination: {
    page: pagination.page,
    limit: pagination.limit,
    total: count,
    totalPages: Math.ceil(count / pagination.limit),
  },
});
