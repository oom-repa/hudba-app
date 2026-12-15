/**
 * Text stránky „O tomto demu“ (app/demo/page.tsx). Stejný text je v README, sekce „Demo“.
 */

export const DEMO_PURPOSE =
  "Zpěvník pro kapelu: písničky s akordy u všech slok přes celou obrazovku, playlisty pro zkoušku i koncert a živá session, ve které celá kapela vidí stejnou písničku na stejném místě. Kapela si nahraje vlastní repertoár (i hromadně ze souborů) a sdílí ho mezi členy.";

export const DEMO_WORKS = [
  "Knihovna písniček a hledání podle názvu a interpreta (i bez diakritiky), filtr „jen moje“.",
  "Editor písničky v ChordPro s živým náhledem a převodem textu s akordy nad řádky.",
  "Hromadný import: soubory .cho, .chopro, .txt nebo vložený text s víc písničkami, náhled a uložení jako soukromé nebo do kapely, rovnou i jako playlist.",
  "Zobrazení písničky: transpozice, capo, velikost písma, automatické posouvání, tmavý a světlý režim, celá obrazovka.",
  "Playlisty: řazení tažením nebo šipkami, režim koncert s velkým tlačítkem Další, náhodné pořadí.",
  "Kapely: založení, pozvánka odkazem, společný repertoár a playlisty, které upravují všichni členové.",
  "Živá session: šestimístný kód, připojení bez účtu, vedoucí přepíná písničky a posouvá text a ostatní vidí totéž (živě, nebo záložně s dotazem každou sekundu).",
  "Osobní poznámky k písničkám (vidí je jen autor) a zpětná vazba přímo z appky.",
];

export const DEMO_SIMULATED = [
  "Všechna data jsou vymyšlená: kapela Pod Lípou a její písničky, lidové písně v knihovně, playlisty a poznámky.",
  "Demo účty se přihlašují jedním klikem bez hesla; skutečná registrace je jen pro pozvané e-maily.",
  "Správa kapely je základní: chybí role, odebrání člena a odchod z kapely.",
  "Živá session nemá konec ani seznam připojených spoluhráčů.",
  "Záměrně chybí: přehrávání zvuku, noty a tabulatury, import z cizích databází akordů, platby.",
];

export const DEMO_STEPS = [
  "Klikni na „Vyzkoušet jako kapelník Petr“. V knihovně otevři „Píseň ze zkušebny“, transponuj o dva půltóny, zapni automatické posouvání a celou obrazovku.",
  "V menu Kapely otevři kapelu Pod Lípou: společný repertoár a playlisty. Otevři playlist „Koncert – …“, spusť ▶ Koncert a klikej na Další.",
  "Ve stejném playlistu spusť „📡 Živá session pro kapelu“. Na mobilu nebo v anonymním okně otevři úvodní stránku, zadej kód a přepínej písničky: druhé zařízení jde s tebou. Bez přípravy to ukáže i tlačítko „Vyzkoušet jako host kapely“.",
  "V jiném prohlížeči klikni na „Vyzkoušet jako zpěvačka Eva“: vidí stejné playlisty kapely, přidá do nich písničku a kapelník ji uvidí. Poznámky má každý svoje.",
  "V knihovně dej „📥 Hromadný import“, vlož pár písniček oddělených řádkem --- a ulož je rovnou jako playlist.",
];
