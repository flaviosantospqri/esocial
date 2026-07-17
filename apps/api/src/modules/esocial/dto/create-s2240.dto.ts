import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { BaseCreateEventDto, EstablishmentInputDto, RiskFactorDto } from './create-event-common.dto';

/**
 * INTEGRATION POINT - NEWPREV / SST
 *
 * No sistema oficial, consolidar os dados provenientes de:
 * - colaborador
 * - unidade
 * - cargo
 * - GHE
 * - riscos
 * - agentes nocivos
 * - EPI e EPC
 * - responsavel ambiental
 *
 * Este modulo nao deve conhecer as tabelas reais dessas entidades.
 */
export class CreateS2240InputDto extends BaseCreateEventDto {
  @ValidateNested()
  @Type(() => EstablishmentInputDto)
  establishment!: EstablishmentInputDto;

  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsString()
  @IsNotEmpty()
  roleName!: string;

  @IsString()
  @IsNotEmpty()
  environmentName!: string;

  @IsString()
  @IsNotEmpty()
  gheCode!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RiskFactorDto)
  risks!: RiskFactorDto[];

  @IsString()
  @IsNotEmpty()
  conditionStartDate!: string;

  @IsOptional()
  @IsString()
  conditionEndDate?: string;

  @IsOptional()
  @IsString()
  observations?: string;
}
