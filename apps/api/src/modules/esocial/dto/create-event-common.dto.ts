import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ESocialSimulationResult } from '../contracts/esocial.types';

const SIMULATION_RESULTS: ESocialSimulationResult[] = [
  'SUCCESS',
  'PROCESSING',
  'REJECTION',
  'TIMEOUT',
  'VALIDATION_ERROR',
  'TRANSMISSION_ERROR',
];

export class EmployerInputDto {
  @IsString()
  @IsNotEmpty()
  externalId!: string;

  @IsString()
  @IsNotEmpty()
  registrationType!: string;

  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsOptional()
  @IsString()
  legalName?: string;
}

export class WorkerInputDto {
  @IsString()
  @IsNotEmpty()
  externalId!: string;

  @IsString()
  @IsNotEmpty()
  cpf!: string;

  @IsOptional()
  @IsString()
  registrationNumber?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  birthDate?: string;
}

export class ResponsibleDoctorDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsOptional()
  @IsString()
  state?: string;
}

export class MedicalCertificateDto {
  @IsOptional()
  @IsString()
  certificateDate?: string;

  @IsOptional()
  @IsString()
  awayDays?: string;
}

export class BaseCreateEventDto {
  @ValidateNested()
  @Type(() => EmployerInputDto)
  employer!: EmployerInputDto;

  @ValidateNested()
  @Type(() => WorkerInputDto)
  worker!: WorkerInputDto;

  @IsString()
  @IsNotEmpty()
  sourceExternalId!: string;

  @IsOptional()
  @IsString()
  unitName?: string;

  @IsOptional()
  @IsIn(SIMULATION_RESULTS)
  simulationResult?: ESocialSimulationResult;
}

export class ExamPerformedDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  procedureDate!: string;

  @IsOptional()
  @IsString()
  result?: string;
}

export class RiskFactorDto {
  @IsString()
  @IsNotEmpty()
  agentName!: string;

  @IsOptional()
  @IsString()
  agentType?: string;

  @IsOptional()
  @IsString()
  intensity?: string;

  @IsOptional()
  @IsString()
  concentration?: string;

  @IsOptional()
  @IsString()
  measurementTechnique?: string;

  @IsOptional()
  @IsString()
  epc?: string;

  @IsOptional()
  @IsString()
  epi?: string;

  @IsOptional()
  @IsString()
  responsibleName?: string;
}

export class EstablishmentInputDto {
  @IsString()
  @IsNotEmpty()
  registrationType!: string;

  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;
}
