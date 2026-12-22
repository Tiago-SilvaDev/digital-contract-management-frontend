import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ContratoService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/contratos`;

  // Criar contrato
  criarContrato(dados: {
    nomeCliente: string;
    telefoneCliente: string;
    valor: number | null;
  }): Observable<any> {
    return this.http.post<any>(this.apiUrl, dados);
  }

  // Buscar contrato pelo token
  buscarPorToken(token: string): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/publico/${token}`
    );
  }

  // Consultar o status da assinatura pelo token
  consultarStatusAssinatura(token: string): Observable<{
    statusAssinatura: string;
    linkAssinatura: string;
  }> {
    return this.http.get<{
      statusAssinatura: string;
      linkAssinatura: string;
    }>(
      `${this.apiUrl}/publico/${token}/status-assinatura`
    );
  }

  // Verificar se o domínio do e-mail existe
  verificarEmail(email: string): Observable<{
    valido: boolean;
    mensagem: string;
  }> {
    return this.http.get<{
      valido: boolean;
      mensagem: string;
    }>(
      `${this.apiUrl}/publico/verificar-email`,
      { params: { email } }
    );
  }

  // Enviar dados do cliente
  preencherContrato(token: string, dadosCliente: any): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/publico/${token}/preencher`,
      dadosCliente
    );
  }

  // Enviar histórico de saúde
  salvarHistoricoSaude(token: string, historicoSaude: any): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/publico/${token}/historico-saude`,
      historicoSaude
    );
  }

  // Enviar autorização de imagem
  salvarAutorizacaoImagem(token: string, autorizacaoImagem: string): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/publico/${token}/autorizacao-imagem`,
      autorizacaoImagem
    );
  }

  // Finalizar atendimento
  finalizarAtendimento(
    token: string,
    dados: {
      dadosCliente: any;
      historicoSaude: any;
      autorizacaoImagem: string;
    }
  ): Observable<{
    linkAssinatura: string;
    statusAssinatura: string;
  }> {
    return this.http.post<{
      linkAssinatura: string;
      statusAssinatura: string;
    }>(
      `${this.apiUrl}/publico/${token}/finalizar`,
      dados
    );
  }

  // Gerar PDF e enviar para Autentique
  gerarPdf(token: string): Observable<{
    linkAssinatura: string;
    statusAssinatura: string;
  }> {
    return this.http.post<{
      linkAssinatura: string;
      statusAssinatura: string;
    }>(
      `${this.apiUrl}/publico/${token}/pdf`,
      {}
    );
  }

  // Listar todos os contratos
  listarContratos(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  // Buscar contrato pelo ID
  buscarContratoPorId(id: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/id/${id}`
    );
  }

  // Cancelar contrato
  cancelarContrato(id: number): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/${id}/cancelar`,
      {}
    );
  }

  // Excluir contrato
  excluirContrato(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Visualizar PDF original
  visualizarPdf(token: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/publico/${token}/pdf`,
      { responseType: 'blob' }
    );
  }

  // Visualizar PDF assinado
  visualizarPdfAssinado(id: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/${id}/pdf-assinado`,
      { responseType: 'blob' }
    );
  }

  // Visualizar PDF original pelo ID
  visualizarPdfOriginal(id: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/${id}/pdf-original`,
      { responseType: 'blob' }
    );
  }

  // Sincronizar assinatura com a Autentique
  sincronizarAssinatura(id: number): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/${id}/sincronizar-assinatura`,
      {}
    );
  }
}
