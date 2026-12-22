import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, LoginResponse } from '../../service/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private authService = inject(AuthService);
  private router = inject(Router);

  email: string = '';
  senha: string = '';
  carregando: boolean = false;

  entrar(): void {

    if (this.carregando) {
      return;
    }

    if (!this.email || !this.senha) {
      alert('Preencha todos os campos.');
      return;
    }

    this.carregando = true;

    this.authService.login({
      email: this.email,
      senha: this.senha
    }).subscribe({

      next: (resposta: LoginResponse) => {

        this.carregando = false;

        alert(`Bem-vindo, ${resposta.nome}!`);

        this.router.navigate(['/painel-adm']);
      },

      error: (erro: any) => {

        this.carregando = false;

        console.error('Erro no login:', erro);

        if (erro.status === 401 || erro.status === 403) {
          alert('E-mail ou senha inválidos.');
        } else {
          alert('Não foi possível realizar o login. Verifique o servidor.');
        }
      }
    });
  }
}
