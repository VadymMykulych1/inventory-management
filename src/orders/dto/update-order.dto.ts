import { IsString, IsOptional, IsEnum } from 'class-validator';

// Define OrderStatus enum locally to avoid import issues
enum OrderStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class UpdateOrderDto {
  @IsString()
  @IsOptional()
  orderNumber?: string;

  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus;
}
