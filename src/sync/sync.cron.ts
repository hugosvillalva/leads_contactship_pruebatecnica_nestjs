import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SyncService {
  syncLeads: any;

  @Cron(CronExpression.EVERY_2_HOURS)
  async syncCronJob() {
    await this.syncLeads(10);
  }
}