import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { getESocialRuntimeConfig } from '../config/esocial.config';
import {
  ESocialAction,
  ESocialDashboardResponse,
  ESocialDatabase,
  ESocialEmployerInput,
  ESocialEvent,
  ESocialEventHistory,
  ESocialEventListItem,
  ESocialEventStatus,
  ESocialEventType,
  ESocialGroupedCompanyRow,
  ESocialSimulationResult,
  ESocialSourceType,
  ESocialTransmissionAttempt,
  ESocialWorkerInput,
  GeneratedESocialXml,
} from '../contracts/esocial.types';
import { CreateS2210InputDto } from '../dto/create-s2210.dto';
import { CreateS2220InputDto } from '../dto/create-s2220.dto';
import { CreateS2230InputDto } from '../dto/create-s2230.dto';
import { CreateS2240InputDto } from '../dto/create-s2240.dto';
import { DashboardQueryDto, GroupedEventsQueryDto, ListEventsQueryDto } from '../dto/esocial-query.dto';
import { GovernmentESocialGateway } from '../gateways/government-esocial.gateway';
import { MockESocialGateway } from '../gateways/mock-esocial.gateway';
import { S2210XmlGenerator } from '../generators/s2210-xml.generator';
import { S2220XmlGenerator } from '../generators/s2220-xml.generator';
import { S2230XmlGenerator } from '../generators/s2230-xml.generator';
import { S2240XmlGenerator } from '../generators/s2240-xml.generator';
import { S3000XmlGenerator } from '../generators/s3000-xml.generator';
import { COMPANY_PROVIDER, WORKER_PROVIDER } from '../providers/provider.tokens';
import { CompanyProvider } from '../providers/company.provider';
import { WorkerProvider } from '../providers/worker.provider';
import { ESocialEventRepository } from '../repositories/esocial-event.repository';
import { CertificateESocialXmlSigner } from '../signers/certificate-esocial-xml.signer';
import { MockESocialXmlSigner } from '../signers/mock-esocial-xml.signer';
import { MockESocialXmlValidator } from '../validators/mock-esocial-xml.validator';

type SupportedManualEventType = Exclude<ESocialEventType, 'S-3000'>;
type DtoClass<T> = new (...args: any[]) => T;
type StatusBucketKey = keyof typeof ACTIVE_STATUS_BUCKETS;

const ACTIVE_STATUS_BUCKETS = {
  completed: new Set<ESocialEventStatus>(['COMPLETED']),
  pending: new Set<ESocialEventStatus>(['PENDING', 'VALIDATING', 'READY_TO_SEND']),
  processing: new Set<ESocialEventStatus>(['PROCESSING']),
  rectificationPending: new Set<ESocialEventStatus>(['RECTIFICATION_PENDING', 'EXCLUSION_PENDING']),
  error: new Set<ESocialEventStatus>(['VALIDATION_ERROR', 'TRANSMISSION_ERROR', 'REJECTED']),
};

@Injectable()
export class ESocialService {
  private readonly repository: ESocialEventRepository;
  private readonly s2210XmlGenerator: S2210XmlGenerator;
  private readonly s2220XmlGenerator: S2220XmlGenerator;
  private readonly s2230XmlGenerator: S2230XmlGenerator;
  private readonly s2240XmlGenerator: S2240XmlGenerator;
  private readonly s3000XmlGenerator: S3000XmlGenerator;
  private readonly xmlValidator: MockESocialXmlValidator;
  private readonly mockGateway: MockESocialGateway;
  private readonly governmentGateway: GovernmentESocialGateway;
  private readonly mockSigner: MockESocialXmlSigner;
  private readonly certificateSigner: CertificateESocialXmlSigner;
  private readonly companyProvider: CompanyProvider;
  private readonly workerProvider: WorkerProvider;

  constructor(
    repository: ESocialEventRepository,
    s2210XmlGenerator: S2210XmlGenerator,
    s2220XmlGenerator: S2220XmlGenerator,
    s2230XmlGenerator: S2230XmlGenerator,
    s2240XmlGenerator: S2240XmlGenerator,
    s3000XmlGenerator: S3000XmlGenerator,
    xmlValidator: MockESocialXmlValidator,
    mockGateway: MockESocialGateway,
    governmentGateway: GovernmentESocialGateway,
    mockSigner: MockESocialXmlSigner,
    certificateSigner: CertificateESocialXmlSigner,
    @Inject(COMPANY_PROVIDER) companyProvider: CompanyProvider,
    @Inject(WORKER_PROVIDER) workerProvider: WorkerProvider,
  ) {
    this.repository = repository;
    this.s2210XmlGenerator = s2210XmlGenerator;
    this.s2220XmlGenerator = s2220XmlGenerator;
    this.s2230XmlGenerator = s2230XmlGenerator;
    this.s2240XmlGenerator = s2240XmlGenerator;
    this.s3000XmlGenerator = s3000XmlGenerator;
    this.xmlValidator = xmlValidator;
    this.mockGateway = mockGateway;
    this.governmentGateway = governmentGateway;
    this.mockSigner = mockSigner;
    this.certificateSigner = certificateSigner;
    this.companyProvider = companyProvider;
    this.workerProvider = workerProvider;
  }

