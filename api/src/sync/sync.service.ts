import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FirebaseService } from '../firebase/firebase.service';
import { MatchesService, MatchContext } from '../matches/matches.service';
import { ScoresService } from '../scores/scores.service';
import { FootballDataService, FDH2H, FDH2HMatch } from '../football-data/football-data.service';

const FINISHED_STATUSES = ['FINISHED'];
const LIVE_STATUSES = ['IN_PLAY', 'PAUSED', 'HALFTIME'];

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly firebase: FirebaseService,
    private readonly matches: MatchesService,
    private readonly scores: ScoresService,
    private readonly fd: FootballDataService,
  ) {}

  // Poll LIVE matches every 2 minutes and auto-complete finished ones
  @Cron('*/2 * * * *')
  async syncLiveMatches(): Promise<void> {
    const liveMatches = await this.matches.listLiveMatchesWithExternalId();
    if (liveMatches.length === 0) return;

    this.logger.log(`Polling ${liveMatches.length} LIVE match(es) from football-data.org`);

    for (const match of liveMatches) {
      const fdMatch = await this.fd.getMatch(match.externalId!);
      if (!fdMatch) continue;

      if (FINISHED_STATUSES.includes(fdMatch.status)) {
        const { home, away } = fdMatch.score.fullTime;
        if (home === null || away === null) continue;

        this.logger.log(`Match ${match.matchId} finished: ${home}-${away}. Updating and scoring.`);

        // Update match to POST with result
        await this.matches.upsertMatch(match.matchId, {
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          kickoffTime: match.kickoffTime as string,
          competition: match.competition,
          stage: match.stage,
          status: 'POST',
          externalId: match.externalId,
          post: { result: { homeScore: home, awayScore: away } },
        });

        // Enrich scorers
        const scorers = fdMatch.goals
          .filter((g) => g.minute !== null)
          .map((g) => ({
            name: g.scorer.name,
            team: g.team.id === fdMatch.homeTeam.id ? ('home' as const) : ('away' as const),
            minute: g.minute,
          }));
        await this.matches.updateContext(match.matchId, { scorers });

        // Auto-score all pools
        await this.scoreMatchInAllPools(match.matchId);
      } else if (LIVE_STATUSES.includes(fdMatch.status) && match.status !== 'LIVE') {
        // Sync to LIVE if not already
        await this.matches.upsertMatch(match.matchId, {
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          kickoffTime: match.kickoffTime as string,
          competition: match.competition,
          stage: match.stage,
          status: 'LIVE',
          externalId: match.externalId,
        });
      }
    }
  }

  async enrichMatchContext(matchId: string, externalId: number): Promise<void> {
    const [fdMatch, h2h] = await Promise.all([
      this.fd.getMatch(externalId),
      this.fd.getHeadToHead(externalId),
    ]);

    if (!fdMatch) return;

    const context: Partial<MatchContext> = {};

    if (h2h) {
      context.h2h = this.buildH2H(h2h, fdMatch.homeTeam.id, fdMatch.awayTeam.id);
    }

    const [homeMatches, awayMatches] = await Promise.all([
      this.fd.getTeamRecentMatches(fdMatch.homeTeam.id),
      this.fd.getTeamRecentMatches(fdMatch.awayTeam.id),
    ]);

    context.homeForm = this.buildForm(homeMatches, fdMatch.homeTeam.id);
    context.awayForm = this.buildForm(awayMatches, fdMatch.awayTeam.id);

    await this.matches.updateContext(matchId, context);
    this.logger.log(`Enriched context for match ${matchId}`);
  }

  private buildH2H(h2h: FDH2H, homeTeamId: number, awayTeamId: number): MatchContext['h2h'] {
    const recentMatches = h2h.matches
      .filter((m) => m.score.fullTime.home !== null)
      .slice(0, 5)
      .map((m) => {
        const isHomeHome = m.homeTeam.id === homeTeamId;
        return {
          date: m.utcDate.slice(0, 10),
          homeTeam: isHomeHome ? 'Home' : 'Away',
          awayTeam: isHomeHome ? 'Away' : 'Home',
          homeScore: isHomeHome ? (m.score.fullTime.home ?? 0) : (m.score.fullTime.away ?? 0),
          awayScore: isHomeHome ? (m.score.fullTime.away ?? 0) : (m.score.fullTime.home ?? 0),
        };
      });

    return {
      homeWins: h2h.aggregates.homeTeam.wins,
      awayWins: h2h.aggregates.awayTeam.wins,
      draws: h2h.aggregates.numberOfMatches - h2h.aggregates.homeTeam.wins - h2h.aggregates.awayTeam.wins,
      recentMatches,
    };
  }

  private buildForm(matches: FDH2HMatch[], teamId: number): ('W' | 'D' | 'L')[] {
    return matches
      .filter((m) => m.score.fullTime.home !== null)
      .slice(0, 5)
      .map((m) => {
        const isHome = m.homeTeam.id === teamId;
        const scored = isHome ? (m.score.fullTime.home ?? 0) : (m.score.fullTime.away ?? 0);
        const conceded = isHome ? (m.score.fullTime.away ?? 0) : (m.score.fullTime.home ?? 0);
        if (scored > conceded) return 'W';
        if (scored < conceded) return 'L';
        return 'D';
      });
  }

  private async scoreMatchInAllPools(matchId: string): Promise<void> {
    const poolsSnap = await this.firebase.db.collection('pools').get();
    for (const poolDoc of poolsSnap.docs) {
      try {
        await this.scores.scoreMatch(poolDoc.id, matchId);
      } catch {
        // Pool may not have any picks for this match — skip silently
      }
    }
  }
}
