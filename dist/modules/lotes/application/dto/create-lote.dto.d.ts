export declare class CreateLoteDto {
    id_medicamento: number;
    fecha_vencimiento: string;
    fecha_produccion?: string;
    precio_lote?: number;
    estado_lote?: boolean;
    existencia_lote?: number;
    validarFechaVencimiento(): void;
}
