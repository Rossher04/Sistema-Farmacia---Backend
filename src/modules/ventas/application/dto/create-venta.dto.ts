import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateDetalleVentaEnVentaDto {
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
}

export class CreatePagoVentaDto {
  @IsInt()
  @Min(1)
  id_metodo_pago: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  cantidad_detalle_metodos_pago: number;
}

export class CreateVentaDto {
  @IsInt()
  @Min(1)
  id_usuario: number;

  @IsInt()
  @Min(1)
  id_cliente: number;

  @IsOptional()
  @IsDateString()
  fecha_venta?: Date;

  @IsOptional()
  @IsBoolean()
  estado_venta?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  total_venta?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleVentaEnVentaDto)
  detalles?: CreateDetalleVentaEnVentaDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePagoVentaDto)
  pagos?: CreatePagoVentaDto[];
}
