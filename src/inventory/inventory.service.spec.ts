import { Test, TestingModule } from '@nestjs/testing';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../prisma.service';

const mockPrismaService = {
  inventoryItem: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  inventoryStock: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

describe('InventoryService', () => {
  let service: InventoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an inventory item', async () => {
      const createDto = {
        name: 'Test Item',
        sku: 'TEST-001',
        type: 'Electronics',
        unit: 'pieces',
      };
      const expectedResult = { id: '1', ...createDto };

      mockPrismaService.inventoryItem.create.mockResolvedValue(expectedResult);

      const result = await service.create(createDto);

      expect(mockPrismaService.inventoryItem.create).toHaveBeenCalledWith({
        data: createDto,
      });
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return an inventory item when found', async () => {
      const itemId = '1';
      const expectedResult = {
        id: itemId,
        name: 'Test Item',
        sku: 'TEST-001',
        stocks: [],
        orderItems: [],
      };

      mockPrismaService.inventoryItem.findUnique.mockResolvedValue(
        expectedResult,
      );

      const result = await service.findOne(itemId);

      expect(mockPrismaService.inventoryItem.findUnique).toHaveBeenCalledWith({
        where: { id: itemId },
        include: {
          stocks: true,
          orderItems: {
            include: {
              order: true,
            },
          },
        },
      });
      expect(result).toEqual(expectedResult);
    });

    it('should throw NotFoundException when item not found', async () => {
      const itemId = 'non-existent';

      mockPrismaService.inventoryItem.findUnique.mockResolvedValue(null);

      await expect(service.findOne(itemId)).rejects.toThrow(
        'Inventory item with ID non-existent not found',
      );
    });
  });
});
