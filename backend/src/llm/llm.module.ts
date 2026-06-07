import { Module } from '@nestjs/common';
import { LmStudioService } from './lmstudio.service';

@Module({
  providers: [LmStudioService],
  exports: [LmStudioService],
})
export class LlmModule {}
