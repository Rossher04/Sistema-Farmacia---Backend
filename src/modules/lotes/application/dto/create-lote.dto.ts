import { IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, Min, ValidateIf } from 'class-validator';

export class CreateLoteDto {
  @IsInt()
  @Min(1)
  id_medicamento: number;

  @IsDateString()
  fecha_vencimiento: string;

  @IsOptional()
  @IsDateString()
  fecha_produccion?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_lote?: number;

  @IsOptional()
  @IsBoolean()
  estado_lote?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  existencia_lote?: number;

  @ValidateIf((o) => o.fecha_vencimiento !== undefined)
  validarFechaVencimiento() {
    if (!this.fecha_vencimiento) return;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaVencimiento = new Date(this.fecha_vencimiento);
    if (!Number.isNaN(fechaVencimiento.getTime()) && fechaVencimiento < hoy) {
      throw new Error('La fecha de vencimiento debe ser posterior o igual al día de hoy');
    }
  }
}
