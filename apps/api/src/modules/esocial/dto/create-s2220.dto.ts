import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { BaseCreateEventDto, ExamPerformedDto } from './create-event-common.dto';

/**
 * INTEGRATION POINT - NEWPREV / ATENDIMENTO
 *
 * No sistema oficial, acionar este fluxo apos a conclusao
 * do atendimento ocupacional e consolidacao dos exames.
 *
 * Dados esperados:
 * - colaborador e vinculo
 * - tipo de exame
 * - data do ASO
 * - medico examinador
 * - procedimentos realizados
 *
 * Nao importar o modulo de atendimento neste projeto.
 */
export class CreateS2220InputDto extends BaseCreateEventDto {
  @IsString()
  @IsNotEmpty()
  registrationNumber!: string;

  @IsString()
  @IsNotEmpty()
  occupationalExamType!: string;

  @IsString()
  @IsNotEmpty()
  asoDate!: string;

  @IsString()
  @IsNotEmpty()
  doctorName!: string;

  @IsString()
  @IsNotEmpty()
  doctorCrm!: string;

  @IsString()
  @IsNotEmpty()
  doctorState!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamPerformedDto)
  exams!: ExamPerformedDto[];

  @IsOptional()
  @IsString()
  observations?: string;
}
