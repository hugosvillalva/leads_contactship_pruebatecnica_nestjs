import { Controller, Post, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { SyncService } from './sync.service';

@Controller('sync')
export class SyncController {
	constructor(private readonly syncService: SyncService) {}

	@Post('randomuser')
	@HttpCode(HttpStatus.OK)
	async run(
		@Query('results') results?: string,
	) {
		const count = results ? parseInt(results, 10) : 10;
		return this.syncService.syncLeads(count);
	}
}
