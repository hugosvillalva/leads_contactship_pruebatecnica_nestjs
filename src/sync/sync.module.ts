import { Module } from '@nestjs/common';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { LeadsModule } from '../leads/leads.module';
import { BullModule } from '@nestjs/bull';
import  { HttpModule } from '@nestjs/axios';
import { LeadSummaryProcessor } from './lead-summary.processor';

@Module({
  imports: [
    LeadsModule,
    BullModule.registerQueue({
      name: 'lead-summary',
    }),
    HttpModule,
  ],
  providers: [SyncService, LeadSummaryProcessor],
  controllers: [SyncController]
})
export class SyncModule {}
