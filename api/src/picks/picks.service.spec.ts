import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PicksService } from './picks.service';
import { FirebaseService } from '../firebase/firebase.service';

const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000);
const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000);

function makeMatchSnap(kickoffTime: Date) {
  return {
    exists: true,
    data: () => ({ kickoffTime: { toDate: () => kickoffTime } }),
  };
}

const mockDb = {
  collection: jest.fn(),
};

describe('PicksService', () => {
  let service: PicksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PicksService,
        { provide: FirebaseService, useValue: { db: mockDb } },
      ],
    }).compile();

    service = module.get<PicksService>(PicksService);
    jest.clearAllMocks();
  });

  describe('submitPick', () => {
    it('throws NotFoundException when match does not exist', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue({ exists: false }),
        }),
      });

      await expect(
        service.submitPick('pool1', 'match1', 'part1', { result: 'HOME', exactScore: null }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when submitting after kickoff', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(makeMatchSnap(pastDate)),
          collection: jest.fn(),
        }),
      });

      await expect(
        service.submitPick('pool1', 'match1', 'part1', { result: 'HOME', exactScore: null }),
      ).rejects.toThrow(BadRequestException);
    });

    it('writes the pick document when submitted before kickoff', async () => {
      const setMock = jest.fn().mockResolvedValue(undefined);
      mockDb.collection
        .mockReturnValueOnce({
          doc: jest.fn().mockReturnValue({
            get: jest.fn().mockResolvedValue(makeMatchSnap(futureDate)),
          }),
        })
        .mockReturnValueOnce({
          doc: jest.fn().mockReturnValue({
            collection: jest.fn().mockReturnValue({
              doc: jest.fn().mockReturnValue({ set: setMock }),
            }),
          }),
        });

      await service.submitPick('pool1', 'match1', 'part1', { result: 'HOME', exactScore: null });

      expect(setMock).toHaveBeenCalledWith(
        expect.objectContaining({ result: 'HOME', exactScore: null }),
        { merge: true },
      );
    });
  });
});
