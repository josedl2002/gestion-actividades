/**
 * Módulo de autenticación.
 *
 * Agrupa toda la funcionalidad de login y JWT en un solo módulo.
 *
 * Componentes:
 * - AuthController: Endpoint POST /auth/login
 * - AuthService: Lógica de login (buscar usuario, bcrypt, JWT)
 * - JwtStrategy: Estrategia de validación de tokens
 *
 * Configuración JWT:
 * - Secret: viene de la variable de entorno JWT_SECRET
 * - Expiración: viene de JWT_EXPIRATION (default: 24h)
 * - Estrategia por defecto: passport-jwt
 *
 * El decorador @Global() hace que AuthService, JwtModule y PassportModule
 * estén disponibles en TODOS los módulos sin importar AuthModule.
 *
 * ¿Por qué es global?
 * - JwtAuthGuard se usa en muchos controllers (actividades, usuarios, etc.)
 * - Necesitan acceso a JwtModule y PassportModule para funcionar
 */
import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Global() // Hace que AuthService y JwtModule estén disponibles en toda la app
@Module({
  imports: [
    // Passport con JWT como estrategia por defecto
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // Configuración del módulo JWT con variables de entorno
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'), // Clave para firmar tokens
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRATION', '24h') as any, // Tiempo de vida del token
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],      // Endpoint de login
  providers: [AuthService, JwtStrategy], // Lógica de auth + estrategia JWT
  exports: [AuthService, JwtModule, PassportModule], // Disponible para otros módulos
})
export class AuthModule {}
