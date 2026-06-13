import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';
import { ParticipantsModule } from './participants/participants.module';
import { AuthModule } from './auth/auth.module';
import { PicksModule } from './picks/picks.module';
import { ScoresModule } from './scores/scores.module';
import { MatchesModule } from './matches/matches.module';
import { FootballDataModule } from './football-data/football-data.module';
import { SyncModule } from './sync/sync.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    FirebaseModule,
    PoolsModule,
    ParticipantsModule,
    AuthModule,
    PicksModule,
    ScoresModule,
    MatchesModule,
    FootballDataModule,
    SyncModule,
  ],
})
export class AppModule {}
