import { DataSource } from 'typeorm';
import { BaseService } from '../../../common/base/base.service';
import { Lote } from '../domain/lote.entity';
import { LoteRepository } from '../infrastructure/lote.repository';
import { CreateLoteDto } from './dto/create-lote.dto';
import { UpdateLoteDto } from './dto/update-lote.dto';
export declare class LoteService extends BaseService<Lote, CreateLoteDto, UpdateLoteDto> {
    private readonly loteRepository;
    private readonly dataSource;
    constructor(loteRepository: LoteRepository, dataSource: DataSource);
    crear(crearDto: CreateLoteDto): Promise<Lote>;
    actualizar(id: number, actualizarDto: UpdateLoteDto): Promise<Lote>;
    eliminar(id: number): Promise<void>;
    private aplicarCambioStockMedicamento;
    private validarFechaVencimiento;
}
