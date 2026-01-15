# contactship-mini

Microservicio en NestJS para gestionar leads con PostgreSQL (Prisma), Redis (cache), Bull (colas), scheduler (CRON), y una integración de IA (Groq) para generar `summary` y `next_action`.

## Stack

- NestJS 11 + TypeScript
- Prisma 7 + PostgreSQL (SUPABASE)
- Redis (ioredis) + Bull v4
- Scheduler (@nestjs/schedule)
- Groq SDK (modelo: `llama-3.1-8b-instant`)

## Requisitos previos

- Docker + Docker Compose
- Node 18+

## Configuración

1) Copiar variables de entorno

```bash
cp .env.example .env
```

Revisar: `DATABASE_URL`, `REDIS_HOST/PORT`, `GROQ_API_KEY`, `API_KEYS`.

2) Levantar Postgres y Redis con Docker

```bash
docker-compose up -d
```

3) Instalar dependencias y generar cliente Prisma

```bash
npm install
npx prisma generate
npx prisma migrate dev -n init
```

4) Ejecutar la app

```bash
npm run start:dev
```

La API corre en `http://localhost:${PORT|3000}`.

## Autenticación

- Autenticación por API Key global (guard): enviar cabecera `x-api-key`.
- Valores válidos en `API_KEYS` (separados por coma), p.ej. `local-key-123`.
- Rutas públicas: `GET /` (salud) y `GET /leads` (listado). El resto requiere API Key.

Ejemplo cURL con API Key:

```bash
curl -H "x-api-key: local-key-123" http://localhost:3000/leads/ID
```

## Endpoints

- POST `/create-lead` (alias de compatibilidad) [protegido]
- POST `/leads` [protegido] – crea lead manualmente.
- GET `/leads` [público] – lista con paginación y filtros (cache por 5 min).
- GET `/leads/:id` [protegido] – detalle (cache por 5 min).
- POST `/leads/:id/summarize` [protegido] – genera y persiste `{ summary, next_action }`.
- POST `/sync/randomuser?results=10` [protegido] – sincroniza 10 leads, deduplica por email y encola resumen.

Parámetros de listado (`GET /leads`): `page`, `limit`, `search`, `gender`, `source`.

## Cache

- Redis cache-aside en `LeadsService`.
- Claves: `lead:{id}` para detalle y una clave compuesta para listados.
- Invalida en update/remove/summarize.

## Colas y CRON

- Cola `lead-summary` (Bull). Job: `summarize-lead`.
- Processor: procesa cada lead encolado y llama a IA para persistir `summary` y `next_action`.
- CRON cada 2 horas importa 10 leads de `randomuser.me`, evita duplicados y encola resumen.

## IA

- Proveedor: Groq (`GROQ_API_KEY`). Modelo: `llama-3.1-8b-instant`.
- Respuesta estrictamente: `{ summary: string, next_action: string }`.

## Pruebas rápidas

```bash
# Crear lead
curl -X POST http://localhost:3000/leads \
  -H "Content-Type: application/json" \
  -H "x-api-key: local-key-123" \
  -d '{"email":"demo@example.com","firstName":"Demo","lastName":"User"}'

# Listar (público)
curl http://localhost:3000/leads

# Detalle (protegido)
curl -H "x-api-key: local-key-123" http://localhost:3000/leads/{id}

# Generar resumen IA
curl -X POST -H "x-api-key: local-key-123" http://localhost:3000/leads/{id}/summarize

# Sincronizar randomuser
curl -X POST -H "x-api-key: local-key-123" "http://localhost:3000/sync/randomuser?results=10"
```

### Postman

Se incluye una colección y un environment listos para importar en Postman:

- Colección: postman/contactship-mini.postman_collection.json
- Environment: postman/contactship-mini.local.postman_environment.json

Una vez importados, ajusta la variable `leadId` cuando tengas un ID concreto y, si cambiaste tu API Key, actualiza `apiKey`. 
