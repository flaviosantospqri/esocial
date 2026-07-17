import { Injectable } from '@nestjs/common';
import { ESocialGateway, ESocialProcessingResult, ESocialTransmissionInput, ESocialTransmissionResult } from '../contracts/esocial.types';

@Injectable()
export class MockESocialGateway implements ESocialGateway {
  async send(input: ESocialTransmissionInput): Promise<ESocialTransmissionResult> {
    switch (input.simulationResult) {
      case 'PROCESSING':
        return {
          status: 'PROCESSING',
          protocol: `PROTO-${input.eventId}`,
          responseXml: '<retorno><codigo>102</codigo><mensagem>Evento em processamento</mensagem></retorno>',
          technicalMessage: 'Evento recebido pelo gateway mock e mantido em processamento.',
          simplifiedMessage: 'Evento em processamento.',
          retryable: false,
        };
      case 'REJECTION':
        return {
          status: 'REJECTED',
          protocol: `PROTO-${input.eventId}`,
          responseXml: '<retorno><codigo>301</codigo><mensagem>Rejeicao funcional simulada</mensagem></retorno>',
          technicalMessage: 'Gateway mock retornou rejeicao funcional para o evento.',
          simplifiedMessage: 'Evento rejeitado pelo eSocial mock.',
          retryable: false,
        };
      case 'TIMEOUT':
        return {
          status: 'TRANSMISSION_ERROR',
          technicalMessage: 'Timeout simulado durante a transmissao do lote.',
          simplifiedMessage: 'Falha temporaria de comunicacao.',
          retryable: true,
        };
      case 'TRANSMISSION_ERROR':
        return {
          status: 'TRANSMISSION_ERROR',
          technicalMessage: 'Erro de transmissao simulado pelo gateway mock.',
          simplifiedMessage: 'Nao foi possivel transmitir o evento.',
          retryable: true,
        };
      case 'VALIDATION_ERROR':
        return {
          status: 'VALIDATION_ERROR',
          technicalMessage: 'Erro tecnico de validacao retornado pelo gateway mock.',
          simplifiedMessage: 'O evento falhou na validacao tecnica.',
          retryable: false,
        };
      case 'SUCCESS':
      default:
        return {
          status: 'COMPLETED',
          protocol: `PROTO-${input.eventId}`,
          receipt: `REC-${input.eventId}`,
          responseXml: '<retorno><codigo>201</codigo><mensagem>Recebido com sucesso</mensagem></retorno>',
          technicalMessage: 'Gateway mock aceitou o evento com recibo.',
          simplifiedMessage: 'Evento transmitido com sucesso.',
          retryable: false,
        };
    }
  }

  async checkProcessing(protocol: string): Promise<ESocialProcessingResult> {
    return {
      status: 'COMPLETED',
      receipt: `REC-${protocol}`,
      responseXml: '<retorno><codigo>201</codigo><mensagem>Processamento concluido</mensagem></retorno>',
      technicalMessage: 'Consulta mock concluiu o processamento pendente.',
      simplifiedMessage: 'Processamento concluido.',
    };
  }
}
