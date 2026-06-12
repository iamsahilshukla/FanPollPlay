import { Test, TestingModule } from '@nestjs/testing';
import { PoolsService } from './pools.service';
import { FirebaseService } from '../firebase/firebase.service';
import { ConfigService } from '@nestjs/config';

const mockDb = {
  collection: jest.fn().mockReturnThis(),
  doc: jest.fn().mockReturnThis(),
  set: jest.fn().mockResolvedValue(undefined),
  get: jest.fn(),
};

const mockFirebase = { db: mockDb };

function mockPoolSnap(data: Record<string, unknown>) {
  return { exists: true, data: () => data };
}

describe('PoolsService', () => {
  let service: PoolsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PoolsService,
        { provide: FirebaseService, useValue: mockFirebase },
        { provide: ConfigService, useValue: { get: (k: string) => ({ FRONTEND_URL: 'http://localhost:3000' })[k] } },
      ],
    }).compile();

    service = module.get<PoolsService>(PoolsService);
    jest.clearAllMocks();
  });

  describe('generatePasscode', () => {
    it('returns a 6-character alphanumeric string', () => {
      const code = service['generatePasscode']();
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
    });

    it('returns different values on successive calls', () => {
      const codes = new Set(Array.from({ length: 10 }, () => service['generatePasscode']()));
      expect(codes.size).toBeGreaterThan(1);
    });
  });

  describe('createPool', () => {
    it('writes a pool document and returns poolId, passcode, shareableLink', async () => {
      mockDb.collection.mockReturnValue({ doc: jest.fn().mockReturnValue({ id: 'pool123', set: jest.fn().mockResolvedValue(undefined) }) });

      const result = await service.createPool({
        name: 'Test Pool',
        adminPhone: '+911234567890',
        eventId: 'WC2026',
      });

      expect(result.poolId).toBeDefined();
      expect(result.passcode).toMatch(/^[A-Z0-9]{6}$/);
      expect(result.shareableLink).toContain(result.poolId);
    });
  });

  describe('getPool', () => {
    it('throws NotFoundException when pool does not exist', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({ get: jest.fn().mockResolvedValue({ exists: false }) }),
      });

      await expect(service.getPool('nonexistent')).rejects.toThrow('Pool not found');
    });
  });

  describe('validatePasscode', () => {
    it('returns true when passcode matches (case-insensitive)', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockPoolSnap({ passcode: 'ABC123' })),
        }),
      });

      const result = await service.validatePasscode('pool1', 'abc123');
      expect(result).toBe(true);
    });

    it('returns false when passcode does not match', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockPoolSnap({ passcode: 'ABC123' })),
        }),
      });

      const result = await service.validatePasscode('pool1', 'WRONG1');
      expect(result).toBe(false);
    });
  });

  describe('isAtCapacity', () => {
    it('returns true for free pool at limit (15 participants)', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockPoolSnap({ isPaid: false, participantCount: 15 })),
        }),
      });

      expect(await service.isAtCapacity('pool1')).toBe(true);
    });

    it('returns false for free pool under limit', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockPoolSnap({ isPaid: false, participantCount: 14 })),
        }),
      });

      expect(await service.isAtCapacity('pool1')).toBe(false);
    });

    it('returns false for paid pool even when at or over limit', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockPoolSnap({ isPaid: true, participantCount: 20 })),
        }),
      });

      expect(await service.isAtCapacity('pool1')).toBe(false);
    });
  });
});
