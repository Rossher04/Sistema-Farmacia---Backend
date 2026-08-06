import { Injectable } from '@nestjs/common';

import { BaseService } from '../../../common/base/base.service';
import { Cliente } from '../domain/cliente.entity';
import { ClienteRepository } from '../infrastructure/cliente.repository';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

//Importar luego de añadir logs-cliente
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LogCliente } from '../domain/logs-cliente.entity';

@Injectable()
export class ClienteService extends BaseService<
  Cliente,
  CreateClienteDto,
  UpdateClienteDto
> {
  constructor(
    private readonly clienteRepository: ClienteRepository,
    @InjectRepository(LogCliente)
    private readonly logRepository: Repository<LogCliente>
  ) {
    super(clienteRepository, 'Cliente');
  }

  async crear(crearDto: CreateClienteDto): Promise<Cliente> {
    const nuevoCliente = await super.crear(crearDto);

    const fecha = new Date().toLocaleDateString('es-GT')
    const hora = new Date().toLocaleTimeString('es-GT')
    let descripcion = 'Cliente ' + nuevoCliente.nombre_cliente + ' generado el dia ' + fecha + 'a las ' + hora;

    await this.logRepository.save({
      descripcion: descripcion
    })

    return nuevoCliente
  }
}