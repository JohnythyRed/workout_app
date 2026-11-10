# 💪 Cvičení

Webová aplikace (PWA) pro společné plánování a zapisování tréninků ve dvou. Běží na vlastním serveru a nepoužívá žádnou AI ani externí služby (kromě doručování notifikací, viz níže).

## Funkce

- **Dva profily**, každý s vlastním přihlášením, které si telefon pamatuje rok. Každý má vlastní barvy, nastavení, váhy a statistiky.
- **Kalendář**: měsíční a týdenní pohled. U každého tréninku je barevně vidět, kdo cvičí (já, partner/ka, spolu), a pod dnem se postupně plní linka podle toho, kolik cviků už je odcvičeno.
- **Týdenní rozvrh**: pravidelné tréninky (den v týdnu, čas, kdo, skupiny svalů, cviky). Appka je sama doplňuje do kalendáře na 8 týdnů dopředu. Jeden den jde vynechat nebo upravit, aniž by se změnil rozvrh.
- **Jednorázové tréninky**: libovolný den, se skupinami svalů dle volby. Tlačítko „Doplnit cviky“ k nim samo vybere cviky z knihovny (doma / posilovna).
- **Šablony** hotových tréninků. Trénink se dá uložit jako šablona a podle šablony naplánovat jedním kliknutím.
- **Knihovna cviků** ve třech úrovních: oblast těla → skupina svalů → cvik. Jeden cvik může patřit do více skupin. Je předvyplněná zhruba padesáti cviky, které se dají upravit nebo smazat.
  - Typ cviku: s váhou, s vlastní vahou, nebo na čas. U jednoručních cviků se zapisuje váha jedné činky.
  - Cvik je pro oba, jen pro mě, nebo jen pro partnera/ku.
  - Video jako nahraný soubor nebo odkaz na YouTube, který se přehraje přímo v appce. K tomu text a obrázky.
  - Pořadí a viditelnost videa, textu a obrázků jde nastavit globálně v profilu, nebo zvlášť pro každý cvik.
  - Vybavení u cviku a filtr „doma / posilovna“.
- **Cvičení**:
  - Souhrnný checklist vybavení před tréninkem.
  - Odškrtávání sérií i celých cviků. Den se sám označí jako hotový, když jsou odškrtnuté všechny cviky.
  - Zápis série × opakování × váha (krok 0,5 kg).
  - Zobrazí se, co jsi zvládl/a minule, a tlačítko „stejně jako minule“.
  - Doporučená váha podle cílové váhy, 1RM nebo minulého výkonu.
  - Rozcvičkové série (50 % × 10, 70 % × 5, 85 % × 2).
  - Supersérie (dají se vypnout v profilu).
  - Časovač pauzy, výchozí 90 s, se zvukem a vibrací. Délka je buď globální, nebo nastavená u každého cviku.
  - Během tréninku nezhasne displej.
- **1RM a cíle**: u každého cviku zadáš maximum na 1 opakování, cílovou váhu a cílová opakování. Appka z toho dopočítá:
  - doporučenou pracovní váhu (Epleyho vzorec),
  - odhad 1RM z tvých záznamů,
  - kolik chybí do cíle,
  - tabulku vah podle % 1RM.
- **Statistiky**:
  - série týdnů v řadě a počty tréninků,
  - objem po týdnech,
  - kdy jsi naposledy trénoval/a kterou skupinu svalů (s upozorněním na zanedbané partie),
  - osobní rekordy s hláškou „🎉 nový rekord“,
  - porovnání, kdo letos odcvičil víc,
  - grafy vývoje u každého cviku.
