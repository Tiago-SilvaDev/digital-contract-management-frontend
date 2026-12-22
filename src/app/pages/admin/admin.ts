import { CommonModule, isPlatformBrowser } from '@angular/common';

import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  HostListener,
  PLATFORM_ID
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ContratoService } from '../../service/ContratoService';
import { AuthService } from '../../service/auth';

// DADOS DO CLIENTE
interface Cliente {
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
}

// CONTRATO RESUMIDO - LISTAGEM
interface ContratoResumo {
  id: number;
  nomeCliente?: string;
  telefoneCliente?: string;
  valor?: number | null;
  status?: string;
  statusAssinatura?: string;
  dataCriacao?: string;
}

// CONTRATO COMPLETO - DETALHES
interface ContratoDetalhe extends ContratoResumo {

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
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {

  // MENU LATERAL
  secaoAtiva = 'inicio';

  private contratoService = inject(ContratoService);

  private authService = inject(AuthService);

  private router = inject(Router);

  private cdr = inject(ChangeDetectorRef);

  private platformId = inject(PLATFORM_ID);

  contratos: ContratoResumo[] = [];

  // PESQUISA E FILTROS
  termoPesquisa = '';

  filtroStatus = 'TODOS';

  carregando = false;

  erro = '';

  contratoSelecionado: ContratoDetalhe | null = null;

  carregandoDetalhes = false;

  erroDetalhes = '';

  // DOCUMENTOS
  carregandoPdfOriginal = false;

  carregandoPdfAssinado = false;

  baixandoPdfAssinado = false;

  mensagemDocumento = '';

  // INICIALIZAÇÃO
  ngOnInit(): void {

    console.log('PAINEL ADMINISTRATIVO INICIADO');

    if (isPlatformBrowser(this.platformId)) {
      this.buscarContratos();
    }

  }

  // SAIR DO PAINEL
  sair(): void {

    this.authService.logout();

    this.router.navigate(['/login']);

  }

  // NAVEGAÇÃO PELO MENU LATERAL
  navegarPara(secao: string): void {

    this.secaoAtiva = secao;

    const elemento = document.getElementById(secao);

    elemento?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });

  }

  // BUSCAR CONTRATOS
  buscarContratos(): void {

    console.log('INICIANDO BUSCA DE CONTRATOS');

    this.carregando = true;

    this.erro = '';

    this.contratoService.listarContratos().subscribe({

      next: (dados: ContratoResumo[]) => {

        console.log('CONTRATOS RECEBIDOS:', dados);

        this.contratos = dados ?? [];

        this.carregando = false;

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

  // VISUALIZAR CONTRATO
  visualizarContrato(id: number): void {

    console.log('BOTÃO VISUALIZAR CLICADO!');

    console.log('ID DO CONTRATO:', id);

    this.carregandoDetalhes = true;

    this.erroDetalhes = '';

    this.mensagemDocumento = '';

    this.contratoSelecionado = null;

    this.contratoService.buscarContratoPorId(id).subscribe({

      next: (resposta: ContratoDetalhe) => {

        console.log('CONTRATO RECEBIDO:', resposta);

        console.log('DADOS DO CLIENTE:', resposta?.cliente);

        this.contratoSelecionado = resposta;

        this.carregandoDetalhes = false;

        this.cdr.detectChanges();

        setTimeout(() => {

          const elemento = document.getElementById('detalhes-contrato');

          elemento?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });

        }, 100);

      },

      error: (erro) => {

        console.error('ERRO AO BUSCAR DETALHES:', erro);

        this.erroDetalhes = 'Não foi possível carregar os detalhes do contrato.';

        this.carregandoDetalhes = false;

        this.cdr.detectChanges();

      }

    });

  }

  // VISUALIZAR PDF ORIGINAL
  visualizarPdfOriginal(id: number): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.mensagemDocumento = '';

    this.carregandoPdfOriginal = true;

    const novaAba = window.open('', '_blank');

    if (!novaAba) {

      this.mensagemDocumento =
        'O navegador bloqueou a abertura da nova aba. Permita pop-ups para este site.';

      this.carregandoPdfOriginal = false;

      this.cdr.detectChanges();

      return;

    }

    novaAba.document.write('Carregando PDF...');

    this.contratoService.visualizarPdfOriginal(id).subscribe({

      next: (arquivo: Blob) => {

        if (!arquivo || arquivo.size === 0) {

          novaAba.close();

          this.mensagemDocumento = 'O PDF original está vazio.';

          this.carregandoPdfOriginal = false;

          this.cdr.detectChanges();

          return;

        }

        const url = URL.createObjectURL(
          new Blob([arquivo], { type: 'application/pdf' })
        );

        novaAba.location.href = url;

        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60000);

        this.carregandoPdfOriginal = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('ERRO AO VISUALIZAR PDF ORIGINAL:', erro);

        novaAba.close();

        this.mensagemDocumento =
          'Não foi possível abrir o PDF original. Verifique se o documento já foi gerado.';

        this.carregandoPdfOriginal = false;

        this.cdr.detectChanges();

      }

    });

  }

  // VISUALIZAR PDF ASSINADO
  visualizarPdfAssinado(id: number): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.mensagemDocumento = '';

    this.carregandoPdfAssinado = true;

    const novaAba = window.open('', '_blank');

    if (!novaAba) {

      this.mensagemDocumento =
        'O navegador bloqueou a abertura da nova aba. Permita pop-ups para este site.';

      this.carregandoPdfAssinado = false;

      this.cdr.detectChanges();

      return;

    }

    novaAba.document.write('Carregando PDF assinado...');

    this.contratoService.visualizarPdfAssinado(id).subscribe({

      next: (arquivo: Blob) => {

        if (!arquivo || arquivo.size === 0) {

          novaAba.close();

          this.mensagemDocumento = 'O PDF assinado está vazio.';

          this.carregandoPdfAssinado = false;

          this.cdr.detectChanges();

          return;

        }

        const url = URL.createObjectURL(
          new Blob([arquivo], { type: 'application/pdf' })
        );

        novaAba.location.href = url;

        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60000);

        this.carregandoPdfAssinado = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('ERRO AO VISUALIZAR PDF ASSINADO:', erro);

        novaAba.close();

        this.mensagemDocumento =
          'Não foi possível abrir o PDF assinado. Verifique se o cliente já assinou o contrato.';

        this.carregandoPdfAssinado = false;

        this.cdr.detectChanges();

      }

    });

  }

  // BAIXAR PDF ASSINADO
  baixarPdfAssinado(id: number): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.mensagemDocumento = '';

    this.baixandoPdfAssinado = true;

    this.contratoService.visualizarPdfAssinado(id).subscribe({

      next: (arquivo: Blob) => {

        if (!arquivo || arquivo.size === 0) {

          this.mensagemDocumento = 'O PDF assinado está vazio.';

          this.baixandoPdfAssinado = false;

          this.cdr.detectChanges();

          return;

        }

        const url = URL.createObjectURL(
          new Blob([arquivo], { type: 'application/pdf' })
        );

        const link = document.createElement('a');

        link.href = url;

        link.download = `contrato-${id}-assinado.pdf`;

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        URL.revokeObjectURL(url);

        this.baixandoPdfAssinado = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('ERRO AO BAIXAR PDF ASSINADO:', erro);

        this.mensagemDocumento =
          'Não foi possível baixar o PDF assinado.';

        this.baixandoPdfAssinado = false;

        this.cdr.detectChanges();

      }

    });

  }

  @HostListener('document:keydown.escape')
  aoApertarEsc(): void {

    if (this.contratoSelecionado && !this.carregandoDetalhes) {
      this.fecharDetalhes();
    }

  }

  formatarResposta(valor?: string | null): string {

    if (!valor) {
      return 'Não informado';
    }

    const texto = valor.trim().toUpperCase();

    if (texto === 'SIM') {
      return 'Sim';
    }

    if (texto === 'NAO' || texto === 'NÃO') {
      return 'Não';
    }

    if (texto === 'NAO_SE_APLICA') {
      return 'Não se aplica';
    }

    return valor;

  }

  classeResposta(valor?: string | null): string {

    const texto = (valor ?? '').trim().toUpperCase();

    if (texto === 'SIM') {
      return 'resposta-sim';
    }

    if (texto === 'NAO' || texto === 'NÃO') {
      return 'resposta-nao';
    }

    return 'resposta-neutra';

  }

  formatarAutorizacaoImagem(valor?: string | null): string {

    const texto = (valor ?? '').trim().toUpperCase();

    if (texto === 'SIM') {
      return 'Autoriza o uso da imagem';
    }

    if (texto === 'NAO' || texto === 'NÃO') {
      return 'Não autoriza o uso da imagem';
    }

    return 'Não informado';

  }

  formatarCpf(valor?: string | null): string {

    const numeros = (valor ?? '').replace(/\D/g, '');

    if (numeros.length !== 11) {
      return valor || 'Não informado';
    }

    return numeros.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');

  }

  formatarTelefone(valor?: string | null): string {

    const numeros = (valor ?? '').replace(/\D/g, '');

    if (numeros.length === 11) {
      return numeros.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    }

    if (numeros.length === 10) {
      return numeros.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
    }

    return valor || 'Não informado';

  }

  formatarCep(valor?: string | null): string {

    const numeros = (valor ?? '').replace(/\D/g, '');

    if (numeros.length !== 8) {
      return valor || 'Não informado';
    }

    return numeros.replace(/^(\d{5})(\d{3})$/, '$1-$2');

  }

  // FECHAR DETALHES
  fecharDetalhes(): void {

    this.contratoSelecionado = null;

    this.erroDetalhes = '';

    this.mensagemDocumento = '';

    this.cdr.detectChanges();

  }

  // TODOS OS CONTRATOS, DO MAIS RECENTE AO MAIS ANTIGO
  get contratosRecentes(): ContratoResumo[] {

    return [...this.contratos].sort((a, b) => {

      const dataA = a.dataCriacao
        ? new Date(a.dataCriacao).getTime()
        : 0;

      const dataB = b.dataCriacao
        ? new Date(b.dataCriacao).getTime()
        : 0;

      return dataB - dataA;

    });

  }

  // CONTRATOS FILTRADOS POR NOME E STATUS
  get contratosFiltrados(): ContratoResumo[] {

    let resultado = this.contratosRecentes;

    const pesquisa = this.termoPesquisa.trim().toLowerCase();

    if (pesquisa) {

      // Pesquisa pelo nome ou pelo telefone (ignorando máscara).
      const pesquisaNumeros = pesquisa.replace(/\D/g, '');

      resultado = resultado.filter(contrato => {

        const nome = (contrato.nomeCliente ?? '').toLowerCase();

        const telefone = (contrato.telefoneCliente ?? '').replace(/\D/g, '');

        return nome.includes(pesquisa)
          || (pesquisaNumeros.length > 0
            && telefone.includes(pesquisaNumeros));

      });

    }

    if (this.filtroStatus !== 'TODOS') {

      resultado = resultado.filter(contrato => {

        const status = contrato.status?.toUpperCase();

        const statusAssinatura = contrato.statusAssinatura?.toUpperCase();

        switch (this.filtroStatus) {

          case 'PENDENTE':
            return status === 'AGUARDANDO_PREENCHIMENTO'
              || status === 'PENDENTE';

          case 'PREENCHIDO':
            return status === 'PREENCHIDO'
              || status === 'DADOS_PREENCHIDOS';

          case 'AGUARDANDO_ASSINATURA':
            return statusAssinatura === 'AGUARDANDO_ASSINATURA';

          case 'ASSINADO':
            return statusAssinatura === 'ASSINADO';

          case 'CANCELADO':
            return status === 'CANCELADO';

          default:
            return true;

        }

      });

    }

    return resultado;

  }

  // EXISTE ALGUM FILTRO ATIVO?
  get temFiltroAtivo(): boolean {

    return this.termoPesquisa.trim() !== ''
      || this.filtroStatus !== 'TODOS';

  }

  // LIMPAR PESQUISA E FILTROS
  limparFiltros(): void {

    this.termoPesquisa = '';

    this.filtroStatus = 'TODOS';

  }

  // TOTAL DE CLIENTES
  get totalClientes(): number {

    const clientes = this.contratos
      .map(contrato =>
        contrato.nomeCliente?.trim().toLowerCase()
      )
      .filter((nome): nome is string => !!nome);

    return new Set(clientes).size;

  }

  // CONTRATOS PENDENTES
  get contratosPendentes(): number {

    return this.contratos.filter(contrato => {

      const status = contrato.status?.toUpperCase();

      return status === 'AGUARDANDO_PREENCHIMENTO'
        || status === 'PENDENTE';

    }).length;

  }

  // CONTRATOS COM DADOS PREENCHIDOS
  get contratosComDadosPreenchidos(): number {

    return this.contratos.filter(contrato => {

      const status = contrato.status?.toUpperCase();

      return status === 'PREENCHIDO'
        || status === 'DADOS_PREENCHIDOS'
        || status === 'AGUARDANDO_ASSINATURA'
        || status === 'ASSINADO';

    }).length;

  }

  // CONTRATOS CANCELADOS
  get contratosCancelados(): number {

    return this.contratos.filter(contrato => {

      const status = contrato.status?.toUpperCase();

      return status === 'CANCELADO';

    }).length;

  }

  // TOTAL DE CONTRATOS AGUARDANDO ASSINATURA
  get contratosAguardandoAssinatura(): number {

    return this.contratos.filter(contrato => {

      return contrato.statusAssinatura?.toUpperCase()
        === 'AGUARDANDO_ASSINATURA';

    }).length;

  }

  // TOTAL DE CONTRATOS ASSINADOS
  get contratosAssinados(): number {

    return this.contratos.filter(contrato => {

      return contrato.statusAssinatura?.toUpperCase()
        === 'ASSINADO';

    }).length;

  }

  // NOME DO CLIENTE
  obterNomeCliente(contrato: ContratoResumo): string {

    return contrato.nomeCliente
      || 'Cliente não identificado';

  }

  // TELEFONE DO CLIENTE
  obterTelefone(contrato: ContratoResumo): string {

    return contrato.telefoneCliente
      || 'Não informado';

  }

  // STATUS DO CONTRATO
  obterStatus(status?: string): string {

    if (!status) {
      return 'Não informado';
    }

    const statusFormatado: Record<string, string> = {

      'AGUARDANDO_PREENCHIMENTO': 'Aguardando preenchimento',

      'PENDENTE': 'Pendente',

      'PREENCHIDO': 'Preenchido',

      'DADOS_PREENCHIDOS': 'Dados preenchidos',

      'AGUARDANDO_ASSINATURA': 'Aguardando assinatura',

      'ASSINADO': 'Assinado',

      'CANCELADO': 'Cancelado'

    };

    return statusFormatado[status.toUpperCase()] || status;

  }

  // STATUS DA ASSINATURA
  obterStatusAssinatura(status?: string): string {

    if (!status) {
      return 'Não informado';
    }

    const statusFormatado: Record<string, string> = {

      'DOCUMENTO_CRIADO': 'Documento criado',

      'AGUARDANDO_ASSINATURA': 'Aguardando assinatura',

      'ASSINADO': 'Assinado'

    };

    return statusFormatado[status.toUpperCase()] || status;

  }

  // CLASSE VISUAL DO STATUS DA ASSINATURA
  classeStatusAssinatura(status?: string): string {

    if (!status) {
      return 'status-pendente';
    }

    const valor = status.toUpperCase();

    if (valor === 'ASSINADO') {
      return 'status-assinado';
    }

    if (valor === 'AGUARDANDO_ASSINATURA') {
      return 'status-preenchido';
    }

    if (valor === 'DOCUMENTO_CRIADO') {
      return 'status-pendente';
    }

    return 'status-pendente';

  }

  // STATUS GERAL DO CONTRATO
  classeStatus(status?: string): string {

    if (!status) {
      return 'status-pendente';
    }

    const valor = status.toUpperCase();

    if (valor === 'ASSINADO') {
      return 'status-assinado';
    }

    if (valor === 'CANCELADO') {
      return 'status-cancelado';
    }

    if (
      valor === 'PREENCHIDO'
      || valor === 'DADOS_PREENCHIDOS'
      || valor === 'AGUARDANDO_ASSINATURA'
    ) {
      return 'status-preenchido';
    }

    return 'status-pendente';

  }

  // SINCRONIZAR ASSINATURA
  sincronizarAssinatura(id: number): void {

    if (this.carregando) {
      return;
    }

    this.carregando = true;

    this.erro = '';

    this.contratoService.sincronizarAssinatura(id).subscribe({

      next: (resposta) => {

        console.log('RESULTADO DA SINCRONIZAÇÃO:', resposta);

        this.carregando = false;

        this.buscarContratos();

        alert('Sincronização realizada. Verifique o status do contrato.');

      },

      error: (erro) => {

        console.error('ERRO AO SINCRONIZAR ASSINATURA:', erro);

        this.carregando = false;

        if (erro.status === 403) {
          this.erro = 'Acesso negado. Entre novamente como administrador.';
        } else if (erro.status === 401) {
          this.erro = 'Sua sessão expirou. Faça login novamente.';
        } else {
          this.erro = 'Não foi possível sincronizar a assinatura.';
        }

        this.cdr.detectChanges();

      }

    });

  }

  // CANCELAR CONTRATO
  cancelarContrato(id: number): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const confirmar = window.confirm(
      'Tem certeza de que deseja cancelar este contrato?'
    );

    if (!confirmar) {
      return;
    }

    this.carregando = true;

    this.erro = '';

    this.contratoService.cancelarContrato(id).subscribe({

      next: () => {

        this.carregando = false;

        alert('Contrato cancelado com sucesso!');

        this.buscarContratos();

        this.visualizarContrato(id);

      },

      error: (erro) => {

        console.error('ERRO AO CANCELAR CONTRATO:', erro);

        this.carregando = false;

        this.mensagemDocumento =
          'Não foi possível cancelar o contrato.';

        this.cdr.detectChanges();

      }

    });

  }

  // EXCLUIR CONTRATO
  excluirContrato(id: number): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const confirmar = window.confirm(
      'Excluir este contrato definitivamente? Essa ação não pode ser desfeita.'
    );

    if (!confirmar) {
      return;
    }

    this.carregando = true;

    this.erro = '';

    this.contratoService.excluirContrato(id).subscribe({

      next: () => {

        this.carregando = false;

        alert('Contrato excluído com sucesso!');

        if (this.contratoSelecionado?.id === id) {
          this.contratoSelecionado = null;
        }

        this.buscarContratos();

      },

      error: (erro) => {

        console.error('ERRO AO EXCLUIR CONTRATO:', erro);

        this.carregando = false;

        alert(
          erro?.status === 409 || erro?.status === 500
            ? 'Não foi possível excluir. Contratos assinados não podem ser excluídos.'
            : 'Não foi possível excluir o contrato.'
        );

        this.cdr.detectChanges();

      }

    });

  }

}
