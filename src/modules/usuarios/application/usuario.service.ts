import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

import { BaseService } from '../../../common/base/base.service';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { RespuestaPaginada } from '../../../common/dto/respuesta-paginada.interface';
import { Usuario } from '../domain/usuario.entity';
import { UsuarioRepository } from '../infrastructure/usuario.repository';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

const scrypt = promisify(scryptCallback);

@Injectable()
export class UsuarioService extends BaseService<
  Usuario,
  CreateUsuarioDto,
  UpdateUsuarioDto
> {
  constructor(private readonly usuarioRepository: UsuarioRepository) {
    super(usuarioRepository, 'Usuario');
  }

  async crear(crearDto: CreateUsuarioDto): Promise<Usuario> {
    const usuario = await this.usuarioRepository.crear({
      ...crearDto,
      password: await this.hashearPassword(crearDto.password),
    });

    return this.ocultarPassword(usuario);
  }

  async listar(
    paginacionDto: PaginacionDto,
  ): Promise<RespuestaPaginada<Usuario>> {
    const respuesta = await super.listar(paginacionDto);
    return {
      ...respuesta,
      datos: respuesta.datos.map((usuario) => this.ocultarPassword(usuario)),
    };
  }

  async buscarPorId(id: number): Promise<Usuario> {
    const usuario = await super.buscarPorId(id);
    return this.ocultarPassword(usuario);
  }

  async actualizar(id: number, actualizarDto: UpdateUsuarioDto): Promise<Usuario> {
    const datos: UpdateUsuarioDto = { ...actualizarDto };

    if (datos.password) {
      datos.password = await this.hashearPassword(datos.password);
    } else {
      delete datos.password;
    }

    const usuario = await super.actualizar(id, datos);
    return this.ocultarPassword(usuario);
  }

  private async hashearPassword(password: string): Promise<string> {
    const sal = randomBytes(16).toString('hex');
    const hash = (await scrypt(password, sal, 64)) as Buffer;
    return `scrypt:${sal}:${hash.toString('hex')}`;
  }

  private ocultarPassword(usuario: Usuario): Usuario {
    const usuarioSeguro = { ...usuario } as Partial<Usuario>;
    delete usuarioSeguro.password;
    return usuarioSeguro as Usuario;
  }
}
