import { ESocialSignatureStrategy } from '../../contracts/esocial.types';

export interface ESocialSigningCredentials {
  strategy: ESocialSignatureStrategy;
  privateKeyPem: string;
  certificatePem: string;
  certificateChainPem: string[];
}

export interface ESocialMutualTlsOptions {
  pfx?: Buffer;
  passphrase?: string;
  cert?: string | Buffer;
  key?: string | Buffer;
}

export interface ESocialSignatureProvider {
  readonly strategy: Exclude<ESocialSignatureStrategy, 'mock'>;
  getSigningCredentials(): Promise<ESocialSigningCredentials>;
  getMutualTlsOptions(): Promise<ESocialMutualTlsOptions>;
}
