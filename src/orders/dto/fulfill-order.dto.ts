import { IsString, IsNotEmpty } from 'class-validator';

export class FulfillOrderDto {
  @IsString()
  @IsNotEmpty()
  orderId: string;
}
