# Portal eSocial Standalone

Projeto independente com `NestJS` no backend e `React` no frontend para antecipar o desenvolvimento do Portal eSocial.

## Como rodar

```bash
npm install
npm run dev
```

Backend: `http://localhost:3000`

Frontend: `http://localhost:5173/esocial`

## Modos do motor eSocial

Por padrao o backend sobe em `ESOCIAL_MODE=mock`.

Exemplo em PowerShell:

```powershell
$env:ESOCIAL_MODE='mock'
npm run dev:api
```

Se voce usar `ESOCIAL_MODE=integration`, o modulo passa a exigir integracoes reais para signer e gateway e falha de forma explicita quando elas ainda nao estiverem configuradas.

## Estrutura

- `apps/api`: API NestJS com contratos desacoplados, providers mockados e persistencia local em JSON.
- `apps/web`: frontend React consumindo exclusivamente a API.

## Integracao futura

Os pontos de acoplamento com a NewPrev estao documentados em [apps/api/src/modules/esocial/documentation/INTEGRATION_NEWPREV.md](apps/api/src/modules/esocial/documentation/INTEGRATION_NEWPREV.md).
