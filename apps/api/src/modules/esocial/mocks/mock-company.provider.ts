import { Injectable } from '@nestjs/common';
import { CompanyProvider } from '../providers/company.provider';
import { ESocialCompanyOption } from '../contracts/esocial.types';
import { ESocialEventRepository } from '../repositories/esocial-event.repository';

/**
 * INTEGRATION POINT - NEWPREV
 *
 * Substituir MockCompanyProvider por uma implementacao conectada
 * ao cadastro real de empresas da NewPrev.
 *
 * Dados minimos necessarios:
 * - ID interno ou identificador estavel da empresa
 * - Razao social
 * - CNPJ
 * - Unidades/estabelecimentos permitidos
 *
 * Nao alterar o contrato CompanyProvider.
 * Criar um novo adapter e registra-lo no ESocialModule.
 */
@Injectable()
export class MockCompanyProvider implements CompanyProvider {
  private readonly repository: ESocialEventRepository;

  constructor(repository: ESocialEventRepository) {
    this.repository = repository;
  }

  async findAll(): Promise<ESocialCompanyOption[]> {
    return (await this.repository.readDatabase()).companies;
  }

  async findByExternalId(externalId: string): Promise<ESocialCompanyOption | null> {
    return (await this.repository.readDatabase()).companies.find((company) => company.externalId === externalId) ?? null;
  }
}
