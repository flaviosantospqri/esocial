import { Injectable } from '@nestjs/common';
import { ESocialSigningCredentials, ESocialMutualTlsOptions, ESocialSignatureProvider } from './signature-provider.contract';

@Injectable()
export class WindowsStoreSignatureProvider implements ESocialSignatureProvider {
  readonly strategy = 'windows-store' as const;

  async getSigningCredentials(): Promise<ESocialSigningCredentials> {
    throw new Error('WindowsStoreSignatureProvider ainda nao foi implementado. Use local-pfx ou pluge um adapter corporativo.');
  }

  async getMutualTlsOptions(): Promise<ESocialMutualTlsOptions> {
    throw new Error('WindowsStoreSignatureProvider ainda nao foi implementado. Use local-pfx ou pluge um adapter corporativo.');
  }
}
