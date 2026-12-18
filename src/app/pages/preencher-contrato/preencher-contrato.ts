import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef,
  HostListener
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { ContratoService } from '../../service/ContratoService';

import {
  CurrencyPipe,
  DatePipe,
  registerLocaleData
} from '@angular/common';

import localePt from '@angular/common/locales/pt';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

registerLocaleData(localePt, 'pt-BR');

@Component({
  selector: 'app-preencher-contrato',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './preencher-contrato.html',
  styleUrl: './preencher-contrato.css'
})
export class PreencherContrato implements OnInit {

  private route = inject(ActivatedRoute);
  private contratoService = inject(ContratoService);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  token: string = '';
  contrato: any = null;

  carregando: boolean = true;
  salvando: boolean = false;
  gerandoAssinatura: boolean = false;

  contratoPreenchido: boolean = false;
  pdfGerado: boolean = false;

  hoje: Date = new Date();

  // ETAPA ATUAL: toda mudança leva a tela para o início
  private _etapaAtual: number = 1;

  get etapaAtual(): number {
    return this._etapaAtual;
  }

  set etapaAtual(etapa: number) {
    this._etapaAtual = etapa;

    // Espera a nova etapa aparecer e sobe a tela
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  }

  totalEtapas: number = 7;

  etapas = [
    'Dados pessoais',
    'Histórico de saúde',
    'Contrato de prestação',
    'Carta de informação',
    'Termo de consentimento',
    'Autorização de imagem',
    'Instruções pós-lentes'
  ];

  mensagemErro: string = '';
  mensagemSucesso: string = '';

  dadosCliente = {
    nome: '',
    cpf: '',
    rg: '',
    telefone: '',
    email: '',
    cep: '',
    estado: '',
    cidade: '',
    bairro: '',
    logradouro: '',
    numero: '',
    complemento: ''
  };

  historicoSaude = {
    tratamentoMedico: '',
    medicamentos: '',
    medicamentosQuais: '',
    doenteOuHospitalizado: '',
    convulsoes: '',
    problemasSanguineos: '',
    problemasAnestesia: '',
    traumaFace: '',
    gravida: '',
    febreReumatica: '',
    problemasCardiacos: '',
    problemasRenais: '',
    problemasGastricos: '',
    problemasRespiratorios: '',
    diabetes: '',
    aids: '',
    hipertensao: '',
    outrasDoencas: '',
    autorizacaoImagem: ''
  };

  ngOnInit(): void {

    this.token = this.route.snapshot.paramMap.get('token') ?? '';

    this.contratoService.buscarPorToken(this.token).subscribe({

      next: (resposta: any) => {

        this.contrato = resposta;

        this.contratoPreenchido =
          resposta.status === 'DADOS_PREENCHIDOS';

        this.pdfGerado = !!resposta.pdfGerado;

        // Recuperar dados do cliente (ignora campos vazios no banco)
        const clienteSalvo = Object.fromEntries(
          Object.entries(resposta.cliente ?? {})
            .filter(([, valor]) => valor != null)
        );

        this.dadosCliente = {
          ...this.dadosCliente,
          ...clienteSalvo
        };

        // Recuperar histórico de saúde
        const historicoSalvo = Object.fromEntries(
          Object.entries(resposta.historicoSaude ?? {})
            .filter(([, valor]) => valor != null)
        );

        this.historicoSaude = {
          ...this.historicoSaude,
          ...historicoSalvo
        };

        // Recuperar autorização de imagem
        if (resposta.autorizacaoImagem) {
          this.historicoSaude.autorizacaoImagem =
            resposta.autorizacaoImagem;
        }

        // Voltar para a etapa em que o cliente parou
        if (this.pdfGerado || resposta.autorizacaoImagem) {
          this.etapaAtual = 7;
        } else if (Object.keys(historicoSalvo).length > 0) {
          this.etapaAtual = 3;
        } else if (this.contratoPreenchido) {
          this.etapaAtual = 2;
        }

        this.carregando = false;

        this.cdr.detectChanges();

      },

      error: (erro) => {

        console.error('Erro ao buscar contrato:', erro);

        this.mensagemErro =
          'Não foi possível encontrar este contrato.';

        this.carregando = false;

        this.cdr.detectChanges();

      }

    });

  }

  // SALVAR DADOS PESSOAIS

