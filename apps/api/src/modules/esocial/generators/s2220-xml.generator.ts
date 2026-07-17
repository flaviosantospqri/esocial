import { Injectable } from '@nestjs/common';
import { GeneratedESocialXml, ESocialXmlGenerator } from '../contracts/esocial.types';
import { CreateS2220InputDto } from '../dto/create-s2220.dto';

@Injectable()
export class S2220XmlGenerator implements ESocialXmlGenerator<CreateS2220InputDto> {
  async generate(input: CreateS2220InputDto): Promise<GeneratedESocialXml> {
    const exams = input.exams
      .map((exam) => `<procedimento data="${exam.procedureDate}" resultado="${exam.result ?? ''}">${exam.name}</procedimento>`)
      .join('');

    return {
      eventType: 'S-2220',
      layoutVersion: 'S-1.2-mock',
      rootElement: 'evtMonit',
      occurrenceDate: input.asoDate,
      sourceExternalId: input.sourceExternalId,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtMonit>
    <ideEmpregador tpInsc="${input.employer.registrationType}" nrInsc="${input.employer.registrationNumber}" />
    <ideVinculo cpfTrab="${input.worker.cpf}" matricula="${input.registrationNumber}" />
    <aso tipo="${input.occupationalExamType}" data="${input.asoDate}" />
    <medico nome="${input.doctorName}" crm="${input.doctorCrm}" uf="${input.doctorState}" />
    <procedimentos>${exams}</procedimentos>
    <observacoes>${input.observations ?? ''}</observacoes>
  </evtMonit>
</eSocial>`,
    };
  }
}
