import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContratoService } from '../../service/ContratoService';

@Component({
  selector: 'app-criar-contrato',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './criar-contrato.html',
  styleUrl: './criar-contrato.css'
})
export class CriarContrato {

  private contratoService = inject(ContratoService);
  private cdr = inject(ChangeDetectorRef);

  nomeCliente: string = '';
  telefone: string = '';
  linkContrato: string = '';
  valor: number | null = null;

  // Evita clique duplo: true enquanto o contrato está sendo criado
  criando: boolean = false;

  gerarContrato(): void {

    // Se já existe uma criação em andamento, ignora o novo clique
    if (this.criando) {
      return;
    }

    if (
      !this.nomeCliente.trim() ||
      !this.telefone.trim() ||
      this.valor === null ||
      this.valor <= 0
    ) {
      alert('Preencha o nome, o telefone e informe um valor válido para o tratamento.');
      return;
    }

    const dados = {
      nomeCliente: this.nomeCliente,
      telefoneCliente: this.telefone,
      valor: this.valor
    };

    this.criando = true;

    this.contratoService.criarContrato(dados).subscribe({

      next: (resposta) => {

        console.log('Contrato criado:', resposta);

        console.log('Token recebido:', resposta.token);

        // Gera o link usando o endereço atual do sistema
        this.linkContrato =
          window.location.origin + '/preencher-contrato/' + resposta.token;

        this.criando = false;

        this.cdr.detectChanges();

        console.log('Link gerado:', this.linkContrato);

        console.log('Valor da variável:', this.linkContrato);

        alert('Link gerado:\n\n' + this.linkContrato);

      },

      error: (erro) => {

        console.error('Erro ao criar contrato:', erro);

        this.criando = false;

        this.cdr.detectChanges();

        alert('Não foi possível criar o contrato.');

      }

    });

  }

  async copiarLink(): Promise<void> {

    if (!this.linkContrato) {
      alert('Gere o contrato antes de copiar o link.');
      return;
    }

    try {

      await navigator.clipboard.writeText(this.linkContrato);

      alert('Link copiado com sucesso!');

    } catch (erro) {

      console.error('Erro ao copiar link:', erro);

      alert('Não foi possível copiar o link.');

    }

  }

  enviarWhatsApp(): void {

    if (!this.linkContrato) {
      alert('Gere o contrato antes de enviar.');
      return;
    }

    // Remove caracteres que não sejam números
    const telefoneLimpo = this.telefone.replace(/\D/g, '');

    // Adiciona o código do Brasil caso não esteja presente
    const telefoneWhatsApp = telefoneLimpo.startsWith('55')
      ? telefoneLimpo
      : '55' + telefoneLimpo;

    const mensagem =
      `Olá, ${this.nomeCliente}! Tudo bem?\n\n` +
      `Aqui é da clínica Dra. Fabiane Cintra.\n\n` +
      `Seu contrato está disponível para preenchimento e assinatura digital.\n\n` +
      `Acesse pelo link abaixo:\n${this.linkContrato}`;

    const url =
      `https://wa.me/${telefoneWhatsApp}?text=${encodeURIComponent(mensagem)}`;

    window.open(url, '_blank');

  }
}
