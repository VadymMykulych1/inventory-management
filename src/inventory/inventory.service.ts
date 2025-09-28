import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AddStockDto } from './dto/add-stock.dto';
import { PrismaService } from '../prisma.service';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  // Helper function to check Prisma error codes
  private isPrismaError(error: unknown, code: string): boolean {
    return !!(
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code: string }).code === code
    );
  }

  async create(createInventoryDto: CreateInventoryDto) {
    try {
      return await this.prisma.inventoryItem.create({
        data: createInventoryDto,
      });
    } catch (error: unknown) {
      if (this.isPrismaError(error, 'P2002')) {
        throw new Error('SKU already exists');
      }
      throw error;
    }
  }

  async findAll() {
    return await this.prisma.inventoryItem.findMany({
      include: {
        stocks: true,
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        stocks: true,
        orderItems: {
          include: {
            order: true,
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${id} not found`);
    }

    return item;
  }

  async update(id: string, updateInventoryDto: UpdateInventoryDto) {
    try {
      return await this.prisma.inventoryItem.update({
        where: { id },
        data: updateInventoryDto,
      });
    } catch (error: unknown) {
      if (this.isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Inventory item with ID ${id} not found`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.inventoryItem.delete({
        where: { id },
      });
    } catch (error: unknown) {
      if (this.isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Inventory item with ID ${id} not found`);
      }
      throw error;
    }
  }

  // New method for adding stock
  async addStock(addStockDto: AddStockDto) {
    // Check if item exists
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: addStockDto.itemId },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with ID ${addStockDto.itemId} not found`,
      );
    }

    // Try to find existing stock at this location
    const existingStock = await this.prisma.inventoryStock.findUnique({
      where: {
        itemId_location: {
          itemId: addStockDto.itemId,
          location: addStockDto.location,
        },
      },
    });

    if (existingStock) {
      // Update existing stock
      return await this.prisma.inventoryStock.update({
        where: {
          itemId_location: {
            itemId: addStockDto.itemId,
            location: addStockDto.location,
          },
        },
        data: {
          quantity: existingStock.quantity + addStockDto.quantity,
        },
        include: {
          item: true,
        },
      });
    } else {
      // Create new stock record
      return await this.prisma.inventoryStock.create({
        data: addStockDto,
        include: {
          item: true,
        },
      });
    }
  }

  // Get stock levels for an item
  async getStockByItem(itemId: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: itemId },
      include: {
        stocks: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${itemId} not found`);
    }

    const totalStock = item.stocks.reduce(
      (total, stock) => total + stock.quantity,
      0,
    );

    return {
      item,
      stocks: item.stocks,
      totalStock,
    };
  }
}
