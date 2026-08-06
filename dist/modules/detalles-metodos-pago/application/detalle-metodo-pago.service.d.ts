import { DataSource } from 'typeorm';
import { BaseService } from '../../../common/base/base.service';
import { DetalleMetodoPago } from '../domain/detalle-metodo-pago.entity';
import { DetalleMetodoPagoRepository } from '../infrastructure/detalle-metodo-pago.repository';
import { CreateDetalleMetodoPagoDto } from './dto/create-detalle-metodo-pago.dto';
import { UpdateDetalleMetodoPagoDto } from './dto/update-detalle-metodo-pago.dto';
export declare class DetalleMetodoPagoService extends BaseService<DetalleMetodoPago, CreateDetalleMetodoPagoDto, UpdateDetalleMetodoPagoDto> {
    private readonly detalleMetodoPagoRepository;
    private readonly dataSource;
    constructor(detalleMetodoPagoRepository: DetalleMetodoPagoRepository, dataSource: DataSource);
    crear(crearDto: CreateDetalleMetodoPagoDto): Promise<DetalleMetodoPago>;
    actualizar(id: number, actualizarDto: UpdateDetalleMetodoPagoDto): Promise<DetalleMetodoPago>;
    eliminar(id: number): Promise<void>;
    private validarVentaYMetodo;
    private validarTotalPagado;
    private redondearMoneda;
}
