import {
  ESocialCompanyOption,
  ESocialDatabase,
  ESocialEmployerInput,
  ESocialEvent,
  ESocialEventHistory,
  ESocialEventStatus,
  ESocialEventType,
  ESocialEventVersion,
  ESocialSourceType,
  ESocialTransmissionAttempt,
  ESocialWorkerInput,
  ESocialWorkerSummary,
} from '../contracts/esocial.types';

const companies: ESocialCompanyOption[] = [
  { externalId: 'company-prevmet', name: 'PrevMet', cnpj: '12.345.678/0001-01' },
  { externalId: 'company-clinicaplus', name: 'Clinica+', cnpj: '12.345.678/0001-02' },
  { externalId: 'company-vitalis', name: 'Clinica Vitalis', cnpj: '12.345.678/0001-03' },
  { externalId: 'company-nova-vida', name: 'Instituto Nova Vida', cnpj: '12.345.678/0001-04' },
  { externalId: 'company-meditech', name: 'MediTech Saude', cnpj: '12.345.678/0001-05' },
  { externalId: 'company-futuro', name: 'Clinica Futuro', cnpj: '12.345.678/0001-06' },
];

const roles = ['Enfermeira', 'Tecnico de Seguranca', 'Medico do Trabalho'];
const units = ['Matriz', 'Unidade Centro', 'Unidade Norte'];
const eventTypes: Exclude<ESocialEventType, 'S-3000'>[] = ['S-2210', 'S-2220', 'S-2230', 'S-2240'];
const statuses: ESocialEventStatus[] = [
  'COMPLETED',
  'PENDING',
  'PROCESSING',
  'REJECTED',
  'TRANSMISSION_ERROR',
];
const sourceByEventType: Record<Exclude<ESocialEventType, 'S-3000'>, ESocialSourceType> = {
  'S-2210': ESocialSourceType.CAT,
  'S-2220': ESocialSourceType.OCCUPATIONAL_HEALTH,
  'S-2230': ESocialSourceType.LEAVE,
  'S-2240': ESocialSourceType.EXPOSURE,
};

function createWorkers(): ESocialWorkerSummary[] {
  return companies.flatMap((company, companyIndex) =>
    Array.from({ length: 3 }, (_, workerIndex) => ({
      externalId: `worker-${companyIndex + 1}-${workerIndex + 1}`,
      companyExternalId: company.externalId,
      name: `Funcionario ${companyIndex + 1}.${workerIndex + 1}`,
      cpf: `000000000${companyIndex}${workerIndex}`,
      registration: `MAT-${companyIndex + 1}${workerIndex + 1}`,
      unitName: units[workerIndex % units.length],
      roleName: roles[(companyIndex + workerIndex) % roles.length],
    })),
  );
}

function employerSnapshot(company: ESocialCompanyOption): ESocialEmployerInput {
  return {
    externalId: company.externalId,
    registrationType: '1',
    registrationNumber: company.cnpj.replace(/\D/g, ''),
    legalName: company.name,
  };
}

function workerSnapshot(worker: ESocialWorkerSummary): ESocialWorkerInput {
  return {
    externalId: worker.externalId,
    cpf: worker.cpf,
    registrationNumber: worker.registration,
    name: worker.name,
  };
}

function buildXml(event: ESocialEvent) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtGenerico tipo="${event.eventType}">
    <ideEmpregador tpInsc="${event.employerSnapshot.registrationType}" nrInsc="${event.employerSnapshot.registrationNumber}" />
    <ideTrabalhador cpfTrab="${event.workerSnapshot?.cpf ?? ''}" matricula="${event.workerSnapshot?.registrationNumber ?? ''}" />
    <origem tipo="${event.sourceType}">${event.sourceExternalId}</origem>
    <status>${event.status}</status>
  </evtGenerico>
