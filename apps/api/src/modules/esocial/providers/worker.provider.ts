import { ESocialWorkerSummary } from '../contracts/esocial.types';

export interface WorkerProvider {
  findByExternalId(externalId: string): Promise<ESocialWorkerSummary | null>;
}
