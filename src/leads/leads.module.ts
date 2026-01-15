import { Module } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { LeadsController } from './leads.controller';
import { LeadsRepository } from './leads.repository';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from 'src/common/redis.service';
import { AiService } from '../ai/ai.service';

@Module({
  controllers: [LeadsController],
  providers: [LeadsService, LeadsRepository, PrismaService, RedisService, AiService],
  exports: [LeadsService, LeadsRepository],
})
export class LeadsModule {}
