"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeOrmConfig = void 0;
const config_1 = require("@nestjs/config");
exports.typeOrmConfig = {
    imports: [config_1.ConfigModule],
    inject: [config_1.ConfigService],
    useFactory: (config) => ({
        type: 'postgres',
        host: config.getOrThrow<String>('DB_HOST'),
        port: parseInt(config.getOrThrow<String>('DB_PORT'), 10),
        username: config.getOrThrow<String>('DB_USERNAME'),
        password: config.getOrThrow<String>('DB_PASSWORD'),
        database: config.getOrThrow<String>('DB_DATABASE'),
        schema: config.getOrThrow<String>('DB_SCHEMA'),
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNCHRONIZE', 'false') === 'true',
        logging: config.get('DB_LOGGING', 'false') === 'true',
    }),
};
//# sourceMappingURL=typeorm.config.js.map