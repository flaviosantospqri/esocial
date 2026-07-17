import { Injectable } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';
import { request } from 'node:https';
import { getESocialRuntimeConfig } from '../config/esocial.config';
import {
  ESocialEventStatus,
  ESocialEventType,
  ESocialGateway,
  ESocialOfficialEnvironment,
  ESocialProcessingResult,
  ESocialTransmissionInput,
  ESocialTransmissionResult,
} from '../contracts/esocial.types';
import { SignatureProviderSelector } from '../integration/signature-providers/signature-provider.selector';

type EmployerIdentity = {
  registrationType: string;
  registrationNumber: string;
};

@Injectable()
export class GovernmentESocialGateway implements ESocialGateway {
  private readonly xmlParser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    removeNSPrefix: true,
    trimValues: true,
    parseTagValue: false,
  });

  constructor(private readonly signatureProviderSelector: SignatureProviderSelector) {}

  async send(input: ESocialTransmissionInput): Promise<ESocialTransmissionResult> {
    const config = this.getValidatedRuntimeConfig();
    const employer = this.extractEmployerIdentity(input.signedXml);
    const loteXml = this.buildSendPayloadXml(employer, input.eventType, input.signedXml, config.officialEnvironment);
    const soapEnvelope = this.wrapSoapEnvelope('EnviarLoteEventos', 'loteEventos', loteXml);
    const responseXml = await this.postSoapRequest(config.endpoints.send, soapEnvelope, config.timeoutMs);
    const parsedResponse = this.xmlParser.parse(responseXml) as Record<string, unknown>;

    const responseCode = this.findFirstText(parsedResponse, ['cdResposta', 'codigo', 'codResposta']);
    const protocol = this.findFirstText(parsedResponse, ['protocoloEnvio', 'nrProtLote', 'protocolo']);
    const receipt = this.findFirstText(parsedResponse, ['nrRecibo', 'recibo']);
    const description = this.findFirstText(parsedResponse, ['descResposta', 'mensagem', 'descricao']);

    return {
      status: this.mapOfficialStatus(responseCode, protocol, receipt),
      protocol,
      receipt,
      requestXml: loteXml,
      responseXml,
      responseCode,
      endpoint: config.endpoints.send,
      officialEnvironment: config.officialEnvironment,
      technicalMessage: description ?? 'Envio ao webservice oficial do eSocial concluido.',
      simplifiedMessage: this.mapSimplifiedMessage(responseCode, protocol, receipt),
      retryable: this.isRetryable(responseCode),
    };
  }

  async checkProcessing(protocol: string): Promise<ESocialProcessingResult> {
    const config = this.getValidatedRuntimeConfig();
    const consultaXml = this.buildCheckProcessingPayloadXml(protocol);
    const soapEnvelope = this.wrapSoapEnvelope('ConsultarLoteEventos', 'consulta', consultaXml);
    const responseXml = await this.postSoapRequest(config.endpoints.checkProcessing, soapEnvelope, config.timeoutMs);
    const parsedResponse = this.xmlParser.parse(responseXml) as Record<string, unknown>;

    const responseCode = this.findFirstText(parsedResponse, ['cdResposta', 'codigo', 'codResposta']);
    const receipt = this.findFirstText(parsedResponse, ['nrRecibo', 'recibo']);
    const description = this.findFirstText(parsedResponse, ['descResposta', 'mensagem', 'descricao']);

    return {
      status: this.mapOfficialStatus(responseCode, protocol, receipt),
      receipt,
      requestXml: consultaXml,
      responseXml,
      responseCode,
      endpoint: config.endpoints.checkProcessing,
      officialEnvironment: config.officialEnvironment,
      technicalMessage: description ?? 'Consulta ao processamento do lote realizada com sucesso.',
      simplifiedMessage: this.mapSimplifiedMessage(responseCode, protocol, receipt),
    };
  }

  private getValidatedRuntimeConfig() {
    const config = getESocialRuntimeConfig();
    if (config.mode !== 'official') {
      throw new Error('GovernmentESocialGateway pode ser usado apenas com ESOCIAL_MODE=official.');
    }

    if (!config.endpoints.send || !config.endpoints.checkProcessing) {
      throw new Error('As URLs oficiais do eSocial nao foram configuradas.');
    }

    if (!config.transmitter.registrationNumber) {
      throw new Error('ESOCIAL_TRANSMITTER_REGISTRATION_NUMBER nao foi configurado.');
    }

    if (config.signatureStrategy === 'mock') {
      throw new Error('Um provider de assinatura oficial deve ser configurado para usar o gateway oficial.');
    }

    return config;
  }

  private buildSendPayloadXml(employer: EmployerIdentity, eventType: ESocialEventType, signedXml: string, officialEnvironment: ESocialOfficialEnvironment) {
    const config = getESocialRuntimeConfig();
    const tpAmb = officialEnvironment === 'production' ? '1' : '2';
    const group = this.resolveEventGroup(eventType);

    return `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="${config.schemas.sendNamespace}">
  <envioLoteEventos grupo="${group}">
    <ideEmpregador>
      <tpInsc>${employer.registrationType}</tpInsc>
      <nrInsc>${employer.registrationNumber}</nrInsc>
    </ideEmpregador>
    <ideTransmissor>
      <tpInsc>${config.transmitter.registrationType}</tpInsc>
      <nrInsc>${config.transmitter.registrationNumber}</nrInsc>
    </ideTransmissor>
    <dadosRecepcaoLote>
      <tpAmb>${tpAmb}</tpAmb>
    </dadosRecepcaoLote>
    <evento>${signedXml}</evento>
  </envioLoteEventos>
</eSocial>`;
  }

  private buildCheckProcessingPayloadXml(protocol: string) {
    const config = getESocialRuntimeConfig();
    return `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="${config.schemas.consultationNamespace}">
  <consultaLoteEventos>
    <protocoloEnvio>${protocol}</protocoloEnvio>
  </consultaLoteEventos>
</eSocial>`;
  }

  private wrapSoapEnvelope(methodName: string, parameterName: string, payloadXml: string) {
    const escapedPayload = this.escapeXml(payloadXml);
    return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema"
               xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <${methodName} xmlns="http://tempuri.org/">
      <${parameterName}>${escapedPayload}</${parameterName}>
    </${methodName}>
  </soap:Body>
</soap:Envelope>`;
  }

  private async postSoapRequest(endpoint: string, soapEnvelope: string, timeoutMs: number) {
    const provider = this.signatureProviderSelector.getActiveProvider();
    const tlsOptions = await provider.getMutualTlsOptions();

    return new Promise<string>((resolve, reject) => {
      const url = new URL(endpoint);
      const req = request({
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || 443,
        path: `${url.pathname}${url.search}`,
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'Content-Length': Buffer.byteLength(soapEnvelope, 'utf-8'),
        },
        timeout: timeoutMs,
        ...tlsOptions,
      }, (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        response.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf-8');
          if ((response.statusCode ?? 500) >= 400) {
            reject(new Error(`Falha ao chamar o webservice do eSocial (${response.statusCode}): ${body}`));
            return;
          }

          resolve(body);
        });
      });

      req.on('timeout', () => req.destroy(new Error(`Timeout ao chamar o webservice do eSocial em ${endpoint}.`)));
      req.on('error', reject);
      req.write(soapEnvelope);
      req.end();
    });
  }

  private extractEmployerIdentity(signedXml: string): EmployerIdentity {
    const parsed = this.xmlParser.parse(signedXml) as Record<string, unknown>;
    const employer = this.findNode(parsed, 'ideEmpregador');
    if (!employer || typeof employer !== 'object') {
      throw new Error('Nao foi possivel identificar o empregador no XML assinado.');
    }

    const registrationType = this.findFirstText(employer as Record<string, unknown>, ['tpInsc']) ?? this.findFirstText(employer as Record<string, unknown>, ['tpInsc', 'tpInscricao']);
    const registrationNumber = this.findFirstText(employer as Record<string, unknown>, ['nrInsc']) ?? this.findFirstText(employer as Record<string, unknown>, ['nrInscricao']);

    if (!registrationType || !registrationNumber) {
      throw new Error('O XML assinado nao contem identificacao completa do empregador.');
    }

    return {
      registrationType,
      registrationNumber,
    };
  }

  private resolveEventGroup(eventType: ESocialEventType) {
    return eventType === 'S-3000' ? 2 : 2;
  }

  private mapOfficialStatus(responseCode?: string, protocol?: string, receipt?: string): ESocialEventStatus {
    if (receipt) {
      return 'COMPLETED';
    }

    if (responseCode && /^1\d\d$/.test(responseCode) && protocol) {
      return 'PROCESSING';
    }

    if (responseCode && /^2\d\d$/.test(responseCode) && protocol && !receipt) {
      return 'PROCESSING';
    }

    if (responseCode && /^4\d\d$/.test(responseCode)) {
      return 'TRANSMISSION_ERROR';
    }

    if (responseCode && /^3\d\d$/.test(responseCode)) {
      return 'REJECTED';
    }

    if (protocol && !receipt) {
      return 'PROCESSING';
    }

    return 'TRANSMISSION_ERROR';
  }

  private mapSimplifiedMessage(responseCode?: string, protocol?: string, receipt?: string) {
    if (receipt) {
      return 'Evento recebido e processado com sucesso.';
    }

    if (protocol) {
      return 'Lote recebido pelo eSocial e aguardando conclusao do processamento.';
    }

    if (responseCode && /^3\d\d$/.test(responseCode)) {
      return 'Evento rejeitado pelo eSocial.';
    }

    return 'Falha ao transmitir ou consultar o evento no eSocial.';
  }

  private isRetryable(responseCode?: string) {
    return !responseCode || /^4\d\d$/.test(responseCode) || /^5\d\d$/.test(responseCode);
  }

  private escapeXml(value: string) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private findNode(target: unknown, desiredKey: string): unknown {
    if (!target || typeof target !== 'object') {
      return null;
    }

    if (Array.isArray(target)) {
      for (const entry of target) {
        const found = this.findNode(entry, desiredKey);
        if (found) {
          return found;
        }
      }
      return null;
    }

    const record = target as Record<string, unknown>;
    if (desiredKey in record) {
      return record[desiredKey];
    }

    for (const value of Object.values(record)) {
      const found = this.findNode(value, desiredKey);
      if (found) {
        return found;
      }
    }

    return null;
  }

  private findFirstText(target: unknown, desiredKeys: string[]): string | undefined {
    for (const key of desiredKeys) {
      const node = this.findNode(target, key);
      if (typeof node === 'string' && node.trim()) {
        return node.trim();
      }

      if (typeof node === 'number') {
        return String(node);
      }

      if (node && typeof node === 'object') {
        const textCandidate = (node as Record<string, unknown>)['#text'];
        if (typeof textCandidate === 'string' && textCandidate.trim()) {
          return textCandidate.trim();
        }
      }
    }

    return undefined;
  }
}
