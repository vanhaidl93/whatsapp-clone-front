import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Oauth2AuthService } from '../oauth2-auth.service';
import { tap } from 'rxjs';

export const authExpiredInterceptor: HttpInterceptorFn = (req, next) => {
  const oauth2Service = inject(Oauth2AuthService);

  return next(req).pipe(
    // perform side-effects
    tap({
      error: (error: HttpErrorResponse) => {

        if (
          error.status === 401 &&
          error.url &&
          oauth2Service.isAuthenticated()
        ) {
          oauth2Service.login();
        }
      },
    })
  );
};