- **Povzbuzení partnera**: když jeden dokončí trénink, druhému přijde upozornění. Na úvodní stránce může jedním klepnutím poslat 💪 🔥 👏 a odesílateli se reakce ukáže. Společný měsíční cíl („12 tréninků spolu“) nastavíte v Profilu.
- **Hodnocení náročnosti**: po tréninku *Lehké / Akorát / Na doraz*. Po lehkém tréninku appka příště navrhne vyšší váhu, po tréninku na doraz stejnou. Po třech trénincích za sebou na doraz nabídne odlehčovací týden (doporučené váhy na 60 %).
- **Váha a tělesné míry** (pas, boky, hrudník, paže, stehno) s grafem.
- **Upozornění** X minut před tréninkem (výchozí 30). Obsahuje i seznam vybavení, které si máš připravit.
- **Vzhled**: hlavní barva, případně přechod dvou barev (shora, zleva nebo z kteréhokoli rohu). Barvy tlačítek, rámečků a textu se z ní dopočítají tak, aby měl text vždy dostatečný kontrast (WCAG).
- **Zálohy**: databáze se automaticky zálohuje jednou týdně do `data/backups` (drží se posledních 12). V profilu jde zálohu vytvořit ručně nebo stáhnout.

## Spuštění na serveru (Docker)

```bash
git clone <tento repozitář> cviceni && cd cviceni
docker compose up -d --build
```

Appka poběží na `http://<ip-serveru>:3000`. Při prvním otevření si vytvoříte oba profily.

Všechna data jsou ve složce `./data`:

- `workout.db`: databáze
- `uploads/`: videa a obrázky
- `backups/`: týdenní zálohy databáze

Týdenní záloha pokrývá jen databázi. Pokud chcete mít v záloze i videa, zálohujte celou složku `data` (např. `rsync` nebo cronem na serveru).

Aktualizace na novou verzi:

```bash
git pull && docker compose up -d --build
```

## Přístup přes Tailscale (doma i venku)

Appka je zvenku dostupná **jen přes Tailscale**. Port 3000 je navázaný na server samotný (`127.0.0.1`), takže přes IP adresu v domácí síti ji neotevřete. Díky tomu ale jde bezpečně přihlašovat automaticky podle Tailscale účtu. Když jste doma, Tailscale spojí telefon se serverem napřímo přes wifi a provoz nejde přes internet.

**Upozornění chodí i bez zapnutého Tailscale.** Server je posílá přes službu push v Androidu (Google), ne přes VPN. Tailscale je potřeba jen ve chvíli, kdy appku otevíráte. Na Androidu ho stačí nechat zapnutý napořád (Nastavení → Síť → VPN → Tailscale → *Vždy zapnutá VPN*). Běžný internet přes domov nejde, pokud nezapnete funkci *Exit node*.

1. Nainstalujte Tailscale na server: `curl -fsSL https://tailscale.com/install.sh | sh && sudo tailscale up`
2. V administraci Tailscale (DNS) zapněte **MagicDNS** a **HTTPS Certificates**.
3. Na serveru spusťte:
   ```bash
   sudo tailscale serve --bg 3000
   ```
   Appka pak běží na `https://<jméno-serveru>.<váš-tailnet>.ts.net`.
4. **Každý z vás potřebuje vlastní Tailscale účet.** Partnera/ku pozvěte do své sítě jako uživatele (administrace → Users → Invite). Kdyby oba telefony byly přihlášené stejným účtem, appka by vás nerozlišila.
5. V Chromu otevřete HTTPS adresu, v menu zvolte **Přidat na plochu / Nainstalovat aplikaci**. Poprvé se přihlaste heslem a v **Profilu** klepněte na „Použít <váš e-mail>“. Od té doby vás appka přihlásí sama. Pak v Profilu zapněte **Upozornění**.

Bezpečnost: zapněte dvoufázové ověření na účtu, kterým se do Tailscale přihlašujete (Google apod.). Funkci *subnet router* na serveru nezapínejte, appka ji nepotřebuje.

## Vývoj

```bash
npm install
npm run dev        # http://localhost:5173
npm run build && node build
```

Technologie: SvelteKit (Svelte 5), SQLite (better-sqlite3) a web-push.
