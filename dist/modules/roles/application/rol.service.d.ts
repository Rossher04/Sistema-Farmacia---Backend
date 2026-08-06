import { BaseService } from '../../../common/base/base.service';
import { Rol } from '../domain/rol.entity';
import { RolRepository } from '../infrastructure/rol.repository';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Repository } from 'typeorm';
import { LogRol } from '../domain/logs-rol.entity';
export declare class RolService extends BaseService<Rol, CreateRolDto, UpdateRolDto> {
    private readonly rolRepository;
    private readonly logRepository;
    constructor(rolRepository: RolRepository, logRepository: Repository<LogRol>);
    crear(crearDto: CreateRolDto): Promise<Rol>;
}
