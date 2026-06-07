import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { AgentModule } from './agent/agent.module';
import { LlmModule } from './llm/llm.module';
import { ToolsModule } from './tools/tools.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    LlmModule,
    ToolsModule,
    AgentModule,
  ],
})
export class AppModule {}
