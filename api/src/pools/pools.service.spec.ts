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
});
