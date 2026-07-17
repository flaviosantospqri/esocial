export type ESocialEventType = 'S-2210' | 'S-2220' | 'S-2230' | 'S-2240' | 'S-3000';
export type ESocialStatusBucket = 'completed' | 'pending' | 'processing' | 'rectificationPending' | 'error';

export type ESocialStatus =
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

export interface CompanyOption {
  externalId: string;
  name: string;
  cnpj: string;
}

export interface DashboardResponse {
  events: Array<{
    eventType: ESocialEventType;
    totals: {
      completed: number;
      pending: number;
      processing: number;
      rectificationPending: number;
      error: number;
    };
  }>;
}

export interface GroupedCompanyRow {
  companyExternalId: string;
  companyName: string;
  completed: number;
  pending: number;
  processing: number;
  rectificationPending: number;
  error: number;
  total: number;
}

export interface EventListItem {
  id: string;
  eventType: ESocialEventType;
  companyExternalId: string;
  companyName: string;
  workerExternalId?: string;
  workerName?: string;
  unitName?: string;
  sourceType: string;
  sourceExternalId: string;
  occurrenceDate: string;
  createdAt: string;
  status: ESocialStatus;
  protocol?: string;
  receipt?: string;
  signaturePending: boolean;
  availableActions: ESocialAction[];
}

export interface PaginatedEventsResponse {
  data: EventListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface EventDetail extends EventListItem {
  workerCpf?: string;
  workerRegistration?: string;
  roleName?: string;
  payload: Record<string, unknown>;
  employerSnapshot: Record<string, unknown>;
  workerSnapshot?: Record<string, unknown>;
  errorMessage?: string;
  history: Array<{
    id: string;
    status: ESocialStatus;
    action: string;
    actor: string;
    message: string;
    createdAt: string;
  }>;
  attempts: Array<{
    id: string;
    resultStatus: ESocialStatus;
    message: string;
    attemptedAt: string;
  }>;
  versions: Array<{
    id: string;
    versionNumber: number;
    payloadSnapshot: Record<string, unknown>;
    xml: string;
    signedXml?: string;
    responseXml?: string;
    technicalMessage?: string;
    simplifiedMessage?: string;
    layoutVersion: string;
    createdAt: string;
    createdBy: string;
  }>;
  latestXml?: string;
  latestSignedXml?: string;
  latestReturnXml?: string;
  latestResponseXml?: string;
}

export interface EventXmlResponse {
  eventId: string;
  xml?: string;
  signedXml?: string;
  versionNumber?: number;
  layoutVersion?: string;
  technicalMessage?: string;
  simplifiedMessage?: string;
}

export interface EventResponsePayload {
  eventId: string;
  protocol?: string;
  receipt?: string;
  responseXml?: string;
  technicalMessage?: string;
  simplifiedMessage?: string;
  responseReceivedAt?: string;
}

export const statusLabels: Record<ESocialStatus, string> = {
  PENDING: 'Pendentes',
  VALIDATING: 'Validando',
  READY_TO_SEND: 'Pronto para envio',
  PROCESSING: 'Processando',
  COMPLETED: 'Concluidos',
  VALIDATION_ERROR: 'Erro de validacao',
  TRANSMISSION_ERROR: 'Falha de transmissao',
  REJECTED: 'Rejeitado',
  RECTIFICATION_PENDING: 'Retificar',
  EXCLUSION_PENDING: 'Exclusao pendente',
  EXCLUDED: 'Excluido',
  CANCELLED: 'Cancelado',
};

export const statusColors: Record<ESocialStatus, string> = {
  PENDING: '#f6b84b',
  VALIDATING: '#ffc85d',
  READY_TO_SEND: '#f4a261',
  PROCESSING: '#3fa1f3',
  COMPLETED: '#2fb16e',
  VALIDATION_ERROR: '#ef5a50',
  TRANSMISSION_ERROR: '#cf4f8b',
  REJECTED: '#d64545',
  RECTIFICATION_PENDING: '#8165f4',
  EXCLUSION_PENDING: '#556ee6',
  EXCLUDED: '#6f7d90',
  CANCELLED: '#9aa3b2',
};

export const actionLabels: Record<ESocialAction, string> = {
  VIEW_XML: 'Visualizar XML',
  RECTIFY: 'Retificar',
  DELETE_S3000: 'S-3000 exclusao',
  RETRY: 'Reenviar',
};

export const eventTypeDescriptions: Record<ESocialEventType, string> = {
  'S-2210': 'Comunicacao do acidente de trabalho (CAT)',
  'S-2220': 'Monitoramento da saude do trabalhador (ASO)',
  'S-2230': 'Afastamento temporario',
  'S-2240': 'Condicoes ambientais do trabalho - agentes nocivos (PPP)',
  'S-3000': 'Exclusao de eventos enviados ao eSocial',
};