</eSocial>`;
}

export function createSeedDatabase(): ESocialDatabase {
  const workers = createWorkers();
  const events: ESocialEvent[] = [];
  const histories: ESocialEventHistory[] = [];
  const attempts: ESocialTransmissionAttempt[] = [];
  const versions: ESocialEventVersion[] = [];

  let counter = 1;

  companies.forEach((company, companyIndex) => {
    eventTypes.forEach((eventType, eventTypeIndex) => {
      const worker = workers[(companyIndex * 3) + (eventTypeIndex % 3)];
      const status = statuses[(companyIndex + eventTypeIndex) % statuses.length];
      const createdAt = `2026-07-${String((companyIndex + eventTypeIndex) % 9 + 1).padStart(2, '0')}T10:00:00.000Z`;
      const occurrenceDate = `2026-06-${String((companyIndex + eventTypeIndex) % 18 + 1).padStart(2, '0')}`;
      const eventId = `evt-${String(counter).padStart(4, '0')}`;
      const protocol = status === 'PENDING' ? undefined : `PROTO-${eventId}`;
      const receipt = status === 'COMPLETED' ? `REC-${eventId}` : undefined;
      const technicalMessage = status === 'REJECTED'
        ? 'Evento rejeitado pelo mock por regra de negocio simulada.'
        : status === 'TRANSMISSION_ERROR'
          ? 'Timeout simulado ao enviar lote para o ambiente nacional.'
          : undefined;

      const event: ESocialEvent = {
        id: eventId,
        eventType,
        companyExternalId: company.externalId,
        workerExternalId: worker.externalId,
        sourceExternalId: `${eventType}-${counter}`,
        sourceType: sourceByEventType[eventType],
        unitName: worker.unitName,
        occurrenceDate,
        createdAt,
        updatedAt: createdAt,
        status,
        protocol,
        receipt,
        payload: {
          seeded: true,
          sourceExternalId: `${eventType}-${counter}`,
          summary: `Payload mockado para ${eventType}`,
        },
        layoutVersion: 'S-1.2-mock',
        mode: 'mock',
        signatureStrategy: 'mock',
        signaturePending: status === 'PENDING',
        technicalMessage,
        simplifiedMessage: technicalMessage ? 'Evento com falha simulada.' : 'Evento gerado em seed standalone.',
        errorMessage: technicalMessage,
        employerSnapshot: employerSnapshot(company),
        workerSnapshot: workerSnapshot(worker),
        simulationResult: status === 'COMPLETED'
          ? 'SUCCESS'
          : status === 'PROCESSING'
            ? 'PROCESSING'
            : status === 'REJECTED'
              ? 'REJECTION'
              : status === 'TRANSMISSION_ERROR'
                ? 'TIMEOUT'
                : 'SUCCESS',
      };

      const xml = buildXml(event);

      events.push(event);
      histories.push({
        id: `hist-${eventId}-1`,
        eventId,
        status: 'PENDING',
        action: 'CREATED',
        actor: 'seed',
        message: 'Evento criado pela carga inicial standalone.',
        createdAt,
      });
      histories.push({
        id: `hist-${eventId}-2`,
        eventId,
        status,
        action: 'PIPELINE_FINISHED',
        actor: 'seed',
        message: `Pipeline mock finalizado com status ${status}.`,
        createdAt,
      });
      attempts.push({
        id: `try-${eventId}-1`,
        eventId,
        operation: 'SEND',
        resultStatus: status,
        message: technicalMessage ?? 'Envio mock concluido com sucesso.',
        attemptedAt: createdAt,
        protocol,
        responseXml: status === 'COMPLETED'
          ? '<retorno><codigo>201</codigo><mensagem>OK</mensagem></retorno>'
          : '<retorno><codigo>500</codigo><mensagem>Falha simulada</mensagem></retorno>',
        retryable: status === 'TRANSMISSION_ERROR',
      });
      versions.push({
        id: `ver-${eventId}-1`,
        eventId,
        versionNumber: 1,
        payloadSnapshot: event.payload,
        xml,
        signedXml: `${xml}\n<!-- MOCK_SIGNATURE -->`,
        signatureStrategy: 'mock',
        responseXml: attempts[attempts.length - 1]?.responseXml,
        technicalMessage,
        simplifiedMessage: event.simplifiedMessage,
        layoutVersion: event.layoutVersion,
        createdAt,
        createdBy: 'seed',
      });

      counter += 1;
    });
  });

  return {
    schemaVersion: 3,
    companies,
    workers,
    events,
    histories,
    attempts,
    versions,
  };
}
