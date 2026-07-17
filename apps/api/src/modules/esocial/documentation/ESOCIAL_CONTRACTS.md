# ESOCIAL_CONTRACTS

## Modos de execucao

- `ESOCIAL_MODE=mock`: usa `MockESocialGateway` e `MockESocialXmlSigner`
- `ESOCIAL_MODE=official`: usa `GovernmentESocialGateway` e `CertificateESocialXmlSigner`

No modo `official`, caso a configuracao oficial ainda nao exista, o modulo responde com erro explicito de configuracao e persiste a falha no historico do evento.

## Ambientes e assinatura

- `ESOCIAL_ENV=restricted|production`
- `ESOCIAL_SIGNER=mock|local-pfx|windows-store|remote-service`
- `local-pfx` e o primeiro provider concreto suportado
- `windows-store` e `remote-service` ficam preparados como pontos oficiais de extensao e hoje falham de forma explicita

## Configuracao centralizada

Toda leitura de ambiente passa por `esocial.config.ts`.

Variaveis principais:

- `ESOCIAL_MODE`
- `ESOCIAL_ENV`
- `ESOCIAL_SIGNER`
- `ESOCIAL_SEND_URL`
- `ESOCIAL_CHECK_URL`
- `ESOCIAL_TIMEOUT_MS`
- `ESOCIAL_TRANSMITTER_REGISTRATION_TYPE`
- `ESOCIAL_TRANSMITTER_REGISTRATION_NUMBER`
- `ESOCIAL_CERT_PFX_PATH`
- `ESOCIAL_CERT_PFX_PASSWORD`
- `ESOCIAL_CERT_PFX_PASSPHRASE`
- `ESOCIAL_WINDOWS_CERT_THUMBPRINT`
- `ESOCIAL_REMOTE_SIGN_ENDPOINT`
- `ESOCIAL_REMOTE_SIGN_TOKEN`

## Rotas

### Criacao manual de eventos

- `POST /esocial/events/s-2210`
- `POST /esocial/events/s-2220`
- `POST /esocial/events/s-2230`
- `POST /esocial/events/s-2240`

### Consulta

- `GET /esocial/dashboard`
- `GET /esocial/events/grouped-by-company`
- `GET /esocial/events`
- `GET /esocial/events/:id`
- `GET /esocial/events/:id/xml`
- `GET /esocial/events/:id/response`

### Ciclo de vida

- `POST /esocial/events/:id/rectify`
- `POST /esocial/events/:id/delete`
- `POST /esocial/events/:id/retry`

## DTOs principais

### Base comum

```json
{
  "employer": {
    "externalId": "company-prevmet",
    "registrationType": "1",
    "registrationNumber": "12345678000101",
    "legalName": "PrevMet"
  },
  "worker": {
    "externalId": "worker-1-1",
    "cpf": "12345678901",
    "registrationNumber": "MAT-1001",
    "name": "Maria Silva"
  },
  "sourceExternalId": "CAT-9001",
  "unitName": "Unidade Centro",
  "simulationResult": "SUCCESS"
}
```

### Exemplo `POST /esocial/events/s-2210`

```json
{
  "employer": {
    "externalId": "company-prevmet",
    "registrationType": "1",
    "registrationNumber": "12345678000101",
    "legalName": "PrevMet"
  },
  "worker": {
    "externalId": "worker-1-1",
    "cpf": "12345678901",
    "registrationNumber": "MAT-1001",
    "name": "Maria Silva"
  },
  "sourceExternalId": "CAT-9001",
  "unitName": "Unidade Centro",
  "simulationResult": "SUCCESS",
  "registrationNumber": "MAT-1001",
  "catType": "Inicial",
  "isInitialCat": true,
  "isReopening": false,
  "hasDeath": false,
  "accidentType": "Tipico",
  "accidentDate": "2026-07-10",
  "accidentTime": "09:30",
  "accidentLocation": "Linha de producao",
  "causingAgent": "Maquina de corte",
  "injuredBodyPart": "Mao direita",
  "medicalCertificate": {
    "certificateDate": "2026-07-10",
    "awayDays": "5"
  },
  "doctor": {
    "name": "Dr. Joao",
    "registrationNumber": "12345",
    "state": "SP"
  },
  "observations": "Acidente com afastamento inicial."
}
```

### Exemplo `POST /esocial/events/s-2220`

