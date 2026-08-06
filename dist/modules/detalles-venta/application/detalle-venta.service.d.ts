import { DataSource } from 'typeorm';
import { BaseService } from '../../../common/base/base.service';
import { DetalleVenta } from '../domain/detalle-venta.entity';
import { DetalleVentaRepository } from '../infrastructure/detalle-venta.repository';
import { CreateDetalleVentaDto } from './dto/create-detalle-venta.dto';
import { UpdateDetalleVentaDto } from './dto/update-detalle-venta.dto';
export declare class DetalleVentaService extends BaseService<DetalleVenta, CreateDetalleVentaDto, UpdateDetalleVentaDto> {
    private readonly detalleVentaRepository;
    private readonly dataSource;
    constructor(detalleVentaRepository: DetalleVentaRepository, dataSource: DataSource);
    crear(crearDto: CreateDetalleVentaDto): Promise<DetalleVenta>;
    crearVarios(crearDtos: CreateDetalleVentaDto[]): Promise<DetalleVenta[]>;
    actualizar(id: number, actualizarDto: UpdateDetalleVentaDto): Promise<DetalleVenta>;
    eliminar(id: number): Promise<void>;
    private guardarDetallesCalculados;
    private prepararDetalle;
    private aplicarMovimientoInventario;
    private recalcularYValidarVenta;
    private redondearMoneda;
}
