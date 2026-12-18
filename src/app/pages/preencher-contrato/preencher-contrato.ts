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

  private _etapaAtual: number = 1;

  get etapaAtual(): number {
    return this._etapaAtual;
  }

  set etapaAtual(etapa: number) {
    this._etapaAtual = etapa;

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

  private ultimoCepBuscado: string = '';
  private buscandoCep: boolean = false;
  private cepNaoEncontrado: string = '';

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

        const clienteSalvo = Object.fromEntries(
          Object.entries(resposta.cliente ?? {})
            .filter(([, valor]) => valor != null)
        );

        this.dadosCliente = {
          ...this.dadosCliente,
          ...clienteSalvo
        };

        this.ultimoCepBuscado =
          (this.dadosCliente.cep ?? '').replace(/\D/g, '');

        const historicoSalvo = Object.fromEntries(
          Object.entries(resposta.historicoSaude ?? {})
            .filter(([, valor]) => valor != null)
        );

        this.historicoSaude = {
          ...this.historicoSaude,
          ...historicoSalvo
        };

        if (resposta.autorizacaoImagem) {
          this.historicoSaude.autorizacaoImagem =
            resposta.autorizacaoImagem;
        }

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

  salvarDadosPessoais(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    const dadosParaEnvio = {
      ...this.dadosCliente,
      cpf: (this.dadosCliente.cpf ?? '').replace(/\D/g, ''),
      telefone: (this.dadosCliente.telefone ?? '').replace(/\D/g, ''),
      cep: (this.dadosCliente.cep ?? '').replace(/\D/g, ''),
      estado: (this.dadosCliente.estado ?? '').trim().toUpperCase()
    };

    this.salvando = true;

    this.contratoService
      .preencherContrato(this.token, dadosParaEnvio)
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

          if (erro.status === 400) {

            this.mensagemErro =
              'Verifique os dados: CPF com 11 números, telefone com DDD e CEP com 8 números.';

          } else {

            this.mensagemErro =
              'Não foi possível salvar seus dados. Tente novamente.';

          }

          this.cdr.detectChanges();

        }

      });

  }

  buscarCep(valor?: string): void {

    const cep = (valor ?? this.dadosCliente.cep ?? '')
      .replace(/\D/g, '');

    if (cep.length !== 8) {
      return;
    }

    if (this.buscandoCep) {
      return;
    }

    if (cep === this.cepNaoEncontrado) {
      return;
    }

    if (cep === this.ultimoCepBuscado && this.dadosCliente.logradouro) {
      return;
    }

    this.ultimoCepBuscado = cep;
    this.buscandoCep = true;

    this.http
      .get<any>(`https://viacep.com.br/ws/${cep}/json/`)
      .subscribe({

        next: (resposta) => {

          if (resposta.erro) {

            this.buscarCepAlternativo(cep);

            return;

          }

          this.preencherEndereco(
            resposta.uf,
            resposta.localidade,
            resposta.bairro,
            resposta.logradouro
          );

        },

        error: (erro) => {

          console.error('Erro ao consultar o ViaCEP:', erro);

          this.buscarCepAlternativo(cep);

        }

      });

  }

  private buscarCepAlternativo(cep: string): void {

    this.http
      .get<any>(`https://brasilapi.com.br/api/cep/v2/${cep}`)
      .subscribe({

        next: (resposta) => {

          this.preencherEndereco(
            resposta.state,
            resposta.city,
            resposta.neighborhood,
            resposta.street
          );

        },

        error: (erro) => {

          console.error('Erro ao consultar a BrasilAPI:', erro);

          this.buscandoCep = false;

          if (erro.status === 404) {

            this.cepNaoEncontrado = cep;

            this.mensagemErro =
              'CEP não encontrado. Preencha o endereço manualmente.';

          } else {

            this.ultimoCepBuscado = '';

            this.mensagemErro =
              'Não foi possível consultar o CEP. Preencha o endereço manualmente.';

          }

          this.cdr.detectChanges();

        }

      });

  }

  private preencherEndereco(
    estado: string,
    cidade: string,
    bairro: string,
    logradouro: string
  ): void {

    this.buscandoCep = false;
    this.cepNaoEncontrado = '';

    this.dadosCliente.estado = estado ?? '';
    this.dadosCliente.cidade = cidade ?? '';
    this.dadosCliente.bairro = bairro ?? '';
    this.dadosCliente.logradouro = logradouro ?? '';

    this.mensagemErro = '';

    this.cdr.detectChanges();

    setTimeout(() => document.getElementById('numero')?.focus());

  }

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

  avancarEtapa(): void {

    if (this.etapaAtual < this.totalEtapas) {

      this.etapaAtual++;

      this.cdr.detectChanges();

    }

  }

  voltarEtapa(): void {

    if (this.etapaAtual > 1) {

      this.etapaAtual--;

      this.cdr.detectChanges();

    }

  }

  @HostListener('window:pageshow', ['$event'])
  aoVoltarParaPagina(evento: PageTransitionEvent): void {

    if (evento.persisted) {

      this.gerandoAssinatura = false;

      this.cdr.detectChanges();

    }

  }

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

    if (this.contrato?.linkAssinatura) {

      this.gerandoAssinatura = true;

      this.cdr.detectChanges();

      window.location.href = this.contrato.linkAssinatura;

      return;

    }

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

          this.contrato = {
            ...this.contrato,
            linkAssinatura: resposta.linkAssinatura,
            statusAssinatura: resposta.statusAssinatura
          };

          if (resposta.linkAssinatura) {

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
