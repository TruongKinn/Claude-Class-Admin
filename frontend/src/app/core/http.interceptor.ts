import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { ApiConfig, SILENT } from './api';
import { Session } from './session';
import { Toast } from './toast';

/** Các đường dẫn công khai: không gắn token, 401 không làm mới phiên. */
const PUBLIC = /\/(auth\/register|public\/config)$/;

/** Gắn Bearer, làm mới phiên một lần khi 401, hiện lỗi ProblemDetail. */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(ApiConfig);
  const session = inject(Session);
  const toast = inject(Toast);
  if (!req.url.startsWith(config.base() + '/')) return next(req);

  const open = PUBLIC.test(req.url);
  let used: string | null = null;
  const send = (request: HttpRequest<unknown>) => {
    used = open ? null : session.accessToken();
    return next(
      used ? request.clone({ setHeaders: { Authorization: `Bearer ${used}` } }) : request,
    );
  };
  const user = session.user()?.id;

  return send(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || open || req.url.endsWith('/auth/me'))
        return throwError(() => error);
      // Yêu cầu khác đã làm mới xong trong lúc chờ thì chỉ cần gửi lại.
      const renewed =
        session.accessToken() && session.accessToken() !== used
          ? Promise.resolve(true)
          : session.refresh();
      return from(renewed).pipe(
        switchMap((ok) => {
          // Người dùng đã đổi trong lúc chờ thì không gửi lại yêu cầu của người cũ.
          if (ok && session.user()?.id === user) return send(req);
          if (!ok) session.expire();
          return throwError(() => error);
        }),
        catchError((again: HttpErrorResponse) => {
          if (again !== error && again.status === 401) session.expire();
          return throwError(() => again);
        }),
      );
    }),
    catchError((error: HttpErrorResponse) => {
      // Phiên đã mất thì expire() đã báo rồi.
      const gone = error.status === 401 && !open && !session.user();
      if (!req.context.get(SILENT) && !gone) toast.show(errorText(error));
      return throwError(() => error);
    }),
  );
};

export function errorText(error: HttpErrorResponse): string {
  if (error.status === 0) return 'Không kết nối được máy chủ.';
  const detail = (error.error as { detail?: unknown } | null)?.detail;
  return typeof detail === 'string' && detail ? detail : 'Có lỗi xảy ra, hãy thử lại.';
}
