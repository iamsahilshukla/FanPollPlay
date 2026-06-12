import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ParticipantsService } from './participants.service';
import { PicksService } from '../picks/picks.service';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('pools/:poolId/participants')
export class ParticipantsController {
  constructor(
    private readonly participants: ParticipantsService,
    private readonly picks: PicksService,
  ) {}

  @Get()
  @UseGuards(AdminJwtGuard)
  async listParticipants(@Param('poolId') poolId: string) {
    const all = await this.participants.listAll(poolId);
    return all.map(({ token: _token, ...safe }) => safe);
  }

  @Get('submission-status/:matchId')
  @UseGuards(AdminJwtGuard)
  async submissionStatus(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
  ) {
    const [participants, allPicks] = await Promise.all([
      this.participants.listAll(poolId),
      this.picks.getAllPicksForMatch(poolId, matchId),
    ]);

    return participants.map((p) => {
      const { token: _token, ...safe } = p;
      return {
        ...safe,
        hasSubmitted: p.participantId in allPicks,
        pick: allPicks[p.participantId] ?? null,
      };
    });
  }
}
