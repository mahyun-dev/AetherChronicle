# Multiplayer foundation (presence preview only)

The existing solo RPG remains unchanged. This optional sandbox broadcasts anonymous character appearance and position in the same map at 10 Hz. It does NOT share monsters, combat, inventory, loot, accounts or saves. No progression is accepted by the server. Do not present it as a finished online RPG.

## Local test

Install the server separately with `npm --prefix server install` and run `npm --prefix server start`. In assets/config/network.json set presencePreview=true and endpoint=ws://localhost:8082/ws; run npm ci and npm run dev. Open two independent browser sessions. Default allowed origins are http://localhost:8081 and http://127.0.0.1:8081. Keep preview disabled on public builds until a TLS endpoint is configured. No paid hosting is required for local testing.

## Deployment

Upload generated dist contents to any static web host. Run the Node server on a VPS/Node-capable host, with HOST set to the private interface and a TLS reverse proxy for /ws, and set ALLOWED_ORIGINS to the exact HTTPS frontend origins (comma separated). Set endpoint to wss://your-server/ws in the frontend config. Public hosting, TLS, load tests and end-to-end runtime tests remain to be performed.

## Production roadmap

Move movement, NPCs and combat into a fixed-tick authoritative world server, then server-owned inventory, authentication and database transactions. Isolate solo saves from online accounts; do not trust client-side stats or rewards. Add reconnect state restoration, room limits and monitoring before release.
