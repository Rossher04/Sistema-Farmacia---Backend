import { DataSource } from 'typeorm';
import { BaseService } from '../../../common/base/base.service';
import { Venta } from '../domain/venta.entity';
import { VentaRepository } from '../infrastructure/venta.repository';
import { CreateVentaDto } from './dto/create-venta.dto';
import { UpdateVentaDto } from './dto/update-venta.dto';
export declare class VentaService extends BaseService<Venta, CreateVentaDto, UpdateVentaDto> {
    private readonly ventaRepository;
    private readonly dataSource;
    constructor(ventaRepository: VentaRepository, dataSource: DataSource);
    crear(crearDto: CreateVentaDto): Promise<Venta>;
    actualizar(id: number, actualizarDto: UpdateVentaDto): Promise<Venta>;
    eliminar(id: number): Promise<void>;
    private calcularDetalles;
    private validarYAplicarSalidaInventario;
    private revertirDetallesVenta;
    private aplicarMovimientoInventario;
    private reemplazarPagosVenta;
    private guardarPagos;
    private validarPagosVenta;
    private redondearMoneda;
}
