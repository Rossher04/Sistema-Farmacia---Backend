import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateDetalleVentaDto {
  @IsInt()
  @Min(1)
  id_venta: number;

  @IsInt()
  @Min(1)
  id_medicamento: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  id_lote?: number;

  @IsInt()
  @Min(1)
  cantidad_detalle_venta: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  subtotal_detalle_venta?: number;

  @IsOptional()
  @IsBoolean()
  estado_detalle_venta?: boolean;

}

export class CreateDetallesVentaLoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleVentaDto)
  detalles: CreateDetalleVentaDto[];
}
