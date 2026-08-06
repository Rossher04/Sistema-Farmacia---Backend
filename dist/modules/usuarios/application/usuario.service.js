"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsuarioService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const node_util_1 = require("node:util");
const base_service_1 = require("../../../common/base/base.service");
const usuario_repository_1 = require("../infrastructure/usuario.repository");
const scrypt = (0, node_util_1.promisify)(node_crypto_1.scrypt);
let UsuarioService = class UsuarioService extends base_service_1.BaseService {
    usuarioRepository;
    constructor(usuarioRepository) {
        super(usuarioRepository, 'Usuario');
        this.usuarioRepository = usuarioRepository;
    }
    async crear(crearDto) {
        const usuario = await this.usuarioRepository.crear({
            ...crearDto,
            password: await this.hashearPassword(crearDto.password),
        });
        return this.ocultarPassword(usuario);
    }
    async listar(paginacionDto) {
        const respuesta = await super.listar(paginacionDto);
        return {
            ...respuesta,
            datos: respuesta.datos.map((usuario) => this.ocultarPassword(usuario)),
        };
    }
    async buscarPorId(id) {
        const usuario = await super.buscarPorId(id);
        return this.ocultarPassword(usuario);
    }
    async actualizar(id, actualizarDto) {
        const datos = { ...actualizarDto };
        if (datos.password) {
            datos.password = await this.hashearPassword(datos.password);
        }
        else {
            delete datos.password;
        }
        const usuario = await super.actualizar(id, datos);
        return this.ocultarPassword(usuario);
    }
    async hashearPassword(password) {
        const sal = (0, node_crypto_1.randomBytes)(16).toString('hex');
        const hash = (await scrypt(password, sal, 64));
        return `scrypt:${sal}:${hash.toString('hex')}`;
    }
    ocultarPassword(usuario) {
        const usuarioSeguro = { ...usuario };
        delete usuarioSeguro.password;
        return usuarioSeguro;
    }
};
exports.UsuarioService = UsuarioService;
exports.UsuarioService = UsuarioService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [usuario_repository_1.UsuarioRepository])
], UsuarioService);
//# sourceMappingURL=usuario.service.js.map