import { Module } from '@nestjs/common';
import { ESocialModule } from './modules/esocial/esocial.module';

@Module({
  imports: [ESocialModule],
})
export class AppModule {}
