import { Injectable } from '@nestjs/common';
import { ESocialEvent, GeneratedESocialXml, ESocialXmlGenerator } from '../contracts/esocial.types';

@Injectable()
export class S3000XmlGenerator implements ESocialXmlGenerator<ESocialEvent> {
  async generate(input: ESocialEvent): Promise<GeneratedESocialXml> {
    return {
      eventType: 'S-3000',
      layoutVersion: 'S-1.2-mock',
      rootElement: 'evtExclusao',
      occurrenceDate: input.occurrenceDate,
      sourceExternalId: input.sourceExternalId,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtExclusao>
    <ideEmpregador tpInsc="${input.employerSnapshot.registrationType}" nrInsc="${input.employerSnapshot.registrationNumber}" />
    <ideExclusao idEvento="${input.exclusionOfEventId ?? ''}" recibo="${input.receipt ?? ''}" />
  </evtExclusao>
</eSocial>`,
    };
  }
}
