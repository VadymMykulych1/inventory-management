import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AddStockDto } from './dto/add-stock.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // Create new inventory item
  @Post('items')
  create(@Body() createInventoryDto: CreateInventoryDto) {
    return this.inventoryService.create(createInventoryDto);
  }

  // Get all inventory items with stock info
  @Get('items')
  findAll() {
    return this.inventoryService.findAll();
  }

  // Get specific inventory item with stock details
  @Get('items/:id')
  findOne(@Param('id') id: string) {
    return this.inventoryService.findOne(id);
  }

  // Update inventory item
  @Patch('items/:id')
  update(
    @Param('id') id: string,
    @Body() updateInventoryDto: UpdateInventoryDto,
  ) {
    return this.inventoryService.update(id, updateInventoryDto);
  }

  // Delete inventory item
  @Delete('items/:id')
  remove(@Param('id') id: string) {
    return this.inventoryService.remove(id);
  }

  // Add stock to inventory item
  @Post('stock')
  addStock(@Body() addStockDto: AddStockDto) {
    return this.inventoryService.addStock(addStockDto);
  }

  // Get stock levels for a specific item
  @Get('items/:id/stock')
  getStockByItem(@Param('id') id: string) {
    return this.inventoryService.getStockByItem(id);
  }
}
