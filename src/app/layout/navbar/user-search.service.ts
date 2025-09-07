import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  catchError,
  debounce,
  debounceTime,
  distinctUntilChanged,
  Observable,
  of,
  Subject,
  subscribeOn,
  switchMap,
  timer,
} from 'rxjs';
import { BaseUser } from '../../shared/model/user.model';
import { State } from '../../shared/model/state.model';
import { SearchQuery } from './user-search.model';
import { createPaginationOption } from '../../shared/model/request.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class UserSearchService {
  http = inject(HttpClient);

  private searchQuery$ = new Subject<SearchQuery>();
  private searchResult$ = new Subject<State<Array<BaseUser>>>();
  searchResult = this.searchResult$.asObservable();

  constructor() {
    this.listenQueryToSearch();
  }

  search(searchQuery: SearchQuery) {
    this.searchQuery$.next(searchQuery);
  }

  private listenQueryToSearch() {
    this.searchQuery$.pipe(
      distinctUntilChanged(), // emit initial data, then only emit data if the sequence character is distinct.
      debounce(() => timer(300)), // debounce emit the last typed character, timer: 300ms. 
      switchMap((query) => this.fetchResult(query).pipe( // intial value, empty query --> fetch all users. (LIKE%%)
          catchError((error) => {
            this.searchResult$.next(State.builder<Array<BaseUser>>().forError(error)
            );
            return of([]);
          })
        )
      )
    ).subscribe({
      next: users => this.searchResult$.next(State.builder<Array<BaseUser>>().forSuccess(users)),
      error: error => this.searchResult$.next(State.builder<Array<BaseUser>>().forError(error))
    });
  }

  private fetchResult(searchQuery: SearchQuery): Observable<Array<BaseUser>> {
    let params = createPaginationOption(searchQuery.page);
    params = params.set('query', searchQuery.query);
    return this.http.get<Array<BaseUser>>(`${environment.API_URL}/users/search`, {
      params,
    });
  }

}
