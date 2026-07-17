# INTEGRATION POINT - NEWPREV

Este modulo foi preparado para funcionar isoladamente em `ESOCIAL_MODE=mock` e para operar em `ESOCIAL_MODE=official` sem acoplamento da regra de negocio com SOAP, transporte ou certificado. Quando a configuracao oficial estiver incompleta, a falha e explicita e nunca existe fallback silencioso para `mock`.

## Tabela de integracao

| Origem | Implementacao standalone | Integracao futura |
| --- | --- | --- |
| Empresas | Payload ou `MockCompanyProvider` | Cadastro real de empresas |
| Colaboradores | Payload ou `MockWorkerProvider` | Cadastro e vinculo real |
| S-2210 | Endpoint manual `POST /esocial/events/s-2210` | CAT concluida |
| S-2220 | Endpoint manual `POST /esocial/events/s-2220` | Atendimento concluido |
| S-2230 | Endpoint manual `POST /esocial/events/s-2230` | Afastamento ou retorno |
| S-2240 | Endpoint manual `POST /esocial/events/s-2240` | GHE, riscos e exposicao |
| Certificado | `MockESocialXmlSigner` | `CertificateESocialXmlSigner` + `SignatureProvider` |
| Gateway | `MockESocialGateway` | `GovernmentESocialGateway` |

## Camadas estaveis do template

- `application`: `ESocialService` orquestra gerar, validar, assinar, transmitir, consultar e persistir
- `integration`: gateway oficial, providers de assinatura e `PayloadMapper`
- `contracts/domain`: tipos, status, interfaces e workflow interno

## Providers substituiveis

### `CompanyProvider`

Contrato mantido em [company.provider.ts](C:/Users/Flavio/Documents/Portal%20E-Social/apps/api/src/modules/esocial/providers/company.provider.ts).

Implementacao atual:

- `MockCompanyProvider`

Integracao futura:

1. Criar adapter para o cadastro real de empresas.
2. Preservar o contrato atual.
3. Registrar o novo provider no `ESocialModule`.

### `WorkerProvider`

Contrato mantido em [worker.provider.ts](C:/Users/Flavio/Documents/Portal%20E-Social/apps/api/src/modules/esocial/providers/worker.provider.ts).

Implementacao atual:

- `MockWorkerProvider`

Integracao futura:

1. Criar adapter para colaboradores e vinculos reais.
2. Nao criar entidade local duplicando o dominio central da NewPrev.
3. Registrar o novo provider no `ESocialModule`.

## DTOs manuais e responsabilidade da aplicacao chamadora

O modulo standalone nao monta payloads a partir de CAT, atendimento, afastamento ou GHE reais.

A aplicacao oficial devera:

1. Consolidar os dados externos.
2. Montar os DTOs do modulo diretamente ou por um `PayloadMapper`.
3. Acionar os endpoints `POST /esocial/events/*`.

O modulo standalone devera:

1. Validar o contrato recebido.
2. Gerar XML.
3. Validar o XML.
4. Assinar o XML.
5. Enviar ao gateway configurado.
6. Persistir evento, versoes, tentativas e historico.

## Pontos de implementacao real obrigatorios

### Assinatura digital

Classe atual:

- `CertificateESocialXmlSigner`
- `SignatureProviderSelector`
- `LocalPfxSignatureProvider`

Pontos de troca:

- `local-pfx`: implementado
- `windows-store`: reservado para ambiente corporativo Windows
- `remote-service`: reservado para HSM ou servico centralizado

### Gateway oficial

Classe atual:

- `GovernmentESocialGateway`

Responsabilidades atuais:

- montar XML de lote
- enviar SOAP com mutual TLS
- consultar protocolo
- interpretar retorno
- devolver resultado simplificado para a aplicacao

Responsabilidades que continuam externas:

- mapping do payload de negocio
- armazenamento de segredos
- escolha do transporte corporativo, se outro adapter for necessario

## Persistencia local

O modo standalone persiste em:

- `apps/api/.data/esocial-db.json`

Dados armazenados:

- eventos
- payloads recebidos
- XML gerado e assinado
- request XML do lote/consulta
- retorno
- historico
- tentativas
- versoes
- protocolos e recibos
- ambiente oficial, endpoint e estrategia de assinatura

## Regras de desacoplamento

- Nao importar repositorios ou services da NewPrev.
- Nao consultar CAT, atendimento, afastamento, GHE, riscos ou empresas reais dentro deste modulo.
- Nao expor certificado, senha ou chave privada ao frontend.
- Nao criar fallback silencioso para `mock` quando `ESOCIAL_MODE=official`.
