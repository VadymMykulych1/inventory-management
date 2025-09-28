import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma.service';

const mockPrismaService = {
  order: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  inventoryItem: {
    findMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

describe('OrdersService', () => {
  let service: OrdersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an order when all items exist', async () => {
      const createOrderDto = {
        orderNumber: 'ORD-001',
        orderItems: [
          { itemId: 'item-1', quantity: 2 },
          { itemId: 'item-2', quantity: 1 },
        ],
      };

      const mockItems = [
        { id: 'item-1', name: 'Item 1' },
        { id: 'item-2', name: 'Item 2' },
      ];

      const expectedResult = {
        id: 'order-1',
        orderNumber: 'ORD-001',
        status: 'PENDING',
        orderItems: [
          { itemId: 'item-1', quantity: 2, item: mockItems[0] },
          { itemId: 'item-2', quantity: 1, item: mockItems[1] },
        ],
      };

      mockPrismaService.order.findUnique.mockResolvedValue(null);
      mockPrismaService.inventoryItem.findMany.mockResolvedValue(mockItems);
      mockPrismaService.order.create.mockResolvedValue(expectedResult);

      const result = await service.create(createOrderDto);

      expect(mockPrismaService.order.findUnique).toHaveBeenCalledWith({
        where: { orderNumber: 'ORD-001' },
      });
      expect(mockPrismaService.inventoryItem.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['item-1', 'item-2'] } },
      });
      expect(result).toEqual(expectedResult);
    });

    it('should throw BadRequestException when order number already exists', async () => {
      const createOrderDto = {
        orderNumber: 'ORD-001',
        orderItems: [{ itemId: 'item-1', quantity: 1 }],
      };

      mockPrismaService.order.findUnique.mockResolvedValue({
        id: 'existing-order',
        orderNumber: 'ORD-001',
      });

      await expect(service.create(createOrderDto)).rejects.toThrow(
        'Order with number ORD-001 already exists',
      );
    });
  });

  describe('findOne', () => {
    it('should return an order when found', async () => {
      const orderId = 'order-1';
      const expectedResult = {
        id: orderId,
        orderNumber: 'ORD-001',
        status: 'PENDING',
        orderItems: [],
      };

      mockPrismaService.order.findUnique.mockResolvedValue(expectedResult);

      const result = await service.findOne(orderId);

      expect(mockPrismaService.order.findUnique).toHaveBeenCalledWith({
        where: { id: orderId },
        include: {
          orderItems: {
            include: {
              item: {
                include: {
                  stocks: true,
                },
              },
            },
          },
        },
      });
      expect(result).toEqual(expectedResult);
    });

    it('should throw NotFoundException when order not found', async () => {
      const orderId = 'non-existent';

      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(service.findOne(orderId)).rejects.toThrow(
        'Order with ID non-existent not found',
      );
    });
  });
});
