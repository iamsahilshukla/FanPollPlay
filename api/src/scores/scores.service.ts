import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { PicksService, Pick } from '../picks/picks.service';

export interface ScoreBreakdownEntry {
  matchId: string;
  points: number;
  type: 'RESULT' | 'EXACT_SCORE';
}

export interface ParticipantScore {
  totalPoints: number;
  breakdown: ScoreBreakdownEntry[];
}

export interface LeaderboardEntry {
  rank: number;
  participantId: string;
  name: string;
  totalPoints: number;
  breakdown: ScoreBreakdownEntry[];
}

type Result = 'HOME' | 'DRAW' | 'AWAY';

@Injectable()
export class ScoresService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly picks: PicksService,
  ) {}

  private deriveResult(homeScore: number, awayScore: number): Result {
    if (homeScore > awayScore) return 'HOME';
    if (awayScore > homeScore) return 'AWAY';
    return 'DRAW';
  }

  calculatePoints(
    pick: { result: Result; exactScore: { home: number; away: number } | null },
    actual: { homeScore: number; awayScore: number },
  ): { points: number; type: 'RESULT' | 'EXACT_SCORE' } {
    // Exact score check first — if correct, award 3pt (supersedes result point entirely)
    if (
      pick.exactScore !== null &&
      pick.exactScore !== undefined &&
      pick.exactScore.home === actual.homeScore &&
      pick.exactScore.away === actual.awayScore
    ) {
      return { points: 3, type: 'EXACT_SCORE' };
    }

    const actualResult = this.deriveResult(actual.homeScore, actual.awayScore);
    if (pick.result === actualResult) {
      return { points: 1, type: 'RESULT' };
    }

    return { points: 0, type: 'RESULT' };
  }

  async scoreMatch(poolId: string, matchId: string): Promise<{ scored: number }> {
    const matchSnap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!matchSnap.exists) throw new NotFoundException(`Match ${matchId} not found`);

    const matchData = matchSnap.data() as {
      status: string;
      post?: { result: { homeScore: number; awayScore: number } };
    };

    if (matchData.status !== 'POST' || !matchData.post?.result) {
      throw new BadRequestException(
        'Match result not yet available — set match status to POST with a result first',
      );
    }

    const actual = matchData.post.result;
    const allPicks = await this.picks.getAllPicksForMatch(poolId, matchId);
    const participantIds = Object.keys(allPicks);

    if (participantIds.length === 0) return { scored: 0 };

    // Fetch existing scores for batch update
    const scoreRefs = participantIds.map((id) =>
      this.firebase.db
        .collection('scores')
        .doc(poolId)
        .collection('participants')
        .doc(id),
    );
    const existingSnaps = await Promise.all(scoreRefs.map((r) => r.get()));

    const batch = this.firebase.db.batch();

    participantIds.forEach((participantId, i) => {
      const pick = allPicks[participantId];
      const { points, type } = this.calculatePoints(pick, actual);

      const existing = existingSnaps[i].exists
        ? (existingSnaps[i].data() as ParticipantScore)
        : { totalPoints: 0, breakdown: [] };

      batch.set(scoreRefs[i], {
        totalPoints: existing.totalPoints + points,
        breakdown: [...existing.breakdown, { matchId, points, type }],
      });
    });

    await batch.commit();
    return { scored: participantIds.length };
  }

  async getLeaderboard(poolId: string): Promise<LeaderboardEntry[]> {
    const scoresSnap = await this.firebase.db
      .collection('scores')
      .doc(poolId)
      .collection('participants')
      .get();

    if (scoresSnap.empty) return [];

    const participantRefs = scoresSnap.docs.map((doc) =>
      this.firebase.db
        .collection('participants')
        .doc(poolId)
        .collection('members')
        .doc(doc.id)
        .get(),
    );
    const participantSnaps = await Promise.all(participantRefs);
    const nameMap: Record<string, string> = {};
    participantSnaps.forEach((snap) => {
      if (snap.exists) nameMap[snap.id] = (snap.data() as { name: string }).name;
    });

    const sorted = scoresSnap.docs
      .map((doc) => ({
        participantId: doc.id,
        name: nameMap[doc.id] ?? 'Unknown',
        ...(doc.data() as ParticipantScore),
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints);

    let currentRank = 1;
    return sorted.map((entry, i) => {
      if (i > 0 && entry.totalPoints < sorted[i - 1].totalPoints) {
        currentRank = i + 1;
      }
      return { ...entry, rank: currentRank };
    });
  }
}
