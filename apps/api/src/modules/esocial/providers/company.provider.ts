import { ESocialCompanyOption } from '../contracts/esocial.types';

export interface CompanyProvider {
  findAll(): Promise<ESocialCompanyOption[]>;
  findByExternalId(externalId: string): Promise<ESocialCompanyOption | null>;
}
