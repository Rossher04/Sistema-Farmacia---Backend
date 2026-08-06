"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const cliente_service_1 = require("./application/cliente.service");
const cliente_entity_1 = require("./domain/cliente.entity");
const logs_cliente_entity_1 = require("./domain/logs-cliente.entity");
const cliente_repository_1 = require("./infrastructure/cliente.repository");
const cliente_controller_1 = require("./presentation/cliente.controller");
let ClientesModule = class ClientesModule {
};
exports.ClientesModule = ClientesModule;
exports.ClientesModule = ClientesModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([cliente_entity_1.Cliente, logs_cliente_entity_1.LogCliente])],
        controllers: [cliente_controller_1.ClienteController],
        providers: [cliente_service_1.ClienteService, cliente_repository_1.ClienteRepository],
        exports: [cliente_service_1.ClienteService, cliente_repository_1.ClienteRepository],
    })
], ClientesModule);
//# sourceMappingURL=clientes.module.js.map