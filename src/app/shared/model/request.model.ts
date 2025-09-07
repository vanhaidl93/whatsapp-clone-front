import { HttpClient, HttpParams } from '@angular/common/http';

export interface Pagination {
  page: number;
  size: number;
  sort: string[];
}

export interface Sort {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

export interface Pageable {
  pageNumber: number;
  pageSize: number;
  sort: Sort;
  offset: number;
  paged: boolean;
  unpaged: boolean;
}

export interface Page<T> {
  content: T[];
  pageable: Pageable;
  sort: Sort;
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements: number;
  last: boolean;
  first: boolean;
  empty: boolean;
}

export const createPaginationOption = (pagination: Pagination): HttpParams => {
  let params = new HttpParams();
  params = params
    .append('page', pagination.page)
    .append('size', pagination.size);

  pagination.sort.forEach((value) => {
    params = params.append('sort', value);
  });

  return params;
};
