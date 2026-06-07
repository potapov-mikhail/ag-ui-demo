import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { LlmModule } from '../llm/llm.module';
import { ToolsModule } from '../tools/tools.module';
import { InterruptService } from '../interrupt/interrupt.service';

@Module({
  imports: [LlmModule, ToolsModule],
  controllers: [AgentController],
  providers: [AgentService, InterruptService],
})
export class AgentModule {}
