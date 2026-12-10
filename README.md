# Portea Piscinas

App web (móvil y ordenador) de **PORTEA LABS SL** para empresas y autónomos de mantenimiento de piscinas de toda España.
Misma base técnica que Portea (repositorio `gestion-transportes`): Next.js 16, Prisma 7, PostgreSQL (Supabase en Frankfurt) y Vercel.

Dirección provisional: `piscinas.portealabs.com`. Color de marca: naranja Portea `#EE6A1F`.

## Plan de la primera versión

1. **Semana 1 (hecha):** clientes, piscinas y rutas.
2. Semana 2: «mi ruta de hoy» y parte de visita con fotos, desde el móvil.
3. Semana 3: aviso al propietario (WhatsApp o correo) y libro de registro de Sanidad en PDF (RD 742/2013).
4. Semana 4: productos, factura mensual y avisos.
5. Semana 5: alta con prueba gratis y cobro con Stripe, versión de demostración, web y pruebas con piscineros.

## Qué hace ya

- **Entrar y multiempresa** (como Portea): email y contraseña, sesión de 12 h firmada, roles *Administración*, *Oficina* y *Técnico*.
  Cada empresa solo ve sus datos: `db` (src/lib/db.ts) limita **cada consulta** a la empresa de la sesión y rechaza enlazar datos
  de otra empresa (reglas en `src/lib/empresa/alcance.ts`; una prueba comprueba que ninguna tabla nueva se queda sin regla).
  La base de datos rechaza un alta sin empresa (`falta_empresa()`).
- **Alta con prueba gratis** (`/alta`, cerrada mientras `ALTA_EMPRESAS` no valga `1`): 30 días sin tarjeta, plan Autónomo
  (29 €/mes, 1 técnico y 60 piscinas) o Equipo (49 €/mes, hasta 5 técnicos). Precios provisionales en `src/lib/empresa/suscripcion.ts`.
  Al acabar la prueba sin pagar, los datos se guardan y la app lleva a `/suscripcion`. El cobro con Stripe llega en la semana 5.
- **Clientes**: particulares, comunidades, hoteles y clubes, con contacto y canal de aviso (WhatsApp, correo o ninguno).
- **Piscinas**: dirección (el código postal rellena población y provincia, datos del INE), tipo (privada, comunitaria, hotel o
  pública: las tres últimas llevan libro de registro), volumen, tratamiento, equipo, acceso (llave, código…), cuota mensual y
  días de visita con su técnico. Se sitúan solas en el mapa (openrouteservice con `OPENROUTESERVICE_API_KEY` o, sin clave,
  Nominatim de OpenStreetMap); si el punto no es exacto se pegan las coordenadas o un enlace de Google Maps.
- **Rutas** (`/rutas`): cuadro de la semana por técnico y día; cada ruta con su orden (subir, bajar, quitar, añadir), mapa con
  las paradas numeradas, «Ordenar por cercanía» (vecino más cercano + 2-opt, desde la base de la empresa), copiar a otro día y
  enlace a Google Maps (por tramos de 10 paradas).
- **Mi ruta de hoy** (`/tecnico`, en el móvil): las piscinas del día en orden con el acceso y botones a Google Maps, Waze,
  llamar y WhatsApp. El parte de visita llega en la semana 2.
- **Sanidad (RD 742/2013)** (`src/lib/sanidad`):
  - *Cierre del vaso (art. 12)*: un parte con situación de cierre del anexo I saca el comunicado en PDF (valores, motivo,
    medidas correctoras, pasos y firmas) con una segunda hoja «Piscina cerrada al baño» para colgar (art. 14.b).
  - *Incidencias (art. 13)*: ahogamientos, lesiones, quemaduras, electrocución… se registran en la ficha de la piscina y
    sacan la notificación con los 14 datos del anexo V (sin nombres de los afectados). Se marca cuándo y a quién se
    notificó; las pendientes salen en el panel.
- **Técnicos, usuarios y empresa** (base de las rutas en el mapa).

## Puesta en marcha

Requisitos: Node.js 22 y PostgreSQL 16.

```bash
cp .env.example .env          # y edita los valores
npm install
npx prisma migrate deploy
npx prisma generate
npm run build && npm start    # la primera visita pide crear el administrador
```

Datos de ejemplo (empresa de la costa de Girona con 2 técnicos, 8 clientes y 10 piscinas):
`ADMIN_EMAIL=demo@portealabs.com ADMIN_PASSWORD='contraseña-larga' npm run db:seed`.

En Vercel (`vercel-build`) las migraciones solo se aplican al publicar en producción (`scripts/migrar.mjs`), y después se cierra
la API pública de Supabase en todas las tablas (`scripts/cerrar-api-publica.sql`).

## Pruebas

```bash
npm test           # multiempresa, suscripción, rutas, códigos postales
npm run typecheck
```
