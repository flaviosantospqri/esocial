import { Injectable } from '@nestjs/common';
import { ESocialXmlSigner } from '../contracts/esocial.types';

@Injectable()
export class MockESocialXmlSigner implements ESocialXmlSigner {
  async sign(xml: string): Promise<string> {
    return `${xml}\n<!-- MOCK_SIGNATURE: standalone-esocial -->`;
  }
}
