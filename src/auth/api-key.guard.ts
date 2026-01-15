import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{ headers: Record<string, string> }>();
    const headerKey = request.headers?.['x-api-key'];

    const envKeys = (process.env.API_KEYS || '')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (!envKeys.length) {
      throw new UnauthorizedException('API_KEYS no configurado');
    }

    if (!headerKey || !envKeys.includes(headerKey)) {
      throw new UnauthorizedException('API Key inválida o ausente');
    }
    return true;
  }
}
