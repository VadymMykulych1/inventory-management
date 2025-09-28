import { IsString, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class AddStockDto {
  @IsString()
  @IsNotEmpty()
  itemId: string;

  @IsString()
  @IsNotEmpty()
  location: string;

  @IsNumber()
  @IsPositive()
  quantity: number;
}