```json
{
  "employer": {
    "externalId": "company-prevmet",
    "registrationType": "1",
    "registrationNumber": "12345678000101"
  },
  "worker": {
    "externalId": "worker-1-2",
    "cpf": "12345678902",
    "registrationNumber": "MAT-1002",
    "name": "Carlos Souza"
  },
  "sourceExternalId": "ASO-3001",
  "simulationResult": "SUCCESS",
  "registrationNumber": "MAT-1002",
  "occupationalExamType": "Periodico",
  "asoDate": "2026-07-12",
  "doctorName": "Dra. Ana",
  "doctorCrm": "99887",
  "doctorState": "SP",
  "exams": [
    {
      "name": "Audiometria",
      "procedureDate": "2026-07-12",
      "result": "Normal"
    }
  ]
}
```

### Exemplo `POST /esocial/events/s-2230`

```json
{
  "employer": {
    "externalId": "company-prevmet",
    "registrationType": "1",
    "registrationNumber": "12345678000101"
  },
  "worker": {
    "externalId": "worker-1-3",
    "cpf": "12345678903",
    "registrationNumber": "MAT-1003",
    "name": "Fernanda Lima"
  },
  "sourceExternalId": "LEAVE-7001",
  "simulationResult": "PROCESSING",
  "registrationNumber": "MAT-1003",
  "leaveReason": "Auxilio-doenca",
  "startDate": "2026-07-15",
  "endDate": "2026-07-22",
  "returnDate": "2026-07-23",
  "relatedAccident": false
}
```

### Exemplo `POST /esocial/events/s-2240`

```json
{
  "employer": {
    "externalId": "company-prevmet",
    "registrationType": "1",
    "registrationNumber": "12345678000101"
  },
  "worker": {
    "externalId": "worker-1-1",
    "cpf": "12345678901",
    "registrationNumber": "MAT-1001",
    "name": "Maria Silva"
  },
  "sourceExternalId": "PPP-8801",
  "unitName": "Unidade Centro",
  "simulationResult": "REJECTION",
  "establishment": {
    "registrationType": "1",
    "registrationNumber": "12345678000101"
  },
  "registrationNumber": "MAT-1001",
  "roleName": "Tecnico de Seguranca",
  "environmentName": "Sala de raio-x",
  "gheCode": "GHE-44",
  "risks": [
    {
      "agentName": "Radiacao ionizante",
      "agentType": "Fisico",
      "intensity": "Alta",
      "measurementTechnique": "Dosimetria",
      "epc": "Blindagem",
      "epi": "Avental de chumbo",
      "responsibleName": "Eng. Souza"
    }
  ],
  "conditionStartDate": "2026-07-01"
}
```

## Status internos

- `PENDING`
- `VALIDATING`
- `READY_TO_SEND`
- `PROCESSING`
- `COMPLETED`
- `VALIDATION_ERROR`
- `TRANSMISSION_ERROR`
- `REJECTED`
- `RECTIFICATION_PENDING`
- `EXCLUSION_PENDING`
- `EXCLUDED`
- `CANCELLED`

## Acoes e respostas

### Retificacao

`POST /esocial/events/:id/rectify`

Body:

```json
{
  "payload": {
    "...": "novo payload consolidado do mesmo tipo de evento"
  }
}
```

Comportamento:

- preserva o evento original
- cria novo evento do mesmo tipo
- vincula `rectifiesEventId`
- nao sobrescreve XML historico

### Exclusao S-3000

`POST /esocial/events/:id/delete`

Comportamento:

- exige recibo no evento original
- cria novo evento `S-3000`
- atualiza o original para `EXCLUSION_PENDING`
- move o original para `EXCLUDED` quando o mock aceita a exclusao

### Reenvio

`POST /esocial/events/:id/retry`

Permitido para:

- `TRANSMISSION_ERROR`
- `PROCESSING`

Nao permitido para:

- `REJECTED`
- `VALIDATION_ERROR`

## Erros esperados

- `Evento nao encontrado.`
- `Somente eventos com recibo podem ser excluidos via S-3000.`
- `Reenvio permitido apenas para falhas transitorias ou eventos em processamento.`
- `Eventos S-3000 nao aceitam retificacao.`
- `GovernmentESocialGateway is not configured.`
- `CertificateESocialXmlSigner is not configured.`

## Pontos de integracao

- `CompanyProvider`
- `WorkerProvider`
- `ESocialGateway`
- `ESocialXmlSigner`
- `PayloadMapper`
- `SignatureProvider`
- validacao estrutural por XSD oficial
