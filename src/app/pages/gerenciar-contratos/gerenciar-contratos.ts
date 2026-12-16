import { CommonModule } from '@angular/common';
import { ContratoService } from '../../service/ContratoService';
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';

interface Cliente {
  id?: number;
  nome?: string;
  cpf?: string;
  rg?: string;
  telefone?: string;
  email?: string;
  cep?: string;
  estado?: string;
  cidade?: string;
  bairro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  criadoEm?: string;
}

interface Contrato {
  id: number;
  nomeCliente?: string;
  telefoneCliente?: string;
  token?: string;
  valor?: number | null;
  status?: string;
  statusAssinatura?: string;
  dataCriacao?: string;
  cliente?: Cliente | null;
  tratamentoMedico?: string;
  medicamentos?: string;
  medicamentosQuais?: string;
  doenteOuHospitalizado?: string;
  convulsoes?: string;
  problemasSanguineos?: string;
  problemasAnestesia?: string;
  traumaFace?: string;
  gravida?: string;
  febreReumatica?: string;
  problemasCardiacos?: string;
  problemasRenais?: string;
  problemasGastricos?: string;
  problemasRespiratorios?: string;
  diabetes?: string;
  aids?: string;
  hipertensao?: string;
  outrasDoencas?: string;
  autorizacaoImagem?: string;
  arquivoPdf?: string | null;
}

@Component({
  selector: 'app-gerenciar-contratos',
  imports: [CommonModule],
  templateUrl: './gerenciar-contratos.html',
  styleUrl: './gerenciar-contratos.css',
})
export class GerenciarContratos implements OnInit {

  private contratoService = inject(ContratoService);
  private cdr = inject(ChangeDetectorRef);

  contratos: Contrato[] = [];

  carregandoPdf = false;
  erroPdf = '';

  carregando = false;
  erro = '';

  contratoSelecionado: Contrato | null = null;

  carregandoDetalhes = false;
  erroDetalhes = '';

  ngOnInit(): void {

    console.log('COMPONENTE GERENCIAR CONTRATOS INICIADO');

    this.buscarContratos();

  }

  buscarContratos(): void {

    console.log('INICIANDO BUSCA DE CONTRATOS');

    this.carregando = true;
    this.erro = '';

    this.contratoService.listarContratos().subscribe({

      next: (dados) => {

        console.log('CONTRATOS RECEBIDOS:', dados);

        console.log('QUANTIDADE DE CONTRATOS:', dados?.length);

        this.contratos = dados ?? [];

        this.carregando = false;

        console.log('CONTRATOS NO COMPONENTE:', this.contratos);

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('ERRO AO BUSCAR CONTRATOS:', erro);

        this.erro = 'Não foi possível carregar os contratos.';

        this.carregando = false;

        this.cdr.detectChanges();

      }

    });

  }

  visualizarContrato(id: number): void {

    console.log('ID recebido:', id);

    this.carregandoDetalhes = true;
    this.erroDetalhes = '';
    this.contratoSelecionado = null;

    this.contratoService.buscarContratoPorId(id).subscribe({

      next: (contrato) => {

        console.log('Contrato recebido:', contrato);

        this.contratoSelecionado = contrato;

        this.carregandoDetalhes = false;

        this.cdr.detectChanges();

        console.log('Contrato selecionado:', this.contratoSelecionado);

      },

      error: (erro) => {

        console.error('Erro ao buscar contrato:', erro);

        this.erroDetalhes = 'Não foi possível carregar os detalhes do contrato.';

        this.carregandoDetalhes = false;

        this.cdr.detectChanges();

      }

    });

  }

  cancelarContrato(id: number): void {

    const confirmar = confirm('Tem certeza de que deseja cancelar este contrato?');

    if (!confirmar) return;

    this.contratoService.cancelarContrato(id).subscribe({

      next: () => {

        alert('Contrato cancelado com sucesso!');

        this.buscarContratos();

        if (this.contratoSelecionado?.id === id) {
          this.contratoSelecionado = null;
        }

      },

      error: (erro) => {

        console.error('Erro ao cancelar contrato:', erro);

        alert('Não foi possível cancelar o contrato.');

      }

    });

  }

  visualizarPdf(): void {

    const token = this.contratoSelecionado?.token;

    if (!token) {

      this.erroPdf = 'Token do contrato não encontrado.';

      return;

    }

    this.carregandoPdf = true;
    this.erroPdf = '';

    this.contratoService.visualizarPdf(token).subscribe({

      next: (arquivo) => {

        const url = URL.createObjectURL(arquivo);

        window.open(url, '_blank');

        setTimeout(() => URL.revokeObjectURL(url), 60000);

        this.carregandoPdf = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('Erro ao visualizar PDF:', erro);

        this.erroPdf = erro.status === 404
          ? 'O PDF ainda não foi gerado.'
          : 'Não foi possível abrir o PDF.';

        this.carregandoPdf = false;

        this.cdr.detectChanges();

      }

    });

  }

  visualizarPdfAssinado(id: number): void {

    this.carregandoPdf = true;
    this.erroPdf = '';

    this.contratoService.visualizarPdfAssinado(id).subscribe({

      next: (arquivo) => {

        const url = URL.createObjectURL(arquivo);

        window.open(url, '_blank');

        setTimeout(() => URL.revokeObjectURL(url), 60000);

        this.carregandoPdf = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('Erro ao visualizar PDF assinado:', erro);

        this.erroPdf = erro.status === 404
          ? 'PDF assinado não encontrado.'
          : 'Não foi possível abrir o PDF assinado.';

        this.carregandoPdf = false;

        this.cdr.detectChanges();

      }

    });

  }

}
