import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { MatchesService } from './matches.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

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
  upsertMatch(@Param('matchId') matchId: string, @Body() dto: UpsertMatchDto) {
    return this.matches.upsertMatch(matchId, dto);
  }
}
