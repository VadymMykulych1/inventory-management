import { IsString, IsOptional, IsEnum } from 'class-validator';
import { OrderStatus } from '../../shared/enums/order-status.enum';

export class UpdateOrderDto {
  @IsString()
  @IsOptional()
  orderNumber?: string;

  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus;
}
