import { Module } from '@nestjs/common';
import { ApiKeysModule } from '../api-keys/api-keys.module';
import { LlmModule } from '../llm/llm.module';
import { SandboxController } from './sandbox.controller';
import { SandboxService } from './sandbox.service';
@Module({ imports: [ApiKeysModule, LlmModule], controllers: [SandboxController], providers: [SandboxService] })
export class SandboxModule {}
