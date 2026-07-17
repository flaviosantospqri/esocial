# LEIAME - Modulo eSocial

## Objetivo

Este modulo foi organizado para servir como base reutilizavel de integracao com o eSocial.

Ele foi pensado para que outro time consiga fazer um "Ctrl+C / Ctrl+V" e trocar apenas:

- origem dos dados reais
- provider de assinatura
- configuracao e segredos
- mapper do payload de negocio
- persistencia, se a empresa quiser usar banco proprio

O que deve continuar igual:

- contratos internos
- rotas HTTP
- fluxo de orquestracao
- historico, tentativas e versoes
- ciclo de retificacao, exclusao e reenvio

## Estrutura do modulo

- `application`
  - concentrada principalmente em `services/esocial.service.ts`
  - orquestra gerar, validar, assinar, enviar, consultar e persistir
- `integration`
  - `gateways`
  - `signers`
  - `integration/signature-providers`
  - `integration/payload-mapper.contract.ts`
- `contracts`
  - contratos estaveis do modulo
- `controllers`
  - rotas HTTP prontas para consumo da aplicacao oficial
- `mocks`
  - dados e adapters locais para desenvolvimento

## Modos de execucao

### `mock`

Usado para desenvolvimento local e validacao de fluxo sem dependencia externa.

Nesse modo:

- usa `MockESocialGateway`
- usa `MockESocialXmlSigner`
- persiste localmente
- permite testar dashboard, lista, XML, resposta, retificacao, exclusao e retry

### `official`

Usado para integracao oficial.

Nesse modo:

- usa `GovernmentESocialGateway`
- usa `CertificateESocialXmlSigner`
- exige provider de assinatura oficial
- falha explicitamente quando faltar configuracao
- nunca faz fallback silencioso para `mock`

## Configuracao

Toda configuracao do modulo passa por:

- `config/esocial.config.ts`

Principais variaveis de ambiente:

- `ESOCIAL_MODE=mock|official`
- `ESOCIAL_ENV=restricted|production`
- `ESOCIAL_SIGNER=mock|local-pfx|windows-store|remote-service`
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

## Fluxo interno

Fluxo esperado do modulo:

1. receber DTO consolidado
2. gerar XML
3. validar estrutura
4. assinar XML
5. enviar lote
6. receber protocolo
7. consultar processamento, quando necessario
8. persistir XML, request, response, recibo, historico e tentativas

## Rotas principais

- `POST /esocial/events/s-2210`
- `POST /esocial/events/s-2220`
- `POST /esocial/events/s-2230`
- `POST /esocial/events/s-2240`
- `GET /esocial/dashboard`
- `GET /esocial/events`
- `GET /esocial/events/grouped-by-company`
- `GET /esocial/events/:id`
- `GET /esocial/events/:id/xml`
- `GET /esocial/events/:id/response`
- `POST /esocial/events/:id/rectify`
- `POST /esocial/events/:id/delete`
- `POST /esocial/events/:id/retry`

## Como testar localmente

Na raiz do projeto:

```powershell
npm install
npm run dev
```

Padrao local:

- API: `http://localhost:3000`
- Web: `http://localhost:5173`

### Teste em `mock`

Sem configurar nada, o modulo sobe em `mock`.

Voce pode testar:

- cards do dashboard
- ver todos
- lista por empresa
- detalhe do evento
- XML
- response
- retificacao
- exclusao S-3000
- retry

### Teste em `official`

Exemplo minimo:

```powershell
$env:ESOCIAL_MODE="official"
$env:ESOCIAL_ENV="restricted"
$env:ESOCIAL_SIGNER="local-pfx"
$env:ESOCIAL_TRANSMITTER_REGISTRATION_NUMBER="12345678000101"
$env:ESOCIAL_CERT_PFX_PATH="C:\caminho\certificado.pfx"
$env:ESOCIAL_CERT_PFX_PASSWORD="sua_senha"
npm run dev:api
```

Se faltar configuracao, a falha deve ser explicita.

## Como plugar na aplicacao oficial

O caminho recomendado e levar este modulo para o backend oficial e trocar apenas os adapters.

Passos:

1. copiar a pasta `esocial`
2. registrar `ESocialModule` no backend oficial
3. substituir providers mockados
4. criar mappers do dominio oficial para os DTOs do eSocial
5. iniciar em `mock`
6. depois ativar `official`

### Providers para trocar

Contratos:

- `providers/company.provider.ts`
- `providers/worker.provider.ts`

Trocas esperadas:

- `MockCompanyProvider` -> provider real de empresas
- `MockWorkerProvider` -> provider real de colaboradores

### Mapper de payload

Ponto explicito de extensao:

- `integration/payload-mapper.contract.ts`

Exemplos de mappers que a aplicacao oficial pode criar:

- `CatToS2210Mapper`
- `AsoToS2220Mapper`
- `LeaveToS2230Mapper`
- `RiskToS2240Mapper`

A responsabilidade da aplicacao oficial e montar o DTO consolidado e chamar o service ou as rotas do modulo.

## Assinatura digital

Contrato publico mantido em:

- `contracts/esocial.types.ts` via `ESocialXmlSigner`

Arquitetura atual:

- `CertificateESocialXmlSigner`
- `SignatureProviderSelector`
- `LocalPfxSignatureProvider`
- `WindowsStoreSignatureProvider`
- `RemoteSignatureProvider`

Situacao:

- `local-pfx`: implementado
- `windows-store`: reservado como extensao
- `remote-service`: reservado como extensao

## Persistencia e auditoria

Persistencia atual:

- `.data/esocial-db.json`

O modulo guarda:

- evento
- payload recebido
- XML gerado
- XML assinado
- request XML
- response XML
- protocolo
- recibo
- historico
- tentativas
- versoes
- endpoint
- ambiente oficial
- estrategia de assinatura

## Limites atuais

Esta base ja esta pronta como template estrutural de integracao, mas ainda existem pontos que dependem do projeto oficial:

- payload real da aplicacao oficial
- leiaute final dos XMLs conforme necessidade de homologacao
- validacao XSD oficial completa
- credenciais reais
- certificado valido
- regras corporativas de transporte, segredo e persistencia

## Arquivos mais importantes

- `esocial.module.ts`
- `services/esocial.service.ts`
- `contracts/esocial.types.ts`
- `config/esocial.config.ts`
- `gateways/government-esocial.gateway.ts`
- `signers/certificate-esocial-xml.signer.ts`
- `integration/signature-providers/signature-provider.selector.ts`
- `documentation/ESOCIAL_CONTRACTS.md`
- `documentation/INTEGRATION_NEWPREV.md`
