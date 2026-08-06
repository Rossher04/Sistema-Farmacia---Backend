import { BaseService } from '../../../common/base/base.service';
import { Cliente } from '../domain/cliente.entity';
import { ClienteRepository } from '../infrastructure/cliente.repository';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { Repository } from 'typeorm';
import { LogCliente } from '../domain/logs-cliente.entity';
export declare class ClienteService extends BaseService<Cliente, CreateClienteDto, UpdateClienteDto> {
    private readonly clienteRepository;
    private readonly logRepository;
    constructor(clienteRepository: ClienteRepository, logRepository: Repository<LogCliente>);
    crear(crearDto: CreateClienteDto): Promise<Cliente>;
}
