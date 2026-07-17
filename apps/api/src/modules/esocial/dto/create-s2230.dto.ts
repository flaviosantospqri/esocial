import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { BaseCreateEventDto } from './create-event-common.dto';

/**
 * INTEGRATION POINT - NEWPREV / AFASTAMENTO
 *
 * No sistema oficial, montar este DTO a partir do registro
 * de afastamento ou retorno do colaborador.
 *
 * Este modulo nao deve consultar diretamente afastamentos.
 */
export class CreateS2230InputDto extends BaseCreateEventDto {
  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsString()
  @IsNotEmpty()
  leaveReason!: string;

  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  returnDate?: string;

  @IsBoolean()
  relatedAccident!: boolean;

  @IsOptional()
  @IsString()
  observations?: string;
}
