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

  statusAssinatura: string = '';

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
  mensagemCep: string = '';

  erroCpf: string = '';
  erroTelefone: string = '';
  erroEmail: string = '';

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

        this.dadosCliente.cpf = this.formatarCpf(this.dadosCliente.cpf);
        this.dadosCliente.telefone =
          this.formatarTelefone(this.dadosCliente.telefone);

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

        if (this.pdfGerado && resposta.linkAssinatura) {

          this.contratoService
            .consultarStatusAssinatura(this.token)
            .pipe(
              finalize(() => {

                this.carregando = false;

                this.cdr.detectChanges();

              })
            )
            .subscribe({

              next: (status) => {

                this.statusAssinatura = status.statusAssinatura ?? '';

              },

              error: (erro) => {

                console.error('Erro ao consultar a assinatura:', erro);

              }

            });

          return;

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

  formatarCpf(valor: string): string {

    const n = (valor ?? '').replace(/\D/g, '').slice(0, 11);

    if (n.length <= 3) {
      return n;
    }

    if (n.length <= 6) {
      return `${n.slice(0, 3)}.${n.slice(3)}`;
    }

    if (n.length <= 9) {
      return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6)}`;
    }

    return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;

  }

  formatarTelefone(valor: string): string {

    const n = (valor ?? '').replace(/\D/g, '').slice(0, 11);

    if (n.length === 0) {
      return '';
    }

    if (n.length <= 2) {
      return `(${n}`;
    }

    if (n.length <= 6) {
      return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    }

    if (n.length <= 10) {
      return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    }

    return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;

  }

  aoDigitarCpf(evento: Event): void {

    const campo = evento.target as HTMLInputElement;
    const formatado = this.formatarCpf(campo.value);

    campo.value = formatado;
    this.dadosCliente.cpf = formatado;

    if (this.erroCpf) {
      this.erroCpf = '';
    }

  }

  aoDigitarTelefone(evento: Event): void {

    const campo = evento.target as HTMLInputElement;
    const formatado = this.formatarTelefone(campo.value);

    campo.value = formatado;
    this.dadosCliente.telefone = formatado;

    if (this.erroTelefone) {
      this.erroTelefone = '';
    }

  }

  private cpfValido(numeros: string): boolean {

    if (numeros.length !== 11 || /^(\d)\1{10}$/.test(numeros)) {
      return false;
    }

    let soma = 0;

    for (let i = 0; i < 9; i++) {
      soma += Number(numeros[i]) * (10 - i);
    }

    let digito1 = (soma * 10) % 11;

    if (digito1 === 10) {
      digito1 = 0;
    }

    if (digito1 !== Number(numeros[9])) {
      return false;
    }

    soma = 0;

    for (let i = 0; i < 10; i++) {
      soma += Number(numeros[i]) * (11 - i);
    }

    let digito2 = (soma * 10) % 11;

    if (digito2 === 10) {
      digito2 = 0;
    }

    return digito2 === Number(numeros[10]);

  }

  validarCpf(): boolean {

    const numeros = (this.dadosCliente.cpf ?? '').replace(/\D/g, '');

    if (!numeros) {

      this.erroCpf = 'Informe o seu CPF.';

      return false;

    }

    if (!this.cpfValido(numeros)) {

      this.erroCpf = 'CPF inválido. Confira os números digitados.';

      return false;

    }

    this.erroCpf = '';

    return true;

  }

  validarTelefone(): boolean {

    const numeros = (this.dadosCliente.telefone ?? '').replace(/\D/g, '');

    if (!numeros) {

      this.erroTelefone = 'Informe o seu telefone com DDD.';

      return false;

    }

    const ddd = Number(numeros.slice(0, 2));
    const tamanhoValido = numeros.length === 10 || numeros.length === 11;
    const celularValido = numeros.length !== 11 || numeros[2] === '9';

    if (!tamanhoValido || ddd < 11 || !celularValido) {

      this.erroTelefone =
        'Telefone inválido. Use o DDD e o número, por exemplo (61) 99999-9999.';

      return false;

    }

    this.erroTelefone = '';

    return true;

  }

  validarEmail(): boolean {

    const email = (this.dadosCliente.email ?? '').trim();

    // O e-mail é opcional: em branco, a assinatura é feita pelo link.
    if (!email) {

      this.erroEmail = '';

      return true;

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {

      this.erroEmail = 'E-mail inválido. Confira o que foi digitado.';

      return false;

    }

    // ERROS DE DIGITAÇÃO COMUNS NOS PRINCIPAIS PROVEDORES
    const dominiosErrados: Record<string, string> = {
      'gmial.com': 'gmail.com',
      'gmai.com': 'gmail.com',
      'gamil.com': 'gmail.com',
      'gnail.com': 'gmail.com',
      'gmail.con': 'gmail.com',
      'gmail.co': 'gmail.com',
      'gmail.com.br': 'gmail.com',
      'hotmial.com': 'hotmail.com',
      'hotmai.com': 'hotmail.com',
      'hotmal.com': 'hotmail.com',
      'hotmail.con': 'hotmail.com',
      'outlok.com': 'outlook.com',
      'outlook.con': 'outlook.com',
      'yaho.com': 'yahoo.com',
      'yahooo.com': 'yahoo.com',
      'yahoo.con': 'yahoo.com',
      'iclod.com': 'icloud.com',
      'icloud.con': 'icloud.com'
    };

    const posicaoArroba = email.lastIndexOf('@');
    const usuario = email.substring(0, posicaoArroba);
    const dominio = email.substring(posicaoArroba + 1).toLowerCase();

    if (dominiosErrados[dominio]) {

      this.erroEmail =
        `Você quis dizer ${usuario}@${dominiosErrados[dominio]}? ` +
        'Corrija o e-mail para continuar.';

      return false;

    }

    this.erroEmail = '';

    return true;

  }

  private validarDadosPessoais(): boolean {

    const cpfOk = this.validarCpf();
    const telefoneOk = this.validarTelefone();
    const emailOk = this.validarEmail();

    const primeiroInvalido =
      !cpfOk ? 'cpf' : !telefoneOk ? 'telefone' : !emailOk ? 'email' : '';

    if (primeiroInvalido) {

      const campo = document.getElementById(primeiroInvalido);

      campo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      campo?.focus({ preventScroll: true });

      return false;

    }

    return true;

  }

  salvarDadosPessoais(): void {

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    if (this.salvando) {
      return;
    }

    if (!this.validarDadosPessoais()) {
      return;
    }

    this.salvando = true;

    const email = (this.dadosCliente.email ?? '').trim();

    // Sem e-mail informado, não há o que verificar.
    if (!email) {

      this.enviarDadosPessoais();

      return;

    }

    // CONFERE SE O DOMÍNIO DO E-MAIL EXISTE ANTES DE SALVAR
    this.contratoService.verificarEmail(email).subscribe({

      next: (resposta) => {

        if (!resposta.valido) {

          this.salvando = false;

          this.erroEmail =
            resposta.mensagem ||
            'Este e-mail parece não existir. Confira se digitou corretamente.';

          const campo = document.getElementById('email');

          campo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          campo?.focus({ preventScroll: true });

          this.cdr.detectChanges();

          return;

        }

        this.enviarDadosPessoais();

      },

      // Se a verificação falhar (rede, servidor), não impede o paciente.
      error: () => {

        this.enviarDadosPessoais();

      }

    });

  }

  private enviarDadosPessoais(): void {

    const dadosParaEnvio = {
      ...this.dadosCliente,
      cpf: (this.dadosCliente.cpf ?? '').replace(/\D/g, ''),
      telefone: (this.dadosCliente.telefone ?? '').replace(/\D/g, ''),
      cep: (this.dadosCliente.cep ?? '').replace(/\D/g, ''),
      estado: (this.dadosCliente.estado ?? '').trim().toUpperCase(),
      email: (this.dadosCliente.email ?? '').trim()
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

      this.mensagemCep = '';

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

            this.mensagemCep =
              'CEP não encontrado. Preencha o endereço manualmente.';

          } else {

            this.ultimoCepBuscado = '';

            this.mensagemCep =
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

    this.mensagemCep = '';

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
