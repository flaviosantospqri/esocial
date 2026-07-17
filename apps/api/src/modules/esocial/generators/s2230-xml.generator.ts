import { Injectable } from '@nestjs/common';
import { GeneratedESocialXml, ESocialXmlGenerator } from '../contracts/esocial.types';
import { CreateS2230InputDto } from '../dto/create-s2230.dto';

@Injectable()
export class S2230XmlGenerator implements ESocialXmlGenerator<CreateS2230InputDto> {
  async generate(input: CreateS2230InputDto): Promise<GeneratedESocialXml> {
    return {
      eventType: 'S-2230',
      layoutVersion: 'S-1.2-mock',
      rootElement: 'evtAfastTemp',
      occurrenceDate: input.startDate,
      sourceExternalId: input.sourceExternalId,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtAfastTemp>
    <ideEmpregador tpInsc="${input.employer.registrationType}" nrInsc="${input.employer.registrationNumber}" />
    <ideVinculo cpfTrab="${input.worker.cpf}" matricula="${input.registrationNumber}" />
    <afastamento motivo="${input.leaveReason}" inicio="${input.startDate}" fim="${input.endDate ?? ''}" retorno="${input.returnDate ?? ''}" acidente="${input.relatedAccident}" />
    <observacoes>${input.observations ?? ''}</observacoes>
  </evtAfastTemp>
</eSocial>`,
    };
  }
}
