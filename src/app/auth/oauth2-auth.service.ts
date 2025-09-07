import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
  HttpStatusCode,
} from '@angular/common/http';
import {
  computed,
  inject,
  Injectable,
  signal,
  WritableSignal,
} from '@angular/core';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import Keycloak from 'keycloak-js';
import { environment } from '../../environments/environment';
import { State } from '../shared/model/state.model';
import { ConnectedUser } from '../shared/model/user.model';
import {
  catchError,
  from,
  interval,
  Observable,
  of,
  shareReplay,
  Subject,
  switchMap,
} from 'rxjs';
import { fromPromise } from 'rxjs/internal/observable/innerFrom';
import { AuthModalComponent } from './auth-modal/auth-modal.component';
import { SseService } from '../messages/service/sse.service';
import dayjs, { Dayjs } from 'dayjs';

@Injectable({
  providedIn: 'root',
})
export class Oauth2AuthService {
  http = inject(HttpClient);
  modalService = inject(NgbModal);
  sseService = inject(SseService);

  notConnected = 'NOT_CONNECTED';
  accessToken: string | undefined;
  private authModalRef: NgbModalRef | undefined;

  private keycloak = new Keycloak({
    url: environment.keycloak.url,
    realm: environment.keycloak.realm,
    clientId: environment.keycloak.clientId,
  });

  // refresh the token every 10s
  private MIN_TOKEN_VALIDITY_MILISECONDS: number = 10000;

  private fetchUserHttp$ = new Observable<ConnectedUser>();

  private lastSeen$ = new Subject<State<Dayjs>>();
  lastSeen = this.lastSeen$.asObservable();

  private fetchUser$: WritableSignal<State<ConnectedUser>> = signal(
    State.builder<ConnectedUser>().forSuccess({ email: this.notConnected }) // initial value
  );
  fetchUser = computed(() => this.fetchUser$()); 

  constructor() {
    this.initFetchUserCaching(false);
  }

  initAuthentication() {
    from(
      this.keycloak.init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri:
          window.location.origin + '/assets/silentCheckSsoRedirectUri.html', // silent check  SSO.
      })
    ).subscribe((isAuthenticated) => {
      if (isAuthenticated) {
        this.accessToken = this.keycloak.token;
        this.fetch();
        this.initUpdateTokenRefresh();

        // subscribe server send event
        this.sseService.subscribe(this.accessToken!);
        if (this.authModalRef) {
          // A reference to the newly opened modal
          this.authModalRef.close();
        }
      } else {
        // Opens a new modal window with the specified content (AuthModalComponent) and supplied options.
        this.authModalRef = this.modalService.open(AuthModalComponent, {
          centered: true,
          backdrop: 'static',
        });
      }
    });
  }

  fetch() {
    this.fetchUserHttp$.subscribe({
      next: (user: ConnectedUser) =>
        this.fetchUser$.set(State.builder<ConnectedUser>().forSuccess(user)),
      error: (error: HttpErrorResponse) => {
        this.fetchUser$.set(State.builder<ConnectedUser>().forError(error));
      },
    });
  }

  initFetchUserCaching(forceResycn: boolean) {
      const params = new HttpParams().set('forceReSync', forceResycn);
      this.fetchUserHttp$ = this.http
        .get(`${environment.API_URL}/users/get-authenticated-user`, {
          params,
        })
        .pipe(
          catchError(() => of({ email: this.notConnected })),
          shareReplay(1)
        );
    }
  
  initUpdateTokenRefresh() {
    interval(this.MIN_TOKEN_VALIDITY_MILISECONDS)
      .pipe(
        switchMap(() =>
          from(this.keycloak.updateToken(this.MIN_TOKEN_VALIDITY_MILISECONDS))
        )
      )
      .subscribe({
        next: (isRefreshed) => {
          if (isRefreshed) {
            this.accessToken = this.keycloak.token;
          }
        },
        error: (error) => console.error('Failed to refresh token' + error),
      });
  }

  login(): void {
    this.keycloak.login();
  }

  logout() {
    this.keycloak.logout();
  }

  goToProfilePage(): void {
    // redirect to Account console
    this.keycloak.accountManagement();
  }

  isAuthenticated(): boolean {
    return this.keycloak.authenticated!;
  }

  handleLastSeen(userPublicId: string): void{
    const params = new HttpParams().set('userPublicId', userPublicId);
    this.http.get<Date>(`${environment.API_URL}/users/get-last-seen`,{params}).subscribe({
      next: lastSeen => this.lastSeen$.next(State.builder<Dayjs>().forSuccess(dayjs(lastSeen))),
      error: error => this.lastSeen$.next(State.builder<Dayjs>().forError(error))
    });
  }
}
