import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { MatchesService } from './matches.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';
import { SyncService } from '../sync/sync.service';

@Controller('matches')
export class MatchesController {
  constructor(
    private readonly matches: MatchesService,
    private readonly sync: SyncService,
  ) {}

  @Get()
  listMatches() {
    return this.matches.listMatches();
  }

  @Get(':matchId')
  getMatch(@Param('matchId') matchId: string) {
    return this.matches.getMatch(matchId);
  }

  @Put(':matchId')
  @UseGuards(AdminJwtGuard)
  async upsertMatch(@Param('matchId') matchId: string, @Body() dto: UpsertMatchDto) {
    const result = await this.matches.upsertMatch(matchId, dto);
    // Fire-and-forget: enrich H2H + form when seeding a new PRE match with an external ID
    if (dto.externalId && dto.status === 'PRE') {
      this.sync.enrichMatchContext(matchId, dto.externalId).catch(() => null);
    }
    return result;
  }
}
