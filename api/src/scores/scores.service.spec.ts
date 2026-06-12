import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ScoresService } from './scores.service';
import { FirebaseService } from '../firebase/firebase.service';
import { PicksService } from '../picks/picks.service';

const mockDb = {
  collection: jest.fn(),
};
const mockPicks = { getAllPicksForMatch: jest.fn() };

describe('ScoresService', () => {
  let service: ScoresService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScoresService,
        { provide: FirebaseService, useValue: { db: mockDb } },
        { provide: PicksService, useValue: mockPicks },
      ],
    }).compile();

    service = module.get<ScoresService>(ScoresService);
    jest.clearAllMocks();
  });

  describe('calculatePoints', () => {
    it('awards 1pt for correct result — HOME win', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: null },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 1pt for correct result — DRAW', () => {
      const r = service.calculatePoints(
        { result: 'DRAW', exactScore: null },
        { homeScore: 1, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 1pt for correct result — AWAY win', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: null },
        { homeScore: 0, awayScore: 2 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 3pt for correct exact score — NOT 4pt (exact score supersedes result)', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: { home: 2, away: 1 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r.points).toBe(3);
      expect(r.type).toBe('EXACT_SCORE');
    });

    it('awards 3pt for correct exact draw score', () => {
      const r = service.calculatePoints(
        { result: 'DRAW', exactScore: { home: 1, away: 1 } },
        { homeScore: 1, awayScore: 1 },
      );
      expect(r).toEqual({ points: 3, type: 'EXACT_SCORE' });
    });

    it('awards 1pt (not 3pt) when result correct but exact score wrong', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: { home: 3, away: 0 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 0pt for wrong result', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: null },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 0, type: 'RESULT' });
    });

    it('awards 3pt when exact score matches even if declared result field is wrong', () => {
      // Score 2-1 is a HOME win. If participant wrote result:'AWAY' but exact score 2-1,
      // the exact score check fires first and awards 3pt — result field is ignored.
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: { home: 2, away: 1 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 3, type: 'EXACT_SCORE' });
    });

    it('awards 0pt when both result and exact score are wrong', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: { home: 3, away: 0 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 0, type: 'RESULT' });
    });
  });

  describe('deriveResult', () => {
    it('returns HOME when home > away', () => {
      expect(service['deriveResult'](2, 1)).toBe('HOME');
    });
    it('returns AWAY when away > home', () => {
      expect(service['deriveResult'](0, 1)).toBe('AWAY');
    });
    it('returns DRAW when equal', () => {
      expect(service['deriveResult'](0, 0)).toBe('DRAW');
    });
  });
});
