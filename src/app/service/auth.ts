import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  nome: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);

  private apiUrl = 'http://localhost:8080/api/auth';

  login(dados: LoginRequest): Observable<LoginResponse> {

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      dados
    ).pipe(
      tap(resposta => {

        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.setItem('token', resposta.token);
          sessionStorage.setItem('nome', resposta.nome);
          sessionStorage.setItem('email', resposta.email);
        }

      })
    );

  }

  logout(): void {

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('nome');
      sessionStorage.removeItem('email');
    }

  }

  estaAutenticado(): boolean {

    // No servidor, não tentamos acessar o sessionStorage.
    // A autenticação será verificada no navegador.
    if (!isPlatformBrowser(this.platformId)) {
      return true;
    }

    return !!sessionStorage.getItem('token');

  }

}
