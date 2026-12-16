import { HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const platformId = inject(PLATFORM_ID);

  // Não acessa sessionStorage durante o SSR
  if (!isPlatformBrowser(platformId)) {
    return next(req);
  }

  // Verifica se a requisição pertence à nossa API
  const apiUrl = environment.apiUrl;

  if (!req.url.startsWith(apiUrl)) {
    return next(req);
  }

  // Recupera o token armazenado
  const token = sessionStorage.getItem('token');

  if (!token) {
    return next(req);
  }

  // Adiciona o token somente nas requisições da nossa API
  const requisicaoAutenticada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(requisicaoAutenticada);
};
