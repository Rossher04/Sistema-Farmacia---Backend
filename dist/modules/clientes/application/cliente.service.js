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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClienteService = void 0;
const common_1 = require("@nestjs/common");
const base_service_1 = require("../../../common/base/base.service");
const cliente_repository_1 = require("../infrastructure/cliente.repository");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const logs_cliente_entity_1 = require("../domain/logs-cliente.entity");
let ClienteService = class ClienteService extends base_service_1.BaseService {
    clienteRepository;
    logRepository;
    constructor(clienteRepository, logRepository) {
        super(clienteRepository, 'Cliente');
        this.clienteRepository = clienteRepository;
        this.logRepository = logRepository;
    }
    async crear(crearDto) {
        const nuevoCliente = await super.crear(crearDto);
        const fecha = new Date().toLocaleDateString('es-GT');
        const hora = new Date().toLocaleTimeString('es-GT');
        let descripcion = 'Cliente ' + nuevoCliente.nombre_cliente + ' generado el dia ' + fecha + 'a las ' + hora;
        await this.logRepository.save({
            descripcion: descripcion
        });
        return nuevoCliente;
    }
};
exports.ClienteService = ClienteService;
exports.ClienteService = ClienteService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(logs_cliente_entity_1.LogCliente)),
    __metadata("design:paramtypes", [cliente_repository_1.ClienteRepository,
        typeorm_2.Repository])
], ClienteService);
//# sourceMappingURL=cliente.service.js.map