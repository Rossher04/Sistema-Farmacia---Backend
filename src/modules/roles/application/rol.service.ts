import { Injectable } from '@nestjs/common';

import { BaseService } from '../../../common/base/base.service';
import { Rol } from '../domain/rol.entity';
import { RolRepository } from '../infrastructure/rol.repository';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

//Importar luego de añadir logs-rol
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LogRol } from '../domain/logs-rol.entity';

@Injectable()
export class RolService extends BaseService<
  Rol,
  CreateRolDto,
  UpdateRolDto
> {
  constructor(
    private readonly rolRepository: RolRepository,
    @InjectRepository(LogRol)
    private readonly logRepository: Repository<LogRol>
  ) {
    super(rolRepository, 'Rol');
  }

  async crear(crearDto: CreateRolDto): Promise<Rol> {
    const nuevoRol = await super.crear(crearDto);

    const fecha = new Date().toLocaleDateString('es-GT')
    const hora = new Date().toLocaleTimeString('es-GT')
    let descripcion = 'Rol ' + nuevoRol.nombre_rol + ' generado el dia ' + fecha + 'a las ' + hora;

    await this.logRepository.save({
      descripcion: descripcion
    })

    return nuevoRol
  }
}
