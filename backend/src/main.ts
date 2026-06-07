import { NestFactory } from '@nestjs/core';
import { json } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  // Allow base64 image uploads (multimodality demo) in the RunAgentInput body.
  app.use(json({ limit: '25mb' }));
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
