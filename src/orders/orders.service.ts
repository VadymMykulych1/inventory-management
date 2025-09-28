import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from '../prisma.service';
import { OrderStatus } from 'generated/prisma';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  private isPrismaError(error: unknown, code: string): boolean {
    return (
      error !== null &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === code
    );
  }

  async create(createOrderDto: CreateOrderDto) {
    try {
      // Check if order number already exists
      const existingOrder = await this.prisma.order.findUnique({
        where: { orderNumber: createOrderDto.orderNumber },
      });

      if (existingOrder) {
        throw new BadRequestException(
          `Order with number ${createOrderDto.orderNumber} already exists`,
        );
      }

      // Validate all items exist
      const itemIds = createOrderDto.orderItems.map((item) => item.itemId);
      const items = await this.prisma.inventoryItem.findMany({
        where: { id: { in: itemIds } },
      });

      if (items.length !== itemIds.length) {
        const foundIds = items.map((item) => item.id);
        const missingIds = itemIds.filter((id) => !foundIds.includes(id));
        throw new BadRequestException(
          `Items not found: ${missingIds.join(', ')}`,
        );
      }

      // Create order with order items
      return await this.prisma.order.create({
        data: {
          orderNumber: createOrderDto.orderNumber,
          status: OrderStatus.PENDING,
          orderItems: {
            create: createOrderDto.orderItems.map((item) => ({
              itemId: item.itemId,
              quantity: item.quantity,
            })),
          },
        },
        include: {
          orderItems: {
            include: {
              item: true,
            },
          },
        },
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create order: ${errorMessage}`);
    }
  }

  async findAll() {
    return await this.prisma.order.findMany({
      include: {
        orderItems: {
          include: {
            item: true,
          },
        },
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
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

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async update(id: string, updateOrderDto: UpdateOrderDto) {
    try {
      return await this.prisma.order.update({
        where: { id },
        data: updateOrderDto,
        include: {
          orderItems: {
            include: {
              item: true,
            },
          },
        },
      });
    } catch (error: unknown) {
      if (this.isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Order with ID ${id} not found`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.order.delete({
        where: { id },
      });
    } catch (error: unknown) {
      if (this.isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Order with ID ${id} not found`);
      }
      throw error;
    }
  }

  // New method for fulfilling orders
  async fulfillOrder(orderId: string) {
    return await this.prisma.$transaction(async (tx) => {
      // Get the order with items
      const order = await tx.order.findUnique({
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

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }

      if (order.status === OrderStatus.COMPLETED) {
        throw new BadRequestException('Order is already fulfilled');
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Cannot fulfill a cancelled order');
      }

      // Check if we have enough stock for each item
      for (const orderItem of order.orderItems) {
        const totalStock = orderItem.item.stocks.reduce(
          (sum, stock) => sum + stock.quantity,
          0,
        );

        if (totalStock < orderItem.quantity) {
          throw new BadRequestException(
            `Insufficient stock for item ${orderItem.item.name}. Required: ${orderItem.quantity}, Available: ${totalStock}`,
          );
        }
      }

      // Decrease stock for each item
      for (const orderItem of order.orderItems) {
        let remainingToDeduct = orderItem.quantity;

        // Sort stocks by quantity (ascending) to use up smaller stocks first
        const stocks = orderItem.item.stocks.sort(
          (a, b) => a.quantity - b.quantity,
        );

        for (const stock of stocks) {
          if (remainingToDeduct <= 0) break;

          const deductFromThisStock = Math.min(
            stock.quantity,
            remainingToDeduct,
          );
          const newQuantity = stock.quantity - deductFromThisStock;

          await tx.inventoryStock.update({
            where: { id: stock.id },
            data: { quantity: newQuantity },
          });

          remainingToDeduct -= deductFromThisStock;
        }
      }

      // Mark order as completed
      return await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.COMPLETED },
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
    });
  }

  // Get orders by status
  async findByStatus(status: OrderStatus) {
    return await this.prisma.order.findMany({
      where: { status },
      include: {
        orderItems: {
          include: {
            item: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
