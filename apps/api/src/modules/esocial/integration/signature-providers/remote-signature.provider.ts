import { Injectable } from '@nestjs/common';
import { ESocialSigningCredentials, ESocialMutualTlsOptions, ESocialSignatureProvider } from './signature-provider.contract';

@Injectable()
export class RemoteSignatureProvider implements ESocialSignatureProvider {
  readonly strategy = 'remote-service' as const;

  async getSigningCredentials(): Promise<ESocialSigningCredentials> {
    throw new Error('RemoteSignatureProvider ainda nao foi implementado. Conecte aqui o servico corporativo de assinatura.');
  }

  async getMutualTlsOptions(): Promise<ESocialMutualTlsOptions> {
    throw new Error('RemoteSignatureProvider ainda nao foi implementado. Conecte aqui o servico corporativo de certificado cliente.');
  }
}
