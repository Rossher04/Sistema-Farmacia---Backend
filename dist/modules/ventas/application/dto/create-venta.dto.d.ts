export declare class CreateDetalleVentaEnVentaDto {
    id_medicamento: number;
    id_lote?: number;
    cantidad_detalle_venta: number;
    subtotal_detalle_venta?: number;
}
export declare class CreatePagoVentaDto {
    id_metodo_pago: number;
    cantidad_detalle_metodos_pago: number;
}
export declare class CreateVentaDto {
    id_usuario: number;
    id_cliente: number;
    fecha_venta?: Date;
    estado_venta?: boolean;
    total_venta?: number;
    detalles?: CreateDetalleVentaEnVentaDto[];
    pagos?: CreatePagoVentaDto[];
}
