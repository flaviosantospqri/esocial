import { Injectable } from '@nestjs/common';
import { getESocialRuntimeConfig } from '../../config/esocial.config';
import { ESocialSignatureStrategy } from '../../contracts/esocial.types';
import { LocalPfxSignatureProvider } from './local-pfx-signature.provider';
import { RemoteSignatureProvider } from './remote-signature.provider';
import { ESocialSignatureProvider } from './signature-provider.contract';
import { WindowsStoreSignatureProvider } from './windows-store-signature.provider';

@Injectable()
export class SignatureProviderSelector {
  constructor(
    private readonly localPfxProvider: LocalPfxSignatureProvider,
    private readonly windowsStoreProvider: WindowsStoreSignatureProvider,
    private readonly remoteProvider: RemoteSignatureProvider,
  ) {}

  getActiveStrategy(): ESocialSignatureStrategy {
    return getESocialRuntimeConfig().signatureStrategy;
  }

  getActiveProvider(): ESocialSignatureProvider {
    switch (this.getActiveStrategy()) {
      case 'local-pfx':
        return this.localPfxProvider;
      case 'windows-store':
        return this.windowsStoreProvider;
      case 'remote-service':
        return this.remoteProvider;
      case 'mock':
      default:
        throw new Error('Nenhum provider de assinatura oficial foi configurado. Ajuste ESOCIAL_SIGNER para um provider oficial.');
    }
  }
}
