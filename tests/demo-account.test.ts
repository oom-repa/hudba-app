import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoAccountPassword, findDemoAccount, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

const secret = "vymyslene-tajemstvi-pro-test";

test("každá role má vlastní demo účet s jiným e-mailem", () => {
  const emails = new Set(DEMO_ACCOUNTS.map((a) => a.email));
  const roles = new Set(DEMO_ACCOUNTS.map((a) => a.role));
  assert.equal(emails.size, DEMO_ACCOUNTS.length);
  assert.equal(roles.size, DEMO_ACCOUNTS.length);
});

test("demo jméno + heslo demo se přeloží na demo účet (bez ohledu na diakritiku a velikost)", () => {
  for (const login of ["kapelník Petr", " Kapelnik  petr ", "demo", "Demo"]) {
    const resolved = resolveDemoLogin(login, "demo", secret);
    assert.equal(resolved?.email, "kapelnik@zpevnik-demo.cz");
    assert.equal(resolved?.password, demoAccountPassword("kapelnik@zpevnik-demo.cz", secret));
  }
  assert.equal(resolveDemoLogin("zpěvačka Eva", "demo", secret)?.account.role, "clen");
});

test("heslo demo účtu je dlouhé, liší se mezi účty a závisí na tajemství", () => {
  const a = demoAccountPassword("kapelnik@zpevnik-demo.cz", secret);
  assert.ok(a.length >= 16);
  assert.notEqual(a, demoAccountPassword("zpevacka@zpevnik-demo.cz", secret));
  assert.notEqual(a, demoAccountPassword("kapelnik@zpevnik-demo.cz", "jine-tajemstvi"));
});

test("ostatní přihlášení zůstanou beze změny", () => {
  assert.equal(resolveDemoLogin("demo", "spatne", secret), null);
  assert.equal(resolveDemoLogin("jan@firma.cz", "demo", secret), null);
  assert.equal(resolveDemoLogin("demo", "demo", undefined), null);
  assert.equal(findDemoAccount("někdo jiný"), null);
});

test("demo e-maily se poznají", () => {
  assert.ok(isDemoEmail("zpevacka@zpevnik-demo.cz"));
  assert.ok(!isDemoEmail("jan@firma.cz"));
});
