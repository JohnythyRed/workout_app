# 💪 Cvičení

Webová aplikace (PWA) pro společné plánování a zapisování tréninků ve dvou. Běží na vlastním serveru a nepoužívá žádnou AI ani externí služby (kromě doručování notifikací, viz níže).

## Funkce

- **Dva profily**, každý s vlastním přihlášením, které si telefon pamatuje rok. Každý má vlastní barvy, nastavení, váhy a statistiky.
- **Kalendář**: měsíční a týdenní pohled. U každého tréninku je barevně vidět, kdo cvičí (já, partner/ka, spolu), a pod dnem se postupně plní linka podle toho, kolik cviků už je odcvičeno.
- **Plánování tréninku**: datum, čas, kdo cvičí a cílené skupiny svalů (i víc najednou). Trénink jde opakovat každý týden ve vybrané dny až do zvoleného data, kopírovat i přesunout.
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

## Přístup mimo domácí síť: Tailscale (doporučeno)

**Pro upozornění nemusíte být k Tailscale připojení pořád.** Server posílá notifikace přes službu push v Androidu (Google), ne přes VPN. Telefon je proto dostane kdykoli, když má internet. Tailscale je potřeba jen ve chvíli, kdy appku otevíráte. Na Androidu ho stačí nechat běžet na pozadí (nastavení *Always-on VPN*), baterii skoro nežere.

Tailscale navíc zdarma zařídí **HTTPS adresu**. Bez ní nejde appku nainstalovat na plochu a nefungují notifikace.

1. Nainstalujte Tailscale na server: `curl -fsSL https://tailscale.com/install.sh | sh && sudo tailscale up`
2. V administraci Tailscale (DNS) zapněte **MagicDNS** a **HTTPS Certificates**.
3. Na serveru spusťte:
   ```bash
   sudo tailscale serve --bg 3000
   ```
   Appka pak běží na `https://<jméno-serveru>.<váš-tailnet>.ts.net`.
4. Na oba telefony nainstalujte appku Tailscale a přihlaste se stejným účtem, nebo partnera/ku pozvěte do svého tailnetu.
5. V Chromu otevřete HTTPS adresu, v menu zvolte **Přidat na plochu / Nainstalovat aplikaci** a v Profilu zapněte **Upozornění**.

Alternativa bez VPN je **Cloudflare Tunnel**. Ten ale potřebuje vlastní doménu (asi 250 Kč ročně) a appka pak bude veřejně na internetu, chráněná jen heslem.

## Vývoj

```bash
npm install
npm run dev        # http://localhost:5173
npm run build && node build
```

Technologie: SvelteKit (Svelte 5), SQLite (better-sqlite3) a web-push.