  async getCompanies() {
    return this.companyProvider.findAll();
  }

  async createS2210(input: CreateS2210InputDto) {
    return this.createStandaloneEvent('S-2210', input);
  }

  async createS2220(input: CreateS2220InputDto) {
    return this.createStandaloneEvent('S-2220', input);
  }

  async createS2230(input: CreateS2230InputDto) {
    return this.createStandaloneEvent('S-2230', input);
  }

  async createS2240(input: CreateS2240InputDto) {
    return this.createStandaloneEvent('S-2240', input);
  }

  async getDashboard(query: DashboardQueryDto): Promise<ESocialDashboardResponse> {
    const database = this.repository.readDatabase();
    const filteredEvents = this.filterEvents(database, query).filter((event) => event.eventType !== 'S-3000');
    const eventTypes: SupportedManualEventType[] = ['S-2210', 'S-2220', 'S-2230', 'S-2240'];

    return {
      events: eventTypes.map((eventType) => {
        const eventSet = filteredEvents.filter((event) => event.eventType === eventType);
        return {
          eventType,
          totals: {
            completed: this.countByBucket(eventSet, 'completed'),
            pending: this.countByBucket(eventSet, 'pending'),
            processing: this.countByBucket(eventSet, 'processing'),
            rectificationPending: this.countByBucket(eventSet, 'rectificationPending'),
            error: this.countByBucket(eventSet, 'error'),
          },
        };
      }),
    };
  }

  async getGroupedByCompany(query: GroupedEventsQueryDto) {
    const database = this.repository.readDatabase();
    const filteredEvents = this.filterEvents(database, query).filter((event) => event.eventType !== 'S-3000');
    const rows = new Map<string, ESocialGroupedCompanyRow>();

    for (const event of filteredEvents) {
      const company = await this.companyProvider.findByExternalId(event.companyExternalId);
      if (!company) {
        continue;
      }

      const row = rows.get(company.externalId) ?? {
        companyExternalId: company.externalId,
        companyName: company.name,
        completed: 0,
        pending: 0,
        processing: 0,
        rectificationPending: 0,
        error: 0,
        total: 0,
      };

      row.total += 1;
      row.completed += ACTIVE_STATUS_BUCKETS.completed.has(event.status) ? 1 : 0;
      row.pending += ACTIVE_STATUS_BUCKETS.pending.has(event.status) ? 1 : 0;
      row.processing += ACTIVE_STATUS_BUCKETS.processing.has(event.status) ? 1 : 0;
      row.rectificationPending += ACTIVE_STATUS_BUCKETS.rectificationPending.has(event.status) ? 1 : 0;
      row.error += ACTIVE_STATUS_BUCKETS.error.has(event.status) ? 1 : 0;

      rows.set(company.externalId, row);
    }

    return Array.from(rows.values()).sort((left, right) => right.total - left.total || left.companyName.localeCompare(right.companyName));
  }

