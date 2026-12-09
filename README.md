# Ruleta Multicom (v2)

Ruleta para la rifa de la Cena Navideña Multicom. React + TypeScript + Vite, Supabase (auth, base de datos y realtime), deploy en Vercel.

## Cómo funciona

- `/pantalla`: lo que se proyecta. Solo muestra la ruleta con todos los nombres, el premio actual y los últimos ganadores. Es de solo lectura y se actualiza en tiempo real.
- `/control`: se abre en el celular, pide usuario y contraseña. Desde aquí se gira, se confirma o descarta al ganador, se editan tandas, premios y personas, y se exporta el historial.
- Las tandas y los filtros viven solo en la tabla privada (`sorteo_privado`), protegida con RLS para admins. La pantalla lee `sorteo_pantalla`, que nunca trae tandas ni filtros.
- El ganador se elige con `crypto.getRandomValues` (sin sesgo) ANTES de animar, solo entre los nombres elegibles de la tanda activa. La animación solo aterriza en ese gajo.

## Correr en local

1. `npm install`
2. Copia `.env.example` a `.env` y llena:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   VITE_DOMINIO_USUARIO=example.com
   ```
3. `npm run dev` y abre `http://localhost:5173/pantalla` y `http://localhost:5173/control`.
4. Tests: `npm test`. Build: `npm run build`.

## Login

En "Usuario o correo" escribe el correo completo de tu usuario de Supabase. Si escribes solo un nombre, se convierte en `nombre@VITE_DOMINIO_USUARIO`.

Para agregar otro admin: crea el usuario en Supabase (Authentication > Users) y luego:

```sql
insert into public.admins (user_id) values ('<uuid del usuario>');
```

## Durante el evento

1. Proyector: abre `/pantalla`, haz clic en "Clic para activar sonido" y presiona `F` para pantalla completa.
2. Celular: abre `/control`, entra, revisa que la tanda y el premio sean los correctos.
3. Girar. Cuando aparezca el ganador: "Confirmar" si está, "No está" para descartar y volver a girar.

## Estructura

- `src/domain`: lógica pura (sorteo, reducer, proyección a pantalla). Sin React ni Supabase, por eso es fácil de testear.
- `src/data`: cliente de Supabase y repositorio (lecturas, escrituras y suscripciones).
- `src/hooks`: sesión, estado del control, pantalla en vivo y sonido.
- `src/components`, `src/pages`, `src/control`: UI.
