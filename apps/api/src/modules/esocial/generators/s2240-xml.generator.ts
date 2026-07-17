import { Injectable } from '@nestjs/common';
import { GeneratedESocialXml, ESocialXmlGenerator } from '../contracts/esocial.types';
import { CreateS2240InputDto } from '../dto/create-s2240.dto';

@Injectable()
export class S2240XmlGenerator implements ESocialXmlGenerator<CreateS2240InputDto> {
  async generate(input: CreateS2240InputDto): Promise<GeneratedESocialXml> {
    const risks = input.risks
      .map((risk) => `<fator nome="${risk.agentName}" tipo="${risk.agentType ?? ''}" intensidade="${risk.intensity ?? ''}" concentracao="${risk.concentration ?? ''}" tecnica="${risk.measurementTechnique ?? ''}" epc="${risk.epc ?? ''}" epi="${risk.epi ?? ''}" responsavel="${risk.responsibleName ?? ''}" />`)
      .join('');

    return {
      eventType: 'S-2240',
      layoutVersion: 'S-1.2-mock',
      rootElement: 'evtExpRisco',
      occurrenceDate: input.conditionStartDate,
      sourceExternalId: input.sourceExternalId,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial>
  <evtExpRisco>
    <ideEmpregador tpInsc="${input.employer.registrationType}" nrInsc="${input.employer.registrationNumber}" />
    <estabelecimento tpInsc="${input.establishment.registrationType}" nrInsc="${input.establishment.registrationNumber}" />
    <ideVinculo cpfTrab="${input.worker.cpf}" matricula="${input.registrationNumber}" />
    <ambiente nome="${input.environmentName}" cargo="${input.roleName}" ghe="${input.gheCode}" inicio="${input.conditionStartDate}" fim="${input.conditionEndDate ?? ''}" />
    <fatores>${risks}</fatores>
    <observacoes>${input.observations ?? ''}</observacoes>
  </evtExpRisco>
</eSocial>`,
    };
  }
}
