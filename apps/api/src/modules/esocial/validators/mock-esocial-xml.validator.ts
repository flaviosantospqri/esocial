import { Injectable } from '@nestjs/common';
import { ESocialEventType, ESocialXmlValidator, XmlValidationResult } from '../contracts/esocial.types';

const ROOT_ELEMENTS: Record<ESocialEventType, string> = {
  'S-2210': 'evtCAT',
  'S-2220': 'evtMonit',
  'S-2230': 'evtAfastTemp',
  'S-2240': 'evtExpRisco',
  'S-3000': 'evtExclusao',
};

/**
 * INTEGRATION POINT - ESOCIAL XSD
 *
 * Substituir a validacao estrutural simplificada pela validacao
 * contra o XSD oficial correspondente a versao do leiaute.
 *
 * Manter a interface ESocialXmlValidator.
 */
@Injectable()
export class MockESocialXmlValidator implements ESocialXmlValidator {
  async validate(xml: string, eventType: ESocialEventType): Promise<XmlValidationResult> {
    const expectedRoot = ROOT_ELEMENTS[eventType];
    const errors: string[] = [];

    if (!xml.trim().startsWith('<?xml')) {
      errors.push('O XML precisa iniciar com declaracao XML.');
    }

    if (!xml.includes('<eSocial>') || !xml.includes('</eSocial>')) {
      errors.push('Elemento raiz eSocial nao encontrado.');
    }

    if (!xml.includes(`<${expectedRoot}>`) || !xml.includes(`</${expectedRoot}>`)) {
      errors.push(`Elemento principal ${expectedRoot} nao encontrado.`);
    }

    if (!xml.includes('ideEmpregador')) {
      errors.push('Identificacao do empregador nao encontrada no XML.');
    }

    return {
      valid: errors.length === 0,
      technicalMessage: errors.length ? 'Falha na validacao estrutural simplificada do XML.' : 'XML validado em modo simplificado.',
      simplifiedMessage: errors.length ? 'O XML gerado nao passou na validacao estrutural.' : 'XML validado com sucesso.',
      errors,
    };
  }
}
