# Entorno De Desarrollo

## Servicios Locales

El proyecto ahora incluye un entorno local basado en `docker compose` para acelerar el desarrollo del MVP.

Servicios disponibles:

- `postgres`: base de datos principal del sistema
- `adminer`: interfaz web para inspeccionar tablas y datos

## Puertos

- `API`: `3010`
- `Frontend web`: `5173`
- `PostgreSQL`: `5433`
- `Adminer`: `8081`

## Levantar Infraestructura

Desde la raiz del proyecto:

```bash
npm run infra:up
```

Para bajar los servicios:

```bash
npm run infra:down
```

Para ver logs:

```bash
npm run infra:logs
```

## Variables Del Backend

Archivo: `apps/api/.env`

Valores base:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/magister?schema=public"
PORT=3010
```

## Migraciones Y Seed

Generar cliente Prisma:

```bash
cd apps/api
npm run prisma:generate
```

Crear o aplicar migraciones:

```bash
cd apps/api
npx prisma migrate dev --name init
```

Cargar datos semilla:

```bash
cd apps/api
npm run prisma:seed
```

La semilla actual crea:

- roles base
- procedimientos iniciales
- dentistas de ejemplo
- pacientes de ejemplo

## Ejecutar El Backend

```bash
npm run dev:api
```

Health check:

```bash
curl http://localhost:3010/api/health
```

## Ejecutar El Frontend

```bash
npm run dev:web
```

Preview local:

- `http://localhost:5173/`

## Endpoints Base Del MVP

### Pacientes

- `GET /api/patients`
- `POST /api/patients`
- `GET /api/patients/:id`
- `PATCH /api/patients/:id`

### Dentistas

- `GET /api/dentists`
- `POST /api/dentists`
- `GET /api/dentists/:id`
- `PATCH /api/dentists/:id`

### Procedimientos

- `GET /api/procedures`
- `POST /api/procedures`
- `GET /api/procedures/:id`
- `PATCH /api/procedures/:id`

### Citas

- `GET /api/appointments`
- `POST /api/appointments`
- `GET /api/appointments/:id`
- `PATCH /api/appointments/:id/reschedule`
- `PATCH /api/appointments/:id/cancel`
- `GET /api/appointments/agenda/day`

## Flujo Recomendado Para Probar

1. Levantar infraestructura con `npm run infra:up`
2. Ejecutar migraciones
3. Ejecutar `npm run prisma:seed`
4. Levantar API con `npm run dev:api`
5. Consultar `GET /api/patients`, `GET /api/dentists` y `GET /api/procedures`
6. Crear una cita con `POST /api/appointments`
7. Revisar agenda diaria con `GET /api/appointments/agenda/day`
