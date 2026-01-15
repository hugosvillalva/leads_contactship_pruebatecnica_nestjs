import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { LeadsService } from '../leads/leads.service';

@Processor('lead-summary')
export class LeadSummaryProcessor {
  private readonly logger = new Logger(LeadSummaryProcessor.name);

  constructor(private readonly leadsService: LeadsService) {}

  @Process('summarize-lead')
  async handleSummarize(job: Job<{ leadId: string }>) {
    const { leadId } = job.data;
    this.logger.log(`Procesando resumen para lead ${leadId}`);
    await this.leadsService.summarizeWithAi(leadId);
    this.logger.log(`Resumen completado para lead ${leadId}`);
    return true;
  }
}
