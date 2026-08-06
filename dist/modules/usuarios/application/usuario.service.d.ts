import { BaseService } from '../../../common/base/base.service';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { RespuestaPaginada } from '../../../common/dto/respuesta-paginada.interface';
import { Usuario } from '../domain/usuario.entity';
import { UsuarioRepository } from '../infrastructure/usuario.repository';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
export declare class UsuarioService extends BaseService<Usuario, CreateUsuarioDto, UpdateUsuarioDto> {
    private readonly usuarioRepository;
    constructor(usuarioRepository: UsuarioRepository);
    crear(crearDto: CreateUsuarioDto): Promise<Usuario>;
    listar(paginacionDto: PaginacionDto): Promise<RespuestaPaginada<Usuario>>;
    buscarPorId(id: number): Promise<Usuario>;
    actualizar(id: number, actualizarDto: UpdateUsuarioDto): Promise<Usuario>;
    private hashearPassword;
    private ocultarPassword;
}
