import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PoolsService } from '../pools/pools.service';
import { ParticipantsService } from '../participants/participants.service';
import { JwtService } from '@nestjs/jwt';
import { FirebaseService } from '../firebase/firebase.service';

const mockPools = {
  validatePasscode: jest.fn(),
  isAtCapacity: jest.fn(),
  incrementParticipantCount: jest.fn().mockResolvedValue(undefined),
};

const mockParticipants = {
  findByName: jest.fn(),
  create: jest.fn(),
};

const mockJwt = { sign: jest.fn().mockReturnValue('admin-jwt-token') };
const mockFirebase = { db: { collection: jest.fn() } };

describe('AuthService - participant join', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PoolsService, useValue: mockPools },
        { provide: ParticipantsService, useValue: mockParticipants },
        { provide: JwtService, useValue: mockJwt },
        { provide: FirebaseService, useValue: mockFirebase },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('throws ForbiddenException when passcode is wrong', async () => {
    mockPools.validatePasscode.mockResolvedValue(false);

    await expect(
      service.joinPool({ poolId: 'p1', name: 'Rahul', passcode: 'WRONG1' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when pool is at capacity (new participant only)', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockParticipants.findByName.mockResolvedValue(null); // not a returning participant
    mockPools.isAtCapacity.mockResolvedValue(true);

    await expect(
      service.joinPool({ poolId: 'p1', name: 'Rahul', passcode: 'ABC123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns existing token for returning participant (does not create new record)', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockParticipants.findByName.mockResolvedValue({ participantId: 'p1', token: 'existing-uuid', name: 'Rahul' });

    const result = await service.joinPool({ poolId: 'pool1', name: 'Rahul', passcode: 'ABC123' });

    expect(result.token).toBe('existing-uuid');
    expect(mockParticipants.create).not.toHaveBeenCalled();
    expect(mockPools.incrementParticipantCount).not.toHaveBeenCalled();
  });

  it('creates a new participant and increments count for new joiner', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockPools.isAtCapacity.mockResolvedValue(false);
    mockParticipants.findByName.mockResolvedValue(null);
    mockParticipants.create.mockResolvedValue({ participantId: 'new-id', token: 'new-uuid' });

    const result = await service.joinPool({ poolId: 'pool1', name: 'Priya', passcode: 'ABC123' });

    expect(result.participantId).toBe('new-id');
    expect(result.token).toBe('new-uuid');
    expect(mockPools.incrementParticipantCount).toHaveBeenCalledWith('pool1');
  });
});
