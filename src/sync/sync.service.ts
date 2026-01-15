import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectQueue } from '@nestjs/bull';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Queue } from 'bull';
import { firstValueFrom } from 'rxjs';
import { LeadsRepository } from '../leads/leads.repository';
import { RandomUserResponse } from './dto/randomuser-response.dto';
import { CreateLeadDto } from '../leads/dto/create-lead.dto';

@Injectable()
export class SyncService {
    private readonly logger = new Logger(SyncService.name);
    private readonly RANDOM_USER_API = 'https://randomuser.me/api/';


    constructor(
        private readonly httpService: HttpService,
        private readonly leadsRepository: LeadsRepository,
        @InjectQueue('lead-summary') private readonly leadSummaryQueue: Queue,
    ) {}

    async syncLeads(results: number = 10): Promise<{ total: number; created: number; duplicates: number; queuedForSummarization: number }> {
        this.logger.log('iniciando sincronización de leads');

        let url = `${this.RANDOM_USER_API}?results=${results}&nat=us,ca,gb,au,arg`;
        
        // Hacemos la solicitud a la API externa
        const response$ = await firstValueFrom(this.httpService.get<RandomUserResponse>(url));


        //Obtenemos los datos
        const randomuser = response$.data.results;

        this.logger.log(`Obtenidos ${randomuser.length} leads de la API externa`);

        //comenzamos a proccesar los datos

        let createdCount = 0;
        let skippedCount = 0;
        let queueCount = 0;

        for (const user of randomuser) {

            //Verificamos si el lead ya existe por email
            const existatingLead = await this.leadsRepository.findByEmail(user.email);

            //Si existe, lo saltamos
            if (existatingLead) {
                this.logger.warn(`Lead con email ${user.email} ya existe, se omite.`);
                skippedCount++;
                continue;
            }

            //Creamos el nuevo Lead
            const createLeadDto: CreateLeadDto & { source: string } = {
                email : user.email,
                firstName : user.name.first,
                lastName : user.name.last,
                gender : user.gender,
                phone : user.phone,
                city : user.location.city,
                country : user.location.country,
                picture : user.picture.large,
                source: 'randomuser.me',
            };


            //Creamos el lead en la base de datos
            const newLead =  await this.leadsRepository.create( createLeadDto );
            createdCount++;

            // Encolamos tarea de resumen en Bull
            await this.leadSummaryQueue.add(
                'summarize-lead',
                { leadId: newLead.id },
                {
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 2000 },
                },
            );
            queueCount++;

            this.logger.log(`Lead creado y encolado: ${newLead.email} (${newLead.id})`);
        }

        return {
            total: randomuser.length,
            created: createdCount,
            duplicates: skippedCount,
            queuedForSummarization: queueCount,
        };
    }

    // Job automático cada 2 horas
    @Cron(CronExpression.EVERY_2_HOURS)
    async syncLeadsCron() {
        this.logger.log('Cron: iniciando sincronización automática');
        await this.syncLeads(10);
    }
}
