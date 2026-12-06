# Zpěvník pro kapelu (hudba-app)

Prototyp: databáze písniček s akordy (ChordPro), zobrazení přes celou obrazovku s transpozicí, capo a auto-scrollem, playlisty s režimem „koncert“ a **živá session**, ve které celá kapela vidí stejnou písničku a pozici. Zadání: [Trello](https://trello.com/c/Zg9yYgxa).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Realtime (živý dotaz na řádek session; záložně dotaz každou 1 s – automaticky, když Realtime není dostupný, nebo vždy přes `LIVE_MODE=poll`). Hosting Vercel (`fra1`).

Vyzkoušení: na přihlašovací stránce stačí jméno `demo` a heslo `demo`; server je přeloží na demo účet `demo@zpevnik-demo.cz` a jeho heslo bere z env `DEMO_PASSWORD` (`lib/demo-account.ts`).

Každý uživatel, který ještě nemá vlastní playlist ani písničku, dostane po přihlášení jednou ukázková data: 2 playlisty z lidovek, 3 písničky ★ moje a poznámku (`lib/demo-data.ts`, značka v tabulce `demo_seeded`).

## Struktura

- `app/` – stránky a server actions (`app/actions.ts`), API pro živou session (`app/api/live`), `app/api/health`
- `components/` – zobrazení písničky, editor, playlist, koncert, živá session
- `lib/` – databáze (`db.ts`, `schema.ts`, `queries.ts`), přihlášení (`auth.ts`), ChordPro (`chordpro.ts`), Realtime (`realtime.ts`)
- `migrations/*.sql` + `scripts/migrate.mjs` – migrace (tabulka `_migrations`), `seed.sql` – 10 lidových písniček
- `proxy.ts` – přihlášení vyžadováno všude kromě úvodu, připojení ke session a health

## Spuštění

```bash
cp .env.example .env.local   # doplnit hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint
```

Tajemství pro session cookies se odvozuje z `DATABASE_URL` (viz `lib/auth.ts`), samostatná proměnná není potřeba.

## Nasazení (Vercel)

Projekt ve Vercelu napojený na repo, framework **Next.js** (nastavit výslovně), region funkcí `fra1`, build command `npm run vercel-build` (migrace + build; migrace běží jen pro produkci). Proměnné z `.env.example` jako *sensitive*. Seed jednorázově `npm run db:seed` (nebo obsah `seed.sql` v Neon SQL editoru). V Neonu musí být produkční adresa v *Auth → trusted domains* a v *Realtime → allowed origins*.

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; na Vercelu typ *plain*, prázdné = nikdo se nezaregistruje, přihlášení existujících účtů funguje dál). Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (URL `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth, *Settings → Better Auth → Webhooks*); kontrola v `app/api/auth` dává jen hezčí hlášku.

Záložně jde appka spustit z `Dockerfile` (migrace při startu).
