import { Injectable } from '@nestjs/common';
import { GeneratedESocialXml, ESocialXmlGenerator } from '../contracts/esocial.types';
import { CreateS2210InputDto } from '../dto/create-s2210.dto';

@Injectable()
export class S2210XmlGenerator implements ESocialXmlGenerator<CreateS2210InputDto> {
  async generate(input: CreateS2210InputDto): Promise<GeneratedESocialXml> {
    return {
      eventType: 'S-2210',
      layoutVersion: 'S-1.2-mock',
      rootElement: 'evtCAT',
      occurrenceDate: input.accidentDate,
      sourceExternalId: input.sourceExternalId,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtCAT>
    <ideEmpregador tpInsc="${input.employer.registrationType}" nrInsc="${input.employer.registrationNumber}" />
    <ideVinculo cpfTrab="${input.worker.cpf}" matricula="${input.registrationNumber}" />
    <cat tipo="${input.catType}" inicial="${input.isInitialCat}" reabertura="${input.isReopening}" obito="${input.hasDeath}" />
    <acidente data="${input.accidentDate}" hora="${input.accidentTime}" tipo="${input.accidentType}">
      <local>${input.accidentLocation}</local>
      <agente>${input.causingAgent}</agente>
      <parteAtingida>${input.injuredBodyPart}</parteAtingida>
    </acidente>
    <atestado data="${input.medicalCertificate.certificateDate ?? ''}" diasAfastamento="${input.medicalCertificate.awayDays ?? ''}" />
    <medico nome="${input.doctor.name}" registro="${input.doctor.registrationNumber}" uf="${input.doctor.state ?? ''}" />
    <observacoes>${input.observations ?? ''}</observacoes>
  </evtCAT>
</eSocial>`,
    };
  }
}
