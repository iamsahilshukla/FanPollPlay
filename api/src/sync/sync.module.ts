import { Module, forwardRef } from '@nestjs/common';
import { SyncService } from './sync.service';
import { FootballDataModule } from '../football-data/football-data.module';
import { MatchesModule } from '../matches/matches.module';
import { ScoresModule } from '../scores/scores.module';

@Module({
  imports: [FootballDataModule, forwardRef(() => MatchesModule), ScoresModule],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}
