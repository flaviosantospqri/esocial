import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import forge from 'node-forge';
import { getESocialRuntimeConfig } from '../../config/esocial.config';
import { ESocialSigningCredentials, ESocialMutualTlsOptions, ESocialSignatureProvider } from './signature-provider.contract';

@Injectable()
export class LocalPfxSignatureProvider implements ESocialSignatureProvider {
  readonly strategy = 'local-pfx' as const;

  async getSigningCredentials(): Promise<ESocialSigningCredentials> {
    const { fileBuffer, passphrase } = this.loadConfiguredPfx();
    const p12Asn1 = forge.asn1.fromDer(fileBuffer.toString('binary'));
    const pkcs12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, passphrase);

    const keyBags = pkcs12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag]
      ?? pkcs12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag]
      ?? [];
    const certBags = pkcs12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] ?? [];

    const privateKey = keyBags[0]?.key;
    const certificates = certBags
      .map((bag) => bag.cert)
      .filter((candidate): candidate is forge.pki.Certificate => Boolean(candidate));

    if (!privateKey || certificates.length === 0) {
      throw new Error('O certificado PFX configurado nao possui chave privada e cadeia X509 utilizaveis.');
    }

    const certificateChainPem = certificates.map((certificate) => forge.pki.certificateToPem(certificate));
    return {
      strategy: this.strategy,
      privateKeyPem: forge.pki.privateKeyToPem(privateKey),
      certificatePem: certificateChainPem[0],
      certificateChainPem,
    };
  }

  async getMutualTlsOptions(): Promise<ESocialMutualTlsOptions> {
    const { fileBuffer, passphrase } = this.loadConfiguredPfx();
    return {
      pfx: fileBuffer,
      passphrase,
    };
  }

  private loadConfiguredPfx() {
    const runtime = getESocialRuntimeConfig();
    const pfxPath = runtime.signature.localPfxPath;
    const passphrase = runtime.signature.localPfxPassword ?? runtime.signature.localPfxPassphrase ?? '';

    if (!pfxPath) {
      throw new Error('ESOCIAL_CERT_PFX_PATH nao foi configurado para o signer local-pfx.');
    }

    const fileBuffer = readFileSync(pfxPath);
    if (fileBuffer.length === 0) {
      throw new Error('O arquivo PFX configurado esta vazio.');
    }

    return { fileBuffer, passphrase };
  }
}
