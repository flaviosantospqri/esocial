import { Module } from '@nestjs/common';
import { ESocialController } from './controllers/esocial.controller';
import { GovernmentESocialGateway } from './gateways/government-esocial.gateway';
import { MockESocialGateway } from './gateways/mock-esocial.gateway';
import { S2210XmlGenerator } from './generators/s2210-xml.generator';
import { S2220XmlGenerator } from './generators/s2220-xml.generator';
import { S2230XmlGenerator } from './generators/s2230-xml.generator';
import { S2240XmlGenerator } from './generators/s2240-xml.generator';
import { S3000XmlGenerator } from './generators/s3000-xml.generator';
import { LocalPfxSignatureProvider } from './integration/signature-providers/local-pfx-signature.provider';
import { RemoteSignatureProvider } from './integration/signature-providers/remote-signature.provider';
import { SignatureProviderSelector } from './integration/signature-providers/signature-provider.selector';
import { WindowsStoreSignatureProvider } from './integration/signature-providers/windows-store-signature.provider';
import { MockCompanyProvider } from './mocks/mock-company.provider';
import { MockWorkerProvider } from './mocks/mock-worker.provider';
import { COMPANY_PROVIDER, WORKER_PROVIDER } from './providers/provider.tokens';
import { ESocialEventRepository } from './repositories/esocial-event.repository';
import { CertificateESocialXmlSigner } from './signers/certificate-esocial-xml.signer';
import { MockESocialXmlSigner } from './signers/mock-esocial-xml.signer';
import { ESocialService } from './services/esocial.service';
import { MockESocialXmlValidator } from './validators/mock-esocial-xml.validator';

@Module({
  controllers: [ESocialController],
  providers: [
    ESocialService,
    ESocialEventRepository,
    MockCompanyProvider,
    MockWorkerProvider,
    S2210XmlGenerator,
    S2220XmlGenerator,
    S2230XmlGenerator,
    S2240XmlGenerator,
    S3000XmlGenerator,
    MockESocialXmlValidator,
    MockESocialGateway,
    GovernmentESocialGateway,
    MockESocialXmlSigner,
    LocalPfxSignatureProvider,
    WindowsStoreSignatureProvider,
    RemoteSignatureProvider,
    SignatureProviderSelector,
    CertificateESocialXmlSigner,
    {
      provide: COMPANY_PROVIDER,
      useExisting: MockCompanyProvider,
    },
    {
      provide: WORKER_PROVIDER,
      useExisting: MockWorkerProvider,
    },
  ],
})
export class ESocialModule {}
