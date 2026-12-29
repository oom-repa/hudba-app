# Zpěvník pro kapelu (hudba-app)

**Běží na:** https://hudba-app.vercel.app

Prototyp: databáze písniček s akordy (ChordPro), zobrazení přes celou obrazovku s transpozicí, capo a auto-scrollem, playlisty s režimem „koncert“ a **živá session**, ve které celá kapela vidí stejnou písničku a pozici.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Realtime (živý dotaz na řádek session; záložně dotaz každou 1 s – automaticky, když Realtime není dostupný, nebo vždy přes `LIVE_MODE=poll`). Hosting Vercel (`fra1`).

Vyzkoušení: na přihlašovací stránce tlačítka **Vyzkoušet jako …** pro každou roli (jedno kliknutí, bez hesla), ručně demo jméno (např. `kapelník Petr`, zkráceně `demo`) a heslo `demo`. Podrobně viz sekce [Demo](#demo) a stránka `/demo` v appce.

## Demo

Stejný text je v appce na stránce **O tomto demu** (`/demo`, odkaz v hlavičce i na přihlašovací stránce; zdroj `lib/demo-about.ts`).

Zpěvník pro kapelu: písničky s akordy u všech slok přes celou obrazovku, playlisty pro zkoušku i koncert a živá session, ve které celá kapela vidí stejnou písničku na stejném místě. Kapela si nahraje vlastní repertoár (i hromadně ze souborů) a sdílí ho mezi členy.

**Role v demu**
- **kapelník Petr** – vede kapelu Pod Lípou: spravuje společný repertoár a playlisty, hraje režim koncert a spouští živou session pro spoluhráče.
- **zpěvačka Eva** – členka kapely: vidí a upravuje stejné playlisty a repertoár jako kapelník, má vlastní poznámky a může sama spustit živou session.
- **host kapely** (bez účtu) – spoluhráč bez účtu: připojí se k běžící živé session kapely (kód `KAPELA`) a vidí stejnou písničku a pozici jako kapelník.

**Co je plně funkční**
- Knihovna písniček a hledání podle názvu a interpreta (i bez diakritiky), filtr „jen moje“.
- Editor písničky v ChordPro s živým náhledem a převodem textu s akordy nad řádky.
- Hromadný import: soubory .cho, .chopro, .txt nebo vložený text s víc písničkami, náhled a uložení jako soukromé nebo do kapely, rovnou i jako playlist.
- Zobrazení písničky: transpozice, capo, velikost písma, automatické posouvání, tmavý a světlý režim, celá obrazovka.
- Playlisty: řazení tažením nebo šipkami, režim koncert s velkým tlačítkem Další, náhodné pořadí.
- Kapely: založení, pozvánka odkazem, společný repertoár a playlisty, které upravují všichni členové.
- Živá session: šestimístný kód, připojení bez účtu, vedoucí přepíná písničky a posouvá text a ostatní vidí totéž (živě, nebo záložně s dotazem každou sekundu).
- Osobní poznámky k písničkám (vidí je jen autor) a zpětná vazba přímo z appky.

**Co je simulované nebo zatím chybí**
- Všechna data jsou vymyšlená: kapela Pod Lípou a její písničky, lidové písně v knihovně, playlisty a poznámky.
- Demo účty se přihlašují jedním klikem bez hesla; skutečná registrace je jen pro pozvané e-maily.
- Správa kapely je základní: chybí role, odebrání člena a odchod z kapely.
- Živá session nemá konec ani seznam připojených spoluhráčů.
- Záměrně chybí: přehrávání zvuku, noty a tabulatury, import z cizích databází akordů, platby.

**Ukázka za pět minut**
1. Klikni na „Vyzkoušet jako kapelník Petr“. V knihovně otevři „Píseň ze zkušebny“, transponuj o dva půltóny, zapni automatické posouvání a celou obrazovku.
2. V menu Kapely otevři kapelu Pod Lípou: společný repertoár a playlisty. Otevři playlist „Koncert – …“, spusť ▶ Koncert a klikej na Další.
3. Ve stejném playlistu spusť „📡 Živá session pro kapelu“. Na mobilu nebo v anonymním okně otevři úvodní stránku, zadej kód a přepínej písničky: druhé zařízení jde s tebou. Bez přípravy to ukáže i tlačítko „Vyzkoušet jako host kapely“.
4. V jiném prohlížeči klikni na „Vyzkoušet jako zpěvačka Eva“: vidí stejné playlisty kapely, přidá do nich písničku a kapelník ji uvidí. Poznámky má každý svoje.
5. V knihovně dej „📥 Hromadný import“, vlož pár písniček oddělených řádkem --- a ulož je rovnou jako playlist.

**Jak demo funguje technicky**
- Demo účty jsou v `lib/demo-account.ts` (jeden na roli). Tlačítko pošle demo jméno a heslo `demo`; server (`app/api/auth/[...path]`) ho přeloží na e-mail demo účtu a heslo odvozené z tajemství serveru (`DATABASE_URL`, záložně `DEMO_PASSWORD`; produkce i preview sdílí databázi i Neon Auth, takže heslo vyjde stejně). Když účet v Neon Auth ještě není, sám ho založí (demo e-maily jsou povolené i ve webhooku registrace). Funguje i na preview nasazeních.
- Obsah dema je v `lib/demo-content.ts` (kapela, její písničky, playlisty s daty relativně k dnešku, živá session `KAPELA`) a zakládá se při prvním přihlášení demo účtu (`lib/demo-data.ts`, user_id demo účtů v tabulce `demo_accounts`).
- Běžný nový uživatel, který ještě nemá vlastní playlist ani písničku, dostane po přihlášení jednou ukázková data: 2 playlisty z lidovek, 3 písničky ★ moje a poznámku (značka v tabulce `demo_seeded`).

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Appky na akordy jsou jen databáze: ukazují akordy jen u první sloky, využijí půl obrazovky a špatně hledají. Nepomáhají při samotném hraní a kapele pohromadě už vůbec ne. Výchozí potřeba: vybrat si oblíbené písničky, seřadit je do seznamu a při vystoupení je jednoduše proklikávat.

### Pro koho
Amatérské a poloprofesionální kapely, muzikanti hrající z tabletu nebo mobilu, sbory, táborové kytary.

### Co má appka dělat
- „Spotify pro muzikanty“: společná databáze písniček (text + akordy ve formátu ChordPro), ze které si každý uloží svůj repertoár.
- Editor písničky (název, interpret, tónina, capo, tempo) s živým náhledem; import vložením prostého textu s akordy nad řádky.
- Zobrazení písničky je jádro: akordy u všech slok, celá obrazovka, velké písmo, transpozice, přepočet capa, automatické posouvání, tmavý „pódiový“ režim.
- Playlisty: řazení, režim koncert (písnička přes celou obrazovku a velké tlačítko Další, gesto), náhodné přehrávání.
- Živá session je hlavní odlišení: z playlistu vznikne šestimístný kód, spoluhráči se připojí i bez účtu, vedoucí ovládá písničku a pozici a ostatní vidí totéž ve stejný čas. Každý si může transponovat pro svůj nástroj.
- Osobní poznámky k písničkám (vyhrávky, co kde hrát), vidí je jen autor.
- Rychlé hledání podle názvu a interpreta, filtr „jen moje“.

### Co záměrně není v rozsahu
- Import z cizích databází akordů ani jejich stahování (licence).
- Přehrávání zvuku, rozpoznávání akordů ze zvuku, noty a tabulatury.
- Platby, reklama, e-maily, nativní appka.

### Hotovo, když
1. Založím písničku, transponuju a spustím automatické posouvání přes celou obrazovku.
2. Sestavím playlist, hraju režim koncert a klikám Další.
3. Založím živou session, druhý prohlížeč se připojí kódem a vidí stejnou písničku i pozici.
4. Poznámky se ukládají každému zvlášť. Vše česky, funguje na mobilu.

### Kde je potenciál a co má prototyp ověřit
- Velké databáze akordů se nedají porazit rozsahem knihovny. Dají se porazit použitím: pódium a kapela. Živé sdílení v kapele nikdo pořádně nedělá a pódiové zpěvníky (OnSong, SongbookPro) jsou zastaralé.
- Obsah tvoří uživatelé vlastním repertoárem; import vlastního zpěvníku dává hodnotu hned a bez licenčního rizika.
- Ověřit: odehraje kapela podle appky zkoušku nebo koncert? Je živé sdílení důvod, proč ji chtějí všichni členové?
- Výdělek až podle zájmu (freemium); muzikanti jsou zvyklí neplatit.

### Rizika a hranice
- Texty a akordy písní jsou chráněné. Proto jen obsah od uživatelů, v seedu lidové písně.
- Studený start: prázdná databáze proti milionu písní u konkurence.
- Živé sdílení stojí na beta službě databáze; záložní režim dotazování po sekundě musí zůstat funkční.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Struktura

- `app/` – stránky a server actions (`app/actions.ts`), API pro živou session (`app/api/live`), zpětná vazba (`app/api/feedback`), `app/api/health`
- `components/` – zobrazení písničky, editor, playlist, koncert, živá session
- `lib/` – databáze (`db.ts`, `schema.ts`, `queries.ts`), přihlášení (`auth.ts`), ChordPro (`chordpro.ts`), Realtime (`realtime.ts`)
- `app/bands` – kapely (společný repertoár a playlisty, pozvánka `/bands/invite/<kód>`), `app/songs/import` – hromadný import (`lib/song-import.ts`)
- `app/demo` – stránka „O tomto demu“, `/demo/host` – host bez účtu do demo živé session
- `migrations/*.sql` + `scripts/migrate.mjs` – migrace (tabulka `_migrations`), `seed.sql` – 10 lidových písniček
- `proxy.ts` – přihlášení vyžadováno všude kromě úvodu, připojení ke session, stránky o demu, zpětné vazby a health

## Zpětná vazba

- Tlačítko **💬 Zpětná vazba** v hlavičce (i pro nepřihlášené; v koncertu a živé session schované, ať nepřekáží akordům): typ Chyba / Nápad / Dojem, text s diktováním, nepovinně „Kdo jste“.
- Po dohrání playlistu (tlačítko **Dohráno ✓** v koncertu i v živé session) se appka jednou za návštěvu zeptá „Dalo se podle toho hrát?“ (👍/👎 + věta); přiloží počet písniček, jestli šlo o živou session, režim spojení (realtime / dotazování) a roli.
- U písničky odkaz „Chyba v akordech / textu?“ s předvyplněným názvem.
- Samo se přiloží: stránka, verze (commit z `VERCEL_GIT_COMMIT_SHA`), účet a role, prohlížeč, velikost okna, poslední chyba z konzole. Odkaz `?od=jmeno` se uloží do cookie `od` a přidá se ke všemu, co člověk pošle.
- Ukládá se do tabulky `feedback` (`migrations/003_feedback.sql`) a s `FEEDBACK_GITHUB_TOKEN` i jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `hudba-app`. Token zůstává na serveru (`app/api/feedback`), obsah zpětné vazby do tohohle repa nepatří.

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
