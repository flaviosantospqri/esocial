import { ESocialMode, ESocialOfficialEnvironment, ESocialSignatureStrategy } from '../contracts/esocial.types';

export interface ESocialRuntimeConfig {
  mode: ESocialMode;
  officialEnvironment: ESocialOfficialEnvironment;
  signatureStrategy: ESocialSignatureStrategy;
  endpoints: {
    send: string;
    checkProcessing: string;
  };
  schemas: {
    sendNamespace: string;
    sendReturnNamespace: string;
    consultationNamespace: string;
    consultationReturnNamespace: string;
  };
  timeoutMs: number;
  transmitter: {
    registrationType: string;
    registrationNumber: string;
  };
  signature: {
    localPfxPath?: string;
    localPfxPassword?: string;
    localPfxPassphrase?: string;
    windowsThumbprint?: string;
    remoteEndpoint?: string;
    remoteToken?: string;
  };
}

export function getESocialRuntimeConfig(): ESocialRuntimeConfig {
  const rawMode = (process.env.ESOCIAL_MODE ?? 'mock').toLowerCase();
  const rawEnvironment = (process.env.ESOCIAL_ENV ?? 'restricted').toLowerCase();
  const rawSignatureStrategy = (process.env.ESOCIAL_SIGNER ?? (rawMode === 'mock' ? 'mock' : 'local-pfx')).toLowerCase();

  const mode: ESocialMode = rawMode === 'official' || rawMode === 'integration' ? 'official' : 'mock';
  const officialEnvironment: ESocialOfficialEnvironment = rawEnvironment === 'production' ? 'production' : 'restricted';

  let signatureStrategy: ESocialSignatureStrategy = 'mock';
  switch (rawSignatureStrategy) {
    case 'local-pfx':
      signatureStrategy = 'local-pfx';
      break;
    case 'windows-store':
      signatureStrategy = 'windows-store';
      break;
    case 'remote-service':
      signatureStrategy = 'remote-service';
      break;
    default:
      signatureStrategy = 'mock';
      break;
  }

  const defaultEndpoints = officialEnvironment === 'production'
    ? {
      send: 'https://webservices.envio.esocial.gov.br/servicos/empregador/enviarloteeventos/WsEnviarLoteEventos.svc',
      checkProcessing: 'https://webservices.consulta.esocial.gov.br/servicos/empregador/consultarloteeventos/WsConsultarLoteEventos.svc',
    }
    : {
      send: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/enviarloteeventos/WsEnviarLoteEventos.svc',
      checkProcessing: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/consultarloteeventos/WsConsultarLoteEventos.svc',
    };

  return {
    mode,
    officialEnvironment,
    signatureStrategy,
    endpoints: {
      send: process.env.ESOCIAL_SEND_URL ?? defaultEndpoints.send,
      checkProcessing: process.env.ESOCIAL_CHECK_URL ?? defaultEndpoints.checkProcessing,
    },
    schemas: {
      sendNamespace: process.env.ESOCIAL_SEND_NAMESPACE ?? 'http://www.esocial.gov.br/schema/lote/eventos/envio/v1_1_1',
      sendReturnNamespace: process.env.ESOCIAL_SEND_RETURN_NAMESPACE ?? 'http://www.esocial.gov.br/schema/lote/eventos/envio/retornoEnvio/v1_1_1',
      consultationNamespace: process.env.ESOCIAL_CHECK_NAMESPACE ?? 'http://www.esocial.gov.br/schema/lote/eventos/envio/consulta/v1_1_1',
      consultationReturnNamespace: process.env.ESOCIAL_CHECK_RETURN_NAMESPACE ?? 'http://www.esocial.gov.br/schema/lote/eventos/envio/consulta/retornoProcessamento/v1_1_1',
    },
    timeoutMs: Number(process.env.ESOCIAL_TIMEOUT_MS ?? '30000'),
    transmitter: {
      registrationType: process.env.ESOCIAL_TRANSMITTER_REGISTRATION_TYPE ?? '1',
      registrationNumber: process.env.ESOCIAL_TRANSMITTER_REGISTRATION_NUMBER ?? '',
    },
    signature: {
      localPfxPath: process.env.ESOCIAL_CERT_PFX_PATH,
      localPfxPassword: process.env.ESOCIAL_CERT_PFX_PASSWORD,
      localPfxPassphrase: process.env.ESOCIAL_CERT_PFX_PASSPHRASE,
      windowsThumbprint: process.env.ESOCIAL_WINDOWS_CERT_THUMBPRINT,
      remoteEndpoint: process.env.ESOCIAL_REMOTE_SIGN_ENDPOINT,
      remoteToken: process.env.ESOCIAL_REMOTE_SIGN_TOKEN,
    },
  };
}