  salvarDadosPessoais(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    this.salvando = true;

    this.contratoService
      .preencherContrato(this.token, this.dadosCliente)
      .pipe(
        finalize(() => {

          this.salvando = false;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: () => {

          this.mensagemSucesso =
            'Seus dados foram salvos com sucesso!';

          this.contratoPreenchido = true;

          this.etapaAtual = 2;

          this.cdr.detectChanges();

          console.log('Dados do cliente enviados com sucesso.');

        },

        error: (erro) => {

          console.error('Erro ao enviar dados do cliente:', erro);

          if (erro.status === 409) {

            this.mensagemErro =
              'Este CPF já está cadastrado.';

          } else if (erro.status === 400) {

            this.mensagemErro =
              'Verifique os dados preenchidos. Existem informações inválidas.';

          } else {

            this.mensagemErro =
              'Não foi possível salvar seus dados. Tente novamente.';

          }

          this.cdr.detectChanges();

        }

      });

  }

  // BUSCAR CEP

  buscarCep(): void {

    const cep = this.dadosCliente.cep.replace(/\D/g, '');

    if (cep.length !== 8) {
      return;
    }

    this.http
      .get<any>(`https://viacep.com.br/ws/${cep}/json/`)
      .subscribe({

        next: (resposta) => {

          if (resposta.erro) {

            this.mensagemErro = 'CEP não encontrado.';

            return;

          }

          this.dadosCliente.estado = resposta.uf;
          this.dadosCliente.cidade = resposta.localidade;
          this.dadosCliente.bairro = resposta.bairro;
          this.dadosCliente.logradouro = resposta.logradouro;

          this.mensagemErro = '';

          this.cdr.detectChanges();

        },

        error: (erro) => {

          console.error('Erro ao consultar CEP:', erro);

          this.mensagemErro =
            'Não foi possível consultar o CEP.';

          this.cdr.detectChanges();

        }

      });

  }

  // SALVAR HISTÓRICO DE SAÚDE

  salvarHistoricoSaude(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    this.salvando = true;

    this.contratoService
      .salvarHistoricoSaude(this.token, this.historicoSaude)
      .pipe(
        finalize(() => {

          this.salvando = false;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: () => {

          this.mensagemSucesso =
            'Histórico de saúde salvo com sucesso!';

          this.etapaAtual = 3;

          this.cdr.detectChanges();

        },

        error: (erro) => {

          console.error('Erro ao salvar histórico:', erro);

          this.mensagemErro =
            'Não foi possível salvar o histórico de saúde. Tente novamente.';

          this.cdr.detectChanges();

        }

      });

  }

  // SALVAR AUTORIZAÇÃO DE IMAGEM

  salvarAutorizacaoImagem(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    if (!this.historicoSaude.autorizacaoImagem) {

      this.mensagemErro =
        'Selecione se autoriza ou não o uso da sua imagem.';

      return;

    }

    this.salvando = true;

    this.contratoService
      .salvarAutorizacaoImagem(
        this.token,
        this.historicoSaude.autorizacaoImagem
      )
      .pipe(
        finalize(() => {

          this.salvando = false;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: () => {

          this.contrato.autorizacaoImagem =
            this.historicoSaude.autorizacaoImagem;

          this.mensagemSucesso =
            'Sua escolha foi salva com sucesso!';

          this.etapaAtual = 7;

          this.cdr.detectChanges();

          console.log(
            'Autorização de imagem salva:',
            this.historicoSaude.autorizacaoImagem
          );

        },

        error: (erro) => {

          console.error(
            'Erro ao salvar autorização de imagem:',
            erro
          );

          this.mensagemErro =
            'Não foi possível salvar sua autorização. Tente novamente.';

          this.cdr.detectChanges();

        }

      });

  }

  // IR PARA UMA ETAPA ESPECÍFICA

  irParaEtapa(etapa: number): void {

    if (etapa < 1 || etapa > this.totalEtapas) {
      return;
    }

    if (!this.contratoPreenchido && etapa > 1) {

      this.mensagemErro =
        'Preencha seus dados pessoais antes de continuar.';

      return;

    }

    this.mensagemErro = '';

    this.etapaAtual = etapa;

    this.cdr.detectChanges();

  }

  // AVANÇAR ETAPA

  avancarEtapa(): void {

    if (this.etapaAtual < this.totalEtapas) {

      this.etapaAtual++;

      this.cdr.detectChanges();

    }

  }

  // VOLTAR ETAPA

  voltarEtapa(): void {

    if (this.etapaAtual > 1) {

      this.etapaAtual--;

      this.cdr.detectChanges();

    }

  }

  // AO VOLTAR DA AUTENTIQUE PELO BOTÃO "VOLTAR" DO NAVEGADOR,
  // TIRA O SPINNER PARA A TELA NÃO FICAR TRAVADA

  @HostListener('window:pageshow', ['$event'])
  aoVoltarParaPagina(evento: PageTransitionEvent): void {

    if (evento.persisted) {

      this.gerandoAssinatura = false;

      this.cdr.detectChanges();

    }

  }

  // FINALIZAR ATENDIMENTO E REDIRECIONAR PARA AUTENTIQUE

  finalizarAtendimento(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    if (!this.contratoPreenchido) {

      this.mensagemErro =
        'Preencha seus dados pessoais antes de finalizar.';

      return;

    }

    if (!this.historicoSaude.autorizacaoImagem) {

      this.mensagemErro =
        'Selecione se autoriza ou não o uso da sua imagem.';

      return;

    }

    if (this.gerandoAssinatura) {
      return;
    }

    // Se já existe um link, aproveitar o documento enviado.
    if (this.contrato?.linkAssinatura) {

      this.gerandoAssinatura = true;

      this.cdr.detectChanges();

      window.location.href = this.contrato.linkAssinatura;

      return;

    }

    // Se já existe PDF, não tentar enviar outro documento.
    if (this.pdfGerado) {

      this.mensagemErro =
        'O documento já foi gerado, mas o link de assinatura não está disponível. Entre em contato com a clínica.';

      return;

    }

    this.salvando = true;
    this.gerandoAssinatura = true;

    this.contratoService
      .gerarPdf(this.token)
      .pipe(
        finalize(() => {

          this.salvando = false;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: (resposta) => {

          this.pdfGerado = true;

          // Atualizar os dados locais do contrato.
          this.contrato = {
            ...this.contrato,
            linkAssinatura: resposta.linkAssinatura,
            statusAssinatura: resposta.statusAssinatura
          };

          if (resposta.linkAssinatura) {

            // O spinner continua ligado até a página trocar.
            window.location.href = resposta.linkAssinatura;

          } else {

            this.gerandoAssinatura = false;

            this.mensagemErro =
              'O documento foi gerado, mas o link de assinatura não foi disponibilizado pela Autentique. Entre em contato com a clínica.';

          }

          this.cdr.detectChanges();

        },

        error: (erro) => {

          console.error('Erro ao finalizar atendimento:', erro);

          this.gerandoAssinatura = false;

          this.mensagemErro =
            'Não foi possível finalizar o atendimento. Tente novamente.';

          this.cdr.detectChanges();

        }

      });

  }

}
