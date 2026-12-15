import { createHash } from "node:crypto";

/**
 * Demo účty: jeden pro každou roli, přihlášení jedním klikem („Vyzkoušet jako …“) nebo
 * demo jménem a heslem `demo`. Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server
 * (app/api/auth/[...path]) přeloží demo jméno na e-mail demo účtu a heslo odvodí z tajemství
 * na serveru (`DATABASE_URL`, záložně env `DEMO_PASSWORD`). Účet, který ještě neexistuje,
 * server při prvním přihlášení sám založí; registrace ani heslo v kódu nejsou potřeba.
 */

export const DEMO_LOGIN_PASSWORD = "demo";
export const DEMO_DOMAIN = "zpevnik-demo.cz";

export type DemoRole = "kapelnik" | "clen";

export type DemoAccount = {
  role: DemoRole;
  /** Jméno pro přihlášení i zobrazení v appce. */
  name: string;
  email: string;
  /** Další jména, která se při přihlášení přeloží na tento účet. */
  aliases: string[];
  /** Jedna věta na přihlašovací stránce: co role v demu uvidí. */
  description: string;
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "kapelnik",
    name: "kapelník Petr",
    email: `kapelnik@${DEMO_DOMAIN}`,
    aliases: ["demo", "kapelnik", "petr"],
    description:
      "Vede kapelu Pod Lípou: spravuje společný repertoár a playlisty, hraje režim koncert a spouští živou session pro spoluhráče.",
  },
  {
    role: "clen",
    name: "zpěvačka Eva",
    email: `zpevacka@${DEMO_DOMAIN}`,
    aliases: ["zpevacka", "eva", "clen"],
    description:
      "Členka kapely: vidí a upravuje stejné playlisty a repertoár jako kapelník, má vlastní poznámky a může sama spustit živou session.",
  },
];

/** Role, která účet nepotřebuje: host živé session (připojí se kódem). */
export const DEMO_GUEST = {
  name: "host kapely",
  description: "Spoluhráč bez účtu: připojí se k běžící živé session kapely a vidí stejnou písničku a pozici jako kapelník.",
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

/** Demo účet podle demo jména (bez ohledu na diakritiku a velikost písmen) nebo e-mailu. */
export function findDemoAccount(login: string): DemoAccount | null {
  const key = normalize(login);
  return (
    DEMO_ACCOUNTS.find((a) => normalize(a.name) === key || a.email === key || a.aliases.includes(key)) ?? null
  );
}

export function isDemoEmail(email: string | null | undefined): boolean {
  return Boolean(email && DEMO_ACCOUNTS.some((a) => a.email === email.trim().toLowerCase()));
}

export function demoAccountByEmail(email: string | null | undefined): DemoAccount | null {
  return DEMO_ACCOUNTS.find((a) => a.email === email?.trim().toLowerCase()) ?? null;
}

/** Skutečné heslo demo účtu v Neon Auth, odvozené z tajemství serveru (v kódu ani v repu není). */
export function demoAccountPassword(email: string, secret: string): string {
  return createHash("sha256").update(`${secret}:demo-ucet:${email}`).digest("base64url").slice(0, 32);
}

/** Demo jméno + heslo `demo` → e-mail a skutečné heslo demo účtu; jinak null (běžné přihlášení). */
export function resolveDemoLogin(
  login: string,
  password: string,
  secret: string | undefined,
): { account: DemoAccount; email: string; password: string } | null {
  if (!secret || password !== DEMO_LOGIN_PASSWORD) return null;
  const account = findDemoAccount(login);
  return account ? { account, email: account.email, password: demoAccountPassword(account.email, secret) } : null;
}

/**
 * Tajemství pro hesla demo účtů: `DATABASE_URL` (stejná pro produkci i preview, které sdílí
 * jednu databázi a jeden Neon Auth; jinak by se účet založený v jednom prostředí v druhém
 * nepřihlásil), záložně `DEMO_PASSWORD`.
 */
export function demoSecret(env: Record<string, string | undefined> = process.env): string | undefined {
  return env.DATABASE_URL || env.DEMO_PASSWORD || undefined;
}