  async getEvents(query: ListEventsQueryDto) {
    const database = this.repository.readDatabase();
    const filteredEvents = this.filterEvents(database, query)
      .filter((event) => {
        if (!query.workerSearch) {
          return true;
        }

        const workerName = event.workerSnapshot?.name?.toLowerCase() ?? '';
        const registration = event.workerSnapshot?.registrationNumber?.toLowerCase() ?? '';
        const term = query.workerSearch.toLowerCase();
        return workerName.includes(term) || registration.includes(term);
      });

    const [sortField, sortDirection] = query.sort.split(':') as [keyof ESocialEvent, 'asc' | 'desc' | undefined];
    const sortedEvents = [...filteredEvents].sort((left, right) => {
      const leftValue = String(left[sortField] ?? '');
      const rightValue = String(right[sortField] ?? '');
      const comparison = leftValue.localeCompare(rightValue);
      return sortDirection === 'asc' ? comparison : comparison * -1;
    });

    const startIndex = (query.page - 1) * query.limit;
    const items = await Promise.all(
      sortedEvents.slice(startIndex, startIndex + query.limit).map((event) => this.toListItem(event, database)),
    );

    return {
      data: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: sortedEvents.length,
        totalPages: Math.max(1, Math.ceil(sortedEvents.length / query.limit)),
      },
    };
  }

  async getEventById(id: string) {
    const database = this.repository.readDatabase();
    const event = this.findEvent(database, id);
    return this.buildEventDetail(database, event);
  }

  async getXml(id: string) {
    const database = this.repository.readDatabase();
    const event = this.findEvent(database, id);
    const version = this.getLatestVersion(database, id);

    return {
      eventId: event.id,
      xml: version?.xml,
      signedXml: version?.signedXml,
      versionNumber: version?.versionNumber,
      layoutVersion: event.layoutVersion,
      technicalMessage: version?.technicalMessage ?? event.technicalMessage,
      simplifiedMessage: version?.simplifiedMessage ?? event.simplifiedMessage,
    };
  }

  async getResponse(id: string) {
    const database = this.repository.readDatabase();
    const event = this.findEvent(database, id);
    const version = this.getLatestVersion(database, id);

    return {
      eventId: event.id,
      protocol: event.protocol,
      receipt: event.receipt,
      responseXml: version?.responseXml,
      technicalMessage: version?.technicalMessage ?? event.technicalMessage,
      simplifiedMessage: version?.simplifiedMessage ?? event.simplifiedMessage,
      responseReceivedAt: event.responseReceivedAt,
    };
  }

  async rectifyEvent(id: string, payload?: Record<string, unknown>) {
    const database = this.repository.readDatabase();
    const originalEvent = this.findEvent(database, id);

    if (originalEvent.eventType === 'S-3000') {
      throw new BadRequestException('Eventos S-3000 nao aceitam retificacao.');
    }

    originalEvent.status = 'RECTIFICATION_PENDING';
    originalEvent.updatedAt = new Date().toISOString();
    this.addHistory(database, originalEvent.id, originalEvent.status, 'RECTIFY_REQUESTED', 'standalone-ui', 'Evento original marcado para retificacao.');

    const validatedPayload = await this.validatePayloadForEventType(
      originalEvent.eventType,
      payload ?? originalEvent.payload,
    );

    const createdEvent = await this.createStandaloneEventInDatabase(database, originalEvent.eventType, validatedPayload, {
      actor: 'standalone-ui',
      rectifiesEventId: originalEvent.id,
    });

    originalEvent.rectifiedByEventId = createdEvent.id;
    this.repository.saveDatabase(database);
    return this.buildEventDetail(database, createdEvent);
  }

  async deleteEvent(id: string, simulationResult?: ESocialSimulationResult) {
    const database = this.repository.readDatabase();
    const originalEvent = this.findEvent(database, id);

    if (!originalEvent.receipt) {
      throw new BadRequestException('Somente eventos com recibo podem ser excluidos via S-3000.');
    }

    originalEvent.status = 'EXCLUSION_PENDING';
    originalEvent.updatedAt = new Date().toISOString();
    this.addHistory(database, originalEvent.id, originalEvent.status, 'DELETE_REQUESTED', 'standalone-ui', 'Exclusao S-3000 solicitada.');

    const exclusionEvent = await this.createExclusionEvent(database, originalEvent, simulationResult);
    originalEvent.deletedByEventId = exclusionEvent.id;

    if (exclusionEvent.status === 'COMPLETED') {
      originalEvent.status = 'EXCLUDED';
      originalEvent.updatedAt = new Date().toISOString();
      this.addHistory(database, originalEvent.id, originalEvent.status, 'DELETE_ACCEPTED', 'gateway', 'Exclusao aceita pelo mock do eSocial.');
    }

    this.repository.saveDatabase(database);
    return this.buildEventDetail(database, originalEvent);
  }

  async retryEvent(id: string, simulationResult?: ESocialSimulationResult) {
    const database = this.repository.readDatabase();
    const event = this.findEvent(database, id);
    const latestVersion = this.getLatestVersion(database, id);

    if (!latestVersion?.signedXml) {
      throw new BadRequestException('Nao existe XML assinado para reenvio.');
    }

    if (!['TRANSMISSION_ERROR', 'PROCESSING'].includes(event.status)) {
      throw new BadRequestException('Reenvio permitido apenas para falhas transitorias ou eventos em processamento.');
    }

    if (event.status === 'PROCESSING') {
      if (!event.protocol) {
        throw new BadRequestException('Evento em processamento sem protocolo nao pode ser consultado.');
      }

      const processingResult = await this.getGateway().checkProcessing(event.protocol);
      this.addAttempt(database, event.id, processingResult.status, processingResult.technicalMessage ?? 'Consulta de processamento executada.', {
        operation: 'CHECK_PROCESSING',
        protocol: event.protocol,
        requestXml: processingResult.requestXml,
        responseXml: processingResult.responseXml,
        responseCode: processingResult.responseCode,
        endpoint: processingResult.endpoint,
        officialEnvironment: processingResult.officialEnvironment,
        retryable: false,
      });
      this.applyTransmissionResult(database, event, latestVersion.versionNumber, processingResult, 'PROCESSING_CHECK', false);
      this.repository.saveDatabase(database);
      return this.buildEventDetail(database, event);
    }

    const result = await this.getGateway().send({
      eventId: event.id,
      eventType: event.eventType,
      signedXml: latestVersion.signedXml,
      simulationResult: simulationResult ?? event.simulationResult,
    });

    this.addAttempt(database, event.id, result.status, result.technicalMessage ?? 'Tentativa de reenvio executada.', {
      operation: 'SEND',
      protocol: result.protocol,
      requestXml: result.requestXml,
      responseXml: result.responseXml,
      responseCode: result.responseCode,
      endpoint: result.endpoint,
      officialEnvironment: result.officialEnvironment,
      retryable: result.retryable,
    });
    this.applyTransmissionResult(database, event, latestVersion.versionNumber, result, 'RETRY_SENT', true);
    this.repository.saveDatabase(database);
    return this.buildEventDetail(database, event);
  }

  async executeAction(id: string, action: ESocialAction) {
    if (action === 'VIEW_XML') {
      return this.getEventById(id);
    }

    if (action === 'RECTIFY') {
      return this.rectifyEvent(id);
    }

    if (action === 'DELETE_S3000') {
      return this.deleteEvent(id);
    }

    return this.retryEvent(id);
  }

  private async createStandaloneEvent<T extends object>(eventType: SupportedManualEventType, input: T) {
    const database = this.repository.readDatabase();
    const event = await this.createStandaloneEventInDatabase(database, eventType, input, {
      actor: 'api',
    });
    this.repository.saveDatabase(database);
    return this.buildEventDetail(database, event);
  }

  private async createStandaloneEventInDatabase<T extends object>(
    database: ESocialDatabase,
    eventType: SupportedManualEventType,
    input: T,
    options: {
      actor: string;
      rectifiesEventId?: string;
    },
  ) {
    const generatedXml = await this.generateXml(eventType, input);
    const now = new Date().toISOString();
    const runtimeConfig = getESocialRuntimeConfig();
    const event: ESocialEvent = {
      id: this.nextId(database, 'evt'),
      eventType,
      companyExternalId: this.extractEmployer(input).externalId,
      workerExternalId: this.extractWorker(input)?.externalId,
      sourceExternalId: generatedXml.sourceExternalId,
      sourceType: this.sourceTypeByEvent(eventType),
      unitName: this.extractUnitName(input),
      occurrenceDate: generatedXml.occurrenceDate,
      createdAt: now,
      updatedAt: now,
      status: 'PENDING',
      payload: this.asRecord(input),
      layoutVersion: generatedXml.layoutVersion,
      mode: runtimeConfig.mode,
      officialEnvironment: runtimeConfig.mode === 'official' ? runtimeConfig.officialEnvironment : undefined,
      signatureStrategy: runtimeConfig.signatureStrategy,
      signaturePending: true,
      employerSnapshot: this.extractEmployer(input),
      workerSnapshot: this.extractWorker(input),
      rectifiesEventId: options.rectifiesEventId,
      simulationResult: this.extractSimulationResult(input),
    };

    database.events.push(event);
    this.addHistory(database, event.id, event.status, 'CREATED', options.actor, 'Evento registrado no motor standalone.');
    this.updateEventStatus(database, event, 'VALIDATING', 'VALIDATION_STARTED', 'pipeline', 'Validacao estrutural iniciada.');

    const validationResult = await this.xmlValidator.validate(generatedXml.xml, eventType);
    if (!validationResult.valid) {
      event.technicalMessage = validationResult.errors.join(' ');
      event.simplifiedMessage = validationResult.simplifiedMessage;
      event.errorMessage = validationResult.technicalMessage;
      this.appendVersion(database, event.id, this.asRecord(input), generatedXml, {
        technicalMessage: validationResult.technicalMessage,
        simplifiedMessage: validationResult.simplifiedMessage,
        signatureStrategy: event.signatureStrategy,
        officialEnvironment: event.officialEnvironment,
      });
      this.updateEventStatus(database, event, 'VALIDATION_ERROR', 'VALIDATION_FAILED', 'validator', validationResult.errors.join(' '));
      return event;
    }

    const signer = this.getSigner();
    let signedXml: string;

    try {
      signedXml = await signer.sign(generatedXml.xml);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao assinar o XML.';
      event.technicalMessage = message;
      event.simplifiedMessage = 'Nao foi possivel assinar o XML do evento.';
      event.errorMessage = message;
      this.appendVersion(database, event.id, this.asRecord(input), generatedXml, {
        technicalMessage: message,
        simplifiedMessage: event.simplifiedMessage,
        signatureStrategy: event.signatureStrategy,
        officialEnvironment: event.officialEnvironment,
      });
      this.updateEventStatus(database, event, 'TRANSMISSION_ERROR', 'SIGNING_FAILED', 'signer', message);
      return event;
    }

    this.appendVersion(database, event.id, this.asRecord(input), generatedXml, {
      signedXml,
      signatureStrategy: event.signatureStrategy,
      officialEnvironment: event.officialEnvironment,
    });
    this.updateEventStatus(database, event, 'READY_TO_SEND', 'READY_TO_SEND', 'pipeline', 'Evento pronto para envio.');

    let transmissionResult;
    try {
      transmissionResult = await this.getGateway().send({
        eventId: event.id,
        eventType,
        signedXml,
        simulationResult: event.simulationResult,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao transmitir evento.';
      this.addAttempt(database, event.id, 'TRANSMISSION_ERROR', message, {
        operation: 'SEND',
        retryable: true,
      });
      event.technicalMessage = message;
      event.simplifiedMessage = 'Falha ao transmitir o evento.';
      event.errorMessage = message;
      this.updateEventStatus(database, event, 'TRANSMISSION_ERROR', 'TRANSMISSION_FAILED', 'gateway', message);
      return event;
    }

    this.addAttempt(database, event.id, transmissionResult.status, transmissionResult.technicalMessage ?? 'Tentativa registrada.', {
      operation: 'SEND',
      protocol: transmissionResult.protocol,
      requestXml: transmissionResult.requestXml,
      responseXml: transmissionResult.responseXml,
      responseCode: transmissionResult.responseCode,
      endpoint: transmissionResult.endpoint,
      officialEnvironment: transmissionResult.officialEnvironment,
      retryable: transmissionResult.retryable,
    });
    this.applyTransmissionResult(database, event, this.getLatestVersion(database, event.id)?.versionNumber ?? 1, transmissionResult, 'TRANSMISSION_FINISHED', true);

    return event;
  }

  private async createExclusionEvent(database: ESocialDatabase, originalEvent: ESocialEvent, simulationResult?: ESocialSimulationResult) {
    const runtimeConfig = getESocialRuntimeConfig();
    const exclusionSeed: ESocialEvent = {
      id: this.nextId(database, 'evt'),
      eventType: 'S-3000',
      companyExternalId: originalEvent.companyExternalId,
      workerExternalId: originalEvent.workerExternalId,
      sourceExternalId: `S3000-${originalEvent.id}`,
      sourceType: ESocialSourceType.EXCLUSION,
      unitName: originalEvent.unitName,
      occurrenceDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'PENDING',
      payload: {
        sourceExternalId: `S3000-${originalEvent.id}`,
        originalEventId: originalEvent.id,
        originalReceipt: originalEvent.receipt,
      },
      layoutVersion: 'S-1.2-mock',
      mode: runtimeConfig.mode,
      officialEnvironment: runtimeConfig.mode === 'official' ? runtimeConfig.officialEnvironment : undefined,
      signatureStrategy: runtimeConfig.signatureStrategy,
      signaturePending: true,
      employerSnapshot: originalEvent.employerSnapshot,
      workerSnapshot: originalEvent.workerSnapshot,
      exclusionOfEventId: originalEvent.id,
      simulationResult: simulationResult ?? 'SUCCESS',
      receipt: originalEvent.receipt,
    };

    database.events.push(exclusionSeed);
    this.addHistory(database, exclusionSeed.id, exclusionSeed.status, 'CREATED', 'standalone-ui', 'Evento S-3000 criado para exclusao.');

    const generatedXml = await this.s3000XmlGenerator.generate(exclusionSeed);
    const validationResult = await this.xmlValidator.validate(generatedXml.xml, 'S-3000');
    if (!validationResult.valid) {
      exclusionSeed.technicalMessage = validationResult.errors.join(' ');
      exclusionSeed.simplifiedMessage = validationResult.simplifiedMessage;
      this.appendVersion(database, exclusionSeed.id, exclusionSeed.payload, generatedXml, {
        technicalMessage: validationResult.technicalMessage,
        simplifiedMessage: validationResult.simplifiedMessage,
        signatureStrategy: exclusionSeed.signatureStrategy,
        officialEnvironment: exclusionSeed.officialEnvironment,
      });
      this.updateEventStatus(database, exclusionSeed, 'VALIDATION_ERROR', 'VALIDATION_FAILED', 'validator', validationResult.errors.join(' '));
      return exclusionSeed;
    }

    const signedXml = await this.getSigner().sign(generatedXml.xml);
    this.appendVersion(database, exclusionSeed.id, exclusionSeed.payload, generatedXml, {
      signedXml,
      signatureStrategy: exclusionSeed.signatureStrategy,
      officialEnvironment: exclusionSeed.officialEnvironment,
    });
    const transmissionResult = await this.getGateway().send({
      eventId: exclusionSeed.id,
      eventType: 'S-3000',
      signedXml,
      simulationResult,
    });

    this.addAttempt(database, exclusionSeed.id, transmissionResult.status, transmissionResult.technicalMessage ?? 'Tentativa S-3000 registrada.', {
      operation: 'SEND',
      protocol: transmissionResult.protocol,
      requestXml: transmissionResult.requestXml,
      responseXml: transmissionResult.responseXml,
      responseCode: transmissionResult.responseCode,
      endpoint: transmissionResult.endpoint,
      officialEnvironment: transmissionResult.officialEnvironment,
      retryable: transmissionResult.retryable,
    });
    this.applyTransmissionResult(database, exclusionSeed, this.getLatestVersion(database, exclusionSeed.id)?.versionNumber ?? 1, transmissionResult, 'DELETE_SENT', true);
    return exclusionSeed;
  }

  private async generateXml<T extends object>(eventType: SupportedManualEventType, input: T): Promise<GeneratedESocialXml> {
    switch (eventType) {
      case 'S-2210':
        return this.s2210XmlGenerator.generate(input as unknown as CreateS2210InputDto);
      case 'S-2220':
        return this.s2220XmlGenerator.generate(input as unknown as CreateS2220InputDto);
      case 'S-2230':
        return this.s2230XmlGenerator.generate(input as unknown as CreateS2230InputDto);
      case 'S-2240':
        return this.s2240XmlGenerator.generate(input as unknown as CreateS2240InputDto);
    }
  }

  private async validatePayloadForEventType(eventType: SupportedManualEventType, payload: Record<string, unknown>) {
    const dtoClass = this.dtoClassByEventType(eventType);
    const instance = plainToInstance(dtoClass, payload);
    const errors = await validate(instance as object, { whitelist: true, forbidNonWhitelisted: false });

    if (errors.length > 0) {
      const message = errors
        .flatMap((error) => Object.values(error.constraints ?? {}))
        .join(' ');
      throw new BadRequestException(message || 'Payload de retificacao invalido.');
    }

    return instance as Record<string, unknown>;
  }

  private dtoClassByEventType(eventType: SupportedManualEventType): DtoClass<unknown> {
    switch (eventType) {
      case 'S-2210':
        return CreateS2210InputDto;
      case 'S-2220':
        return CreateS2220InputDto;
      case 'S-2230':
        return CreateS2230InputDto;
      case 'S-2240':
        return CreateS2240InputDto;
    }
  }

  private getGateway() {
    return getESocialRuntimeConfig().mode === 'official' ? this.governmentGateway : this.mockGateway;
  }

  private getSigner() {
    return getESocialRuntimeConfig().mode === 'official' ? this.certificateSigner : this.mockSigner;
  }

  private filterEvents(database: ESocialDatabase, query: Partial<GroupedEventsQueryDto & ListEventsQueryDto & DashboardQueryDto>) {
    return database.events.filter((event) => {
      if (query.eventType && event.eventType !== query.eventType) {
        return false;
      }

      if (query.status && event.status !== query.status) {
        return false;
      }

      if (!query.status && query.statusBucket && !ACTIVE_STATUS_BUCKETS[query.statusBucket as StatusBucketKey].has(event.status)) {
        return false;
      }

      if (!query.status && ['CANCELLED'].includes(event.status)) {
        return false;
      }

      if (query.companyExternalId && event.companyExternalId !== query.companyExternalId) {
        return false;
      }

      if (query.startDate && event.occurrenceDate < query.startDate) {
        return false;
      }

      if (query.endDate && event.occurrenceDate > query.endDate) {
        return false;
      }

      return true;
    });
  }

  private countByBucket(events: ESocialEvent[], bucket: keyof typeof ACTIVE_STATUS_BUCKETS) {
    return events.filter((event) => ACTIVE_STATUS_BUCKETS[bucket].has(event.status)).length;
  }

  private async toListItem(event: ESocialEvent, database: ESocialDatabase): Promise<ESocialEventListItem> {
    const company = database.companies.find((item) => item.externalId === event.companyExternalId)
      ?? await this.companyProvider.findByExternalId(event.companyExternalId);
    const worker = event.workerExternalId
      ? database.workers.find((item) => item.externalId === event.workerExternalId)
        ?? await this.workerProvider.findByExternalId(event.workerExternalId)
      : null;

    return {
      id: event.id,
      eventType: event.eventType,
      companyExternalId: event.companyExternalId,
      companyName: company?.name ?? event.employerSnapshot.legalName ?? 'Empresa nao encontrada',
      workerExternalId: event.workerExternalId,
      workerName: worker?.name ?? event.workerSnapshot?.name,
      unitName: event.unitName ?? worker?.unitName,
      sourceType: event.sourceType,
      sourceExternalId: event.sourceExternalId,
      occurrenceDate: event.occurrenceDate,
      createdAt: event.createdAt,
      status: event.status,
      protocol: event.protocol,
      receipt: event.receipt,
      signaturePending: event.signaturePending,
      availableActions: this.resolveAvailableActions(event.status, event.eventType),
      technicalMessage: event.technicalMessage,
      simplifiedMessage: event.simplifiedMessage,
    };
  }

  private resolveAvailableActions(status: ESocialEventStatus, eventType: ESocialEventType): ESocialAction[] {
    if (eventType === 'S-3000') {
      return ['VIEW_XML'];
    }

    switch (status) {
      case 'COMPLETED':
        return ['VIEW_XML', 'RECTIFY', 'DELETE_S3000'];
      case 'TRANSMISSION_ERROR':
      case 'PROCESSING':
        return ['VIEW_XML', 'RETRY'];
      case 'REJECTED':
      case 'VALIDATION_ERROR':
        return ['VIEW_XML', 'RECTIFY'];
      case 'EXCLUDED':
      case 'EXCLUSION_PENDING':
      case 'RECTIFICATION_PENDING':
      default:
        return ['VIEW_XML'];
    }
  }

  private addHistory(database: ESocialDatabase, eventId: string, status: ESocialEventStatus, action: string, actor: string, message: string) {
    const history: ESocialEventHistory = {
      id: this.nextId(database, 'hist'),
      eventId,
      status,
      action,
      actor,
      message,
      createdAt: new Date().toISOString(),
    };

    database.histories.push(history);
  }

  private addAttempt(
    database: ESocialDatabase,
    eventId: string,
    resultStatus: ESocialEventStatus,
    message: string,
    metadata?: {
      operation: 'SEND' | 'CHECK_PROCESSING';
      protocol?: string;
      requestXml?: string;
      responseXml?: string;
      responseCode?: string;
      endpoint?: string;
      officialEnvironment?: ESocialEvent['officialEnvironment'];
      retryable?: boolean;
    },
  ) {
    const attempt: ESocialTransmissionAttempt = {
      id: this.nextId(database, 'try'),
      eventId,
      operation: metadata?.operation ?? 'SEND',
      resultStatus,
      message,
      attemptedAt: new Date().toISOString(),
      protocol: metadata?.protocol,
      requestXml: metadata?.requestXml,
      responseXml: metadata?.responseXml,
      responseCode: metadata?.responseCode,
      endpoint: metadata?.endpoint,
      officialEnvironment: metadata?.officialEnvironment,
      retryable: metadata?.retryable ?? false,
    };

    database.attempts.push(attempt);
  }

  private appendVersion(
    database: ESocialDatabase,
    eventId: string,
    payloadSnapshot: Record<string, unknown>,
    generatedXml: GeneratedESocialXml,
    metadata?: {
      signedXml?: string;
      requestXml?: string;
      responseXml?: string;
      signatureStrategy?: ESocialEvent['signatureStrategy'];
      officialEnvironment?: ESocialEvent['officialEnvironment'];
      technicalMessage?: string;
      simplifiedMessage?: string;
    },
  ) {
    const currentCount = database.versions.filter((version) => version.eventId === eventId).length;
    database.versions.push({
      id: this.nextId(database, 'ver'),
      eventId,
      versionNumber: currentCount + 1,
      payloadSnapshot,
      xml: generatedXml.xml,
      signedXml: metadata?.signedXml,
      requestXml: metadata?.requestXml,
      responseXml: metadata?.responseXml,
      signatureStrategy: metadata?.signatureStrategy,
      officialEnvironment: metadata?.officialEnvironment,
      technicalMessage: metadata?.technicalMessage,
      simplifiedMessage: metadata?.simplifiedMessage,
      layoutVersion: generatedXml.layoutVersion,
      createdAt: new Date().toISOString(),
      createdBy: 'standalone-engine',
    });
  }

  private updateEventStatus(
    database: ESocialDatabase,
    event: ESocialEvent,
    status: ESocialEventStatus,
    action: string,
    actor: string,
    message: string,
  ) {
    event.status = status;
    event.updatedAt = new Date().toISOString();
    event.signaturePending = !['COMPLETED', 'EXCLUDED', 'REJECTED', 'VALIDATION_ERROR'].includes(status);
    this.addHistory(database, event.id, status, action, actor, message);
  }

  private applyTransmissionResult(
    database: ESocialDatabase,
    event: ESocialEvent,
    versionNumber: number,
    result: {
      status: ESocialEventStatus;
      protocol?: string;
      receipt?: string;
      requestXml?: string;
      responseXml?: string;
      responseCode?: string;
      endpoint?: string;
      officialEnvironment?: ESocialEvent['officialEnvironment'];
      technicalMessage?: string;
      simplifiedMessage?: string;
      retryable?: boolean;
    },
    action: string,
    updateVersion: boolean,
  ) {
    event.protocol = result.protocol ?? event.protocol;
    event.receipt = result.receipt ?? event.receipt;
    event.transportEndpoint = result.endpoint ?? event.transportEndpoint;
    event.officialEnvironment = result.officialEnvironment ?? event.officialEnvironment;
    event.technicalMessage = result.technicalMessage;
    event.simplifiedMessage = result.simplifiedMessage;
    event.errorMessage = result.technicalMessage;
    event.responseReceivedAt = result.responseXml ? new Date().toISOString() : event.responseReceivedAt;
    this.updateEventStatus(
      database,
      event,
      result.status,
      action,
      'gateway',
      result.technicalMessage ?? `Evento atualizado para ${result.status}.`,
    );

    if (updateVersion) {
      const version = database.versions.find((item) => item.eventId === event.id && item.versionNumber === versionNumber);
      if (version) {
        version.requestXml = result.requestXml;
        version.responseXml = result.responseXml;
        version.officialEnvironment = result.officialEnvironment ?? version.officialEnvironment;
        version.technicalMessage = result.technicalMessage;
        version.simplifiedMessage = result.simplifiedMessage;
      }
    }
  }

  private async buildEventDetail(database: ESocialDatabase, event: ESocialEvent) {
    const company = await this.companyProvider.findByExternalId(event.companyExternalId);
    const worker = event.workerExternalId
      ? await this.workerProvider.findByExternalId(event.workerExternalId)
      : null;
    const versions = database.versions
      .filter((item) => item.eventId === event.id)
      .sort((left, right) => right.versionNumber - left.versionNumber);
    const latestVersion = versions[0];

    return {
      ...(await this.toListItem(event, database)),
      workerCpf: worker?.cpf ?? event.workerSnapshot?.cpf,
      workerRegistration: worker?.registration ?? event.workerSnapshot?.registrationNumber,
      roleName: worker?.roleName,
      payload: event.payload,
      employerSnapshot: event.employerSnapshot,
      workerSnapshot: event.workerSnapshot,
      errorMessage: event.errorMessage,
      history: database.histories
        .filter((item) => item.eventId === event.id)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
      attempts: database.attempts
        .filter((item) => item.eventId === event.id)
        .sort((left, right) => right.attemptedAt.localeCompare(left.attemptedAt)),
      versions,
      latestXml: latestVersion?.xml,
      latestSignedXml: latestVersion?.signedXml,
      latestReturnXml: latestVersion?.responseXml,
      latestResponseXml: latestVersion?.responseXml,
      companyName: company?.name ?? event.employerSnapshot.legalName ?? 'Empresa nao encontrada',
    };
  }

  private findEvent(database: ESocialDatabase, id: string) {
    const event = database.events.find((item) => item.id === id);
    if (!event) {
      throw new NotFoundException('Evento nao encontrado.');
    }
    return event;
  }

  private getLatestVersion(database: ESocialDatabase, eventId: string) {
    return database.versions
      .filter((item) => item.eventId === eventId)
      .sort((left, right) => right.versionNumber - left.versionNumber)[0];
  }

  private nextId(database: ESocialDatabase, prefix: 'evt' | 'hist' | 'try' | 'ver') {
    const collections = {
      evt: database.events,
      hist: database.histories,
      try: database.attempts,
      ver: database.versions,
    } as const;

    return `${prefix}-${String(collections[prefix].length + 1).padStart(4, '0')}`;
  }

  private extractEmployer<T extends object>(input: T): ESocialEmployerInput {
    return (input as { employer: ESocialEmployerInput }).employer;
  }

  private extractWorker<T extends object>(input: T): ESocialWorkerInput | undefined {
    return (input as { worker?: ESocialWorkerInput }).worker;
  }

  private extractUnitName<T extends object>(input: T) {
    const candidate = (input as { unitName?: unknown }).unitName;
    return typeof candidate === 'string' ? candidate : undefined;
  }

  private extractSimulationResult<T extends object>(input: T) {
    return (input as { simulationResult?: ESocialSimulationResult }).simulationResult;
  }

  private asRecord<T extends object>(input: T) {
    return input as Record<string, unknown>;
  }

  private sourceTypeByEvent(eventType: SupportedManualEventType) {
    switch (eventType) {
      case 'S-2210':
        return ESocialSourceType.CAT;
      case 'S-2220':
        return ESocialSourceType.OCCUPATIONAL_HEALTH;
      case 'S-2230':
        return ESocialSourceType.LEAVE;
      case 'S-2240':
        return ESocialSourceType.EXPOSURE;
    }
  }
}
