import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (typeof window === 'undefined') {
    return next(req);
  }

  const token = localStorage.getItem('token');
  if (token && (req.url.includes('/todos') || req.url.includes('/notifications') || req.url.includes('/auth/me'))) {
    const cloned = req.clone({
      setHeaders: {
        'x-auth-token': token,
      },
    });
    return next(cloned);
  }

  return next(req);
};
