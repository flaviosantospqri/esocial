import { IsBoolean, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { BaseCreateEventDto, MedicalCertificateDto, ResponsibleDoctorDto } from './create-event-common.dto';

/**
 * INTEGRATION POINT - NEWPREV / CAT
 *
 * No sistema oficial, este DTO devera ser montado a partir da CAT
 * concluida e do vinculo atual do colaborador.
 *
 * Nao consultar a tabela de CAT dentro deste modulo.
 * A aplicacao chamadora e responsavel por fornecer os dados consolidados.
 */
export class CreateS2210InputDto extends BaseCreateEventDto {
  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsString()
  @IsNotEmpty()
  catType!: string;

  @IsBoolean()
  isInitialCat!: boolean;

  @IsBoolean()
  isReopening!: boolean;

  @IsBoolean()
  hasDeath!: boolean;

  @IsString()
  @IsNotEmpty()
  accidentType!: string;

  @IsString()
  @IsNotEmpty()
  accidentDate!: string;

  @IsString()
  @IsNotEmpty()
  accidentTime!: string;

  @IsString()
  @IsNotEmpty()
  accidentLocation!: string;

  @IsString()
  @IsNotEmpty()
  causingAgent!: string;

  @IsString()
  @IsNotEmpty()
  injuredBodyPart!: string;

  @ValidateNested()
  @Type(() => MedicalCertificateDto)
  medicalCertificate!: MedicalCertificateDto;

  @ValidateNested()
  @Type(() => ResponsibleDoctorDto)
  doctor!: ResponsibleDoctorDto;

  @IsOptional()
  @IsString()
  observations?: string;
}
