export declare class CreateDetalleVentaDto {
    id_venta: number;
    id_medicamento: number;
    id_lote?: number;
    cantidad_detalle_venta: number;
    subtotal_detalle_venta?: number;
    estado_detalle_venta?: boolean;
}
export declare class CreateDetallesVentaLoteDto {
    detalles: CreateDetalleVentaDto[];
}
