# 🧱 BloxLand 3D (versión pública)

Mini-Roblox en 3D: menú de juegos, avatares de bloques, chat filtrado, Shift Lock y multijugador con salas por código.
Cualquiera entra con una URL normal: **sin cuentas, sin invitaciones**.

## Probar en tu computador
```bash
npm install
npm start        # abre http://localhost:3000
```

## Publicarlo en internet (≈5 minutos, gratis)
Necesitas un hosting que ejecute Node.js y permita WebSockets. Opción recomendada: **Render**.

1. Sube esta carpeta a un repositorio de GitHub.
2. En https://render.com → **New → Web Service** → elige tu repositorio.
3. Configura: **Runtime** Node · **Build Command** `npm install` · **Start Command** `npm start`.
4. Elige el plan **Free** y pulsa **Create**. Render te da una URL pública `https://tu-juego.onrender.com`.

Esa URL es la que compartes con cualquiera. Funcionan igual **Railway**, **Fly.io** (incluye `Dockerfile`) o cualquier VPS.
Nota: el plan gratuito de Render se "duerme" tras unos minutos sin visitas; la primera carga tarda ~30 s.

## Cómo funciona
- `public/index.html`: el juego (Three.js desde CDN).
- `server.js`: sirve la página y retransmite posiciones/chat por WebSocket (`/ws`) entre los jugadores de cada sala.
- Sala pública = `lobby`. Sala privada = código de 5 letras (`bx-CODIGO`).
- Límites: 40 jugadores por sala, 8 conexiones por IP, validación de tamaño y de campos.

## Recomendaciones antes de abrirlo a desconocidos
- El filtro de nombres/chat es una lista básica en español e inglés (en el cliente de cada jugador). Para público abierto conviene moderación adicional en el servidor.
- Si lo usas con menores, revisa la normativa de privacidad y de protección de menores de tu país.
