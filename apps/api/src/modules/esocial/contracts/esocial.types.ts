export type ESocialEventType = 'S-2210' | 'S-2220' | 'S-2230' | 'S-2240' | 'S-3000';

export type ESocialMode = 'mock' | 'official';
export type ESocialOfficialEnvironment = 'restricted' | 'production';
export type ESocialSignatureStrategy = 'mock' | 'local-pfx' | 'windows-store' | 'remote-service';

export type ESocialSimulationResult =
  | 'SUCCESS'
  | 'PROCESSING'
  | 'REJECTION'
  | 'TIMEOUT'
  | 'VALIDATION_ERROR'
  | 'TRANSMISSION_ERROR';

export type ESocialEventStatus =
  | 'PENDING'
  | 'VALIDATING'
  | 'READY_TO_SEND'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'VALIDATION_ERROR'
  | 'TRANSMISSION_ERROR'
  | 'REJECTED'
  | 'RECTIFICATION_PENDING'
  | 'EXCLUSION_PENDING'
  | 'EXCLUDED'
  | 'CANCELLED';

export type ESocialAction = 'VIEW_XML' | 'RECTIFY' | 'DELETE_S3000' | 'RETRY';

export enum ESocialSourceType {
  CAT = 'CAT',
  OCCUPATIONAL_HEALTH = 'OCCUPATIONAL_HEALTH',
  LEAVE = 'LEAVE',
  EXPOSURE = 'EXPOSURE',
  EXCLUSION = 'EXCLUSION',
}

export interface ESocialEmployerInput {
  externalId: string;
  registrationType: string;
  registrationNumber: string;
  legalName?: string;
}

export interface ESocialWorkerInput {
  externalId: string;
  cpf: string;
  registrationNumber?: string;
  name?: string;
  birthDate?: string;
}

export interface ESocialCompanyOption {
  externalId: string;
  name: string;
  cnpj: string;
}

export interface ESocialWorkerSummary {
  externalId: string;
  companyExternalId: string;
  name: string;
  cpf: string;
  registration: string;
  unitName: string;
  roleName: string;
}

export interface GeneratedESocialXml {
  eventType: ESocialEventType;
  layoutVersion: string;
  xml: string;
  rootElement: string;
  occurrenceDate: string;
  sourceExternalId: string;
}

export interface XmlValidationResult {
  valid: boolean;
  technicalMessage?: string;
  simplifiedMessage?: string;
  errors: string[];
}

export interface ESocialTransmissionInput {
  eventId: string;
  eventType: ESocialEventType;
  signedXml: string;
  simulationResult?: ESocialSimulationResult;
}

export interface ESocialTransmissionResult {
  status: ESocialEventStatus;
  protocol?: string;
  receipt?: string;
  responseXml?: string;
  requestXml?: string;
  responseCode?: string;
  endpoint?: string;
  officialEnvironment?: ESocialOfficialEnvironment;
  technicalMessage?: string;
  simplifiedMessage?: string;
  retryable: boolean;
}

export interface ESocialProcessingResult {
  status: ESocialEventStatus;
  receipt?: string;
  responseXml?: string;
  requestXml?: string;
  responseCode?: string;
  endpoint?: string;
  officialEnvironment?: ESocialOfficialEnvironment;
  technicalMessage?: string;
  simplifiedMessage?: string;
}

export interface ESocialXmlGenerator<T> {
  generate(input: T): Promise<GeneratedESocialXml>;
}

export interface ESocialXmlValidator {
  validate(xml: string, eventType: ESocialEventType): Promise<XmlValidationResult>;
}

export interface ESocialGateway {
  send(input: ESocialTransmissionInput): Promise<ESocialTransmissionResult>;
  checkProcessing(protocol: string): Promise<ESocialProcessingResult>;
}

export interface ESocialXmlSigner {
  sign(xml: string): Promise<string>;
}

export interface ESocialEvent {
  id: string;
  eventType: ESocialEventType;
  companyExternalId: string;
  workerExternalId?: string;
  sourceExternalId: string;
  sourceType: ESocialSourceType;
  unitName?: string;
  occurrenceDate: string;
  createdAt: string;
  updatedAt: string;
  status: ESocialEventStatus;
  protocol?: string;
  receipt?: string;
  payload: Record<string, unknown>;
  layoutVersion: string;
  mode: ESocialMode;
  officialEnvironment?: ESocialOfficialEnvironment;
  signatureStrategy?: ESocialSignatureStrategy;
  transportEndpoint?: string;
  signaturePending: boolean;
  technicalMessage?: string;
  simplifiedMessage?: string;
  errorMessage?: string;
  rectifiesEventId?: string;
  rectifiedByEventId?: string;
  exclusionOfEventId?: string;
  deletedByEventId?: string;
  responseReceivedAt?: string;
  employerSnapshot: ESocialEmployerInput;
  workerSnapshot?: ESocialWorkerInput;
  simulationResult?: ESocialSimulationResult;
}

export interface ESocialEventHistory {
  id: string;
  eventId: string;
  status: ESocialEventStatus;
  action: string;
  actor: string;
  message: string;
  createdAt: string;
}

export interface ESocialTransmissionAttempt {
  id: string;
  eventId: string;
  operation: 'SEND' | 'CHECK_PROCESSING';
  resultStatus: ESocialEventStatus;
  message: string;
  attemptedAt: string;
  protocol?: string;
  requestXml?: string;
  responseXml?: string;
  responseCode?: string;
  endpoint?: string;
  officialEnvironment?: ESocialOfficialEnvironment;
  retryable: boolean;
}

export interface ESocialEventVersion {
  id: string;
  eventId: string;
  versionNumber: number;
  payloadSnapshot: Record<string, unknown>;
  xml: string;
  signedXml?: string;
  requestXml?: string;
  responseXml?: string;
  signatureStrategy?: ESocialSignatureStrategy;
  officialEnvironment?: ESocialOfficialEnvironment;
  technicalMessage?: string;
  simplifiedMessage?: string;
  layoutVersion: string;
  createdAt: string;
  createdBy: string;
}

export interface ESocialDatabase {
  schemaVersion: 3;
  companies: ESocialCompanyOption[];
  workers: ESocialWorkerSummary[];
  events: ESocialEvent[];
  histories: ESocialEventHistory[];
  attempts: ESocialTransmissionAttempt[];
  versions: ESocialEventVersion[];
}

export interface ESocialDashboardResponse {
  events: Array<{
    eventType: Exclude<ESocialEventType, 'S-3000'>;
    totals: {
      completed: number;
      pending: number;
      processing: number;
      rectificationPending: number;
      error: number;
    };
  }>;
}

export interface ESocialGroupedCompanyRow {
  companyExternalId: string;
  companyName: string;
  completed: number;
  pending: number;
  processing: number;
  rectificationPending: number;
  error: number;
  total: number;
}

export interface ESocialEventListItem {
  id: string;
  eventType: ESocialEventType;
  companyExternalId: string;
  companyName: string;
  workerExternalId?: string;
  workerName?: string;
  unitName?: string;
  sourceType: ESocialSourceType;
  sourceExternalId: string;
  occurrenceDate: string;
  createdAt: string;
  status: ESocialEventStatus;
  protocol?: string;
  receipt?: string;
  signaturePending: boolean;
  availableActions: ESocialAction[];
  technicalMessage?: string;
  simplifiedMessage?: string;
}
