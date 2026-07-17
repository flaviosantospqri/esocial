import { Injectable } from '@nestjs/common';
import { DOMParser, type Element, XMLSerializer } from '@xmldom/xmldom';
import { SignedXml } from 'xml-crypto';
import { ESocialXmlSigner } from '../contracts/esocial.types';
import { SignatureProviderSelector } from '../integration/signature-providers/signature-provider.selector';

/**
 * INTEGRATION POINT - CERTIFICADO DIGITAL
 *
 * Implementar assinatura XML conforme o padrao exigido pelo eSocial.
 *
 * O certificado devera ser obtido da gestao segura da NewPrev.
 * Nunca enviar certificado, senha ou chave privada para o frontend.
 */
@Injectable()
export class CertificateESocialXmlSigner implements ESocialXmlSigner {
  constructor(private readonly signatureProviderSelector: SignatureProviderSelector) {}

  async sign(xml: string): Promise<string> {
    const provider = this.signatureProviderSelector.getActiveProvider();
    const credentials = await provider.getSigningCredentials();
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    const root = document.documentElement;
    if (!root) {
      throw new Error('Nao foi possivel interpretar o XML do evento para assinatura.');
    }

    const eventElement = Array.from(root.childNodes).find((node) => node.nodeType === 1) as Element | undefined;

    if (!eventElement) {
      throw new Error('Nao foi possivel localizar o elemento principal do evento para assinatura XML.');
    }

    const eventId = eventElement.getAttribute('Id') || `ID${Date.now()}`;
    if (!eventElement.getAttribute('Id')) {
      eventElement.setAttribute('Id', eventId);
    }

    const signedXml = new SignedXml({
      privateKey: credentials.privateKeyPem,
      publicCert: credentials.certificatePem,
      getKeyInfoContent: () => {
        const sanitizedCertificate = credentials.certificatePem
          .replace('-----BEGIN CERTIFICATE-----', '')
          .replace('-----END CERTIFICATE-----', '')
          .replace(/\r?\n/g, '');

        return `<X509Data><X509Certificate>${sanitizedCertificate}</X509Certificate></X509Data>`;
      },
    });

    signedXml.canonicalizationAlgorithm = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
    signedXml.signatureAlgorithm = 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256';
    signedXml.addReference({
      xpath: `//*[@Id='${eventId}']`,
      transforms: [
        'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
        'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
      ],
      digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
    });
    const normalizedXml = new XMLSerializer().serializeToString(document);
    signedXml.computeSignature(normalizedXml, {
      location: {
        reference: `//*[local-name()='${eventElement.nodeName}']`,
        action: 'append',
      },
    });

    return signedXml.getSignedXml();
  }
}
