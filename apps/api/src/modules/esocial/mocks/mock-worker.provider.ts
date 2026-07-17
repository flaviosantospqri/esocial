import { Injectable } from '@nestjs/common';
import { WorkerProvider } from '../providers/worker.provider';
import { ESocialWorkerSummary } from '../contracts/esocial.types';
import { ESocialEventRepository } from '../repositories/esocial-event.repository';

/**
 * INTEGRATION POINT - NEWPREV
 *
 * Substituir MockWorkerProvider por uma implementacao que consulte
 * a estrutura real de colaboradores e vinculos.
 *
 * Dados minimos esperados:
 * - ID do colaborador
 * - Nome completo
 * - CPF
 * - Matricula
 * - Empresa
 * - Unidade
 * - Cargo
 *
 * Nao criar uma nova entidade de colaborador neste modulo.
 */
@Injectable()
export class MockWorkerProvider implements WorkerProvider {
  private readonly repository: ESocialEventRepository;

  constructor(repository: ESocialEventRepository) {
    this.repository = repository;
  }

  async findByExternalId(externalId: string): Promise<ESocialWorkerSummary | null> {
    return (await this.repository.readDatabase()).workers.find((worker) => worker.externalId === externalId) ?? null;
  }
}
