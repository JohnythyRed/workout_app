// Výchozí sada: oblasti → skupiny svalů → cviky, a vybavení.
// Vše lze v aplikaci upravit nebo smazat.

const EQUIPMENT = [
	// [název, doma, posilovna]
	['Velká činka (osa)', 0, 1],
	['Kotouče', 0, 1],
	['Jednoruční činky', 1, 1],
	['Kettlebell', 1, 1],
	['Lavička', 1, 1],
	['Polohovatelná lavička', 0, 1],
	['Stojany na dřep (rack)', 0, 1],
	['Hrazda', 1, 1],
	['Bradla', 0, 1],
	['Kladka / kabel', 0, 1],
	['Leg press', 0, 1],
	['Stroj na předkopávání / zakopávání', 0, 1],
	['Stroj na lýtka', 0, 1],
	['Odporová guma', 1, 1],
	['Podložka', 1, 1],
	['Švihadlo', 1, 1],
	['Stepper / krabice', 1, 1],
	['Ab roller (kolečko)', 1, 1]
];

const AREAS = {
	'Horní část těla': ['Hrudník', 'Záda – široký sval zádový', 'Záda – trapézy a střed', 'Ramena – přední', 'Ramena – boční a zadní', 'Biceps', 'Triceps', 'Předloktí'],
	'Dolní část těla': ['Kvadricepsy', 'Hamstringy', 'Hýždě', 'Lýtka', 'Přitahovače / odtahovače'],
	'Střed těla': ['Přímý břišní sval', 'Šikmé břišní svaly', 'Spodní záda'],
	'Celé tělo / kardio': ['Celé tělo', 'Kardio']
};

// [název, typ, jednoruční, skupiny[], vybavení[], popis]
const EXERCISES = [
	// Hrudník
	['Bench press', 'weight', 0, ['Hrudník', 'Triceps', 'Ramena – přední'], ['Velká činka (osa)', 'Kotouče', 'Lavička'], 'Leh na lavičce, lopatky stažené k sobě a dolů, chodidla pevně na zemi. Osu spouštěj kontrolovaně na spodní část hrudníku, lokty asi 45° od těla, a vytlač nahoru.'],
	['Tlaky s jednoručkami na rovné lavičce', 'weight', 1, ['Hrudník', 'Triceps'], ['Jednoruční činky', 'Lavička'], 'Činky drž nad hrudníkem, spouštěj do strany hrudníku s lokty mírně pod úrovní ramen, vytlač zpět nahoru a nahoře je přibliž k sobě.'],
	['Tlaky s jednoručkami na šikmé lavičce', 'weight', 1, ['Hrudník', 'Ramena – přední'], ['Jednoruční činky', 'Polohovatelná lavička'], 'Lavička na 30–45°. Stejný pohyb jako na rovné lavičce, cílí více na horní část hrudníku.'],
	['Rozpažky s jednoručkami', 'weight', 1, ['Hrudník'], ['Jednoruční činky', 'Lavička'], 'Lokty mírně pokrčené a zamčené v tomto úhlu. Paže spouštěj obloukem do stran, dokud necítíš protažení hrudníku, a vrať se stejnou cestou.'],
	['Kliky', 'bodyweight', 0, ['Hrudník', 'Triceps'], ['Podložka'], 'Tělo v jedné linii od hlavy po paty, zpevněné břicho a hýždě. Spouštěj hrudník k zemi, lokty asi 45° od těla, a vytlač zpět.'],
	['Křížení kladek', 'weight', 0, ['Hrudník'], ['Kladka / kabel'], 'Stoj mezi kladkami s mírným předklonem. Ruce veď obloukem před tělo, lokty mírně pokrčené, a pomalu vrať.'],
	['Kliky na bradlech', 'bodyweight', 0, ['Hrudník', 'Triceps'], ['Bradla'], 'S mírným předklonem spouštěj tělo, dokud nejsou ramena těsně pod úrovní loktů, a vytlač nahoru. Vzpřímenější trup = víc tricepsu.'],
	// Záda
	['Shyby nadhmatem', 'bodyweight', 0, ['Záda – široký sval zádový', 'Biceps'], ['Hrazda'], 'Úchop o něco širší než ramena. Nejdřív stáhni lopatky dolů, pak přitáhni hrudník k hrazdě. Kontrolovaně spusť do plného natažení.'],
	['Přítahy horní kladky', 'weight', 0, ['Záda – široký sval zádový', 'Biceps'], ['Kladka / kabel'], 'Hrudník vypnutý, lehký záklon. Tyč přitahuj k horní části hrudníku, lokty veď dolů a dozadu.'],
	['Přítahy velké činky v předklonu', 'weight', 0, ['Záda – trapézy a střed', 'Záda – široký sval zádový'], ['Velká činka (osa)', 'Kotouče'], 'Předklon asi 45°, rovná záda, mírně pokrčená kolena. Osu přitahuj k pupku, nahoře stáhni lopatky.'],
	['Přítahy jednoručky v předklonu', 'weight', 1, ['Záda – široký sval zádový', 'Záda – trapézy a střed'], ['Jednoruční činky', 'Lavička'], 'Opři se rukou a kolenem o lavičku. Činku přitahuj k boku, loket veď podél těla.'],
	['Přítahy spodní kladky vsedě', 'weight', 0, ['Záda – trapézy a střed'], ['Kladka / kabel'], 'Vzpřímený trup, rukojeť přitahuj k břichu, lopatky stáhni k sobě. Nekývej se trupem.'],
	['Face pulls', 'weight', 0, ['Ramena – boční a zadní', 'Záda – trapézy a střed'], ['Kladka / kabel'], 'Lano na kladce ve výšce obličeje. Přitahuj k obličeji, lokty vysoko a ruce na konci od sebe.'],
	['Přítahy s gumou', 'weight', 0, ['Záda – trapézy a střed'], ['Odporová guma'], 'Guma ukotvená před tebou ve výšce hrudníku. Přitahuj k tělu a stáhni lopatky.'],
	// Ramena
	['Tlaky nad hlavu s velkou činkou', 'weight', 0, ['Ramena – přední', 'Triceps'], ['Velká činka (osa)', 'Kotouče', 'Stojany na dřep (rack)'], 'Stoj, zpevněné břicho a hýždě. Osu tlač z výšky klíčních kostí nad hlavu, hlavu na konci lehce prostrč dopředu.'],
	['Tlaky s jednoručkami vsedě', 'weight', 1, ['Ramena – přední', 'Triceps'], ['Jednoruční činky', 'Polohovatelná lavička'], 'Opěradlo téměř svisle. Činky tlač z výšky uší nad hlavu, neprohýbej se v bedrech.'],
	['Upažování s jednoručkami', 'weight', 1, ['Ramena – boční a zadní'], ['Jednoruční činky'], 'Lehce pokrčené lokty. Upažuj do výšky ramen, vede loket. Pomalu spouštěj, nehoupej se.'],
	['Zapažování v předklonu', 'weight', 1, ['Ramena – boční a zadní'], ['Jednoruční činky'], 'Předklon s rovnými zády. Paže veď do stran a dozadu, cítíš zadní část ramen.'],
	// Ruce
	['Bicepsový zdvih s jednoručkami', 'weight', 1, ['Biceps'], ['Jednoruční činky'], 'Lokty u těla a na místě. Zvedej činky s vytočením dlaní nahoru, pomalu spouštěj.'],
	['Bicepsový zdvih s osou', 'weight', 0, ['Biceps'], ['Velká činka (osa)', 'Kotouče'], 'Úchop na šíři ramen podhmatem. Lokty u těla, bez švihu trupem.'],
	['Kladivové zdvihy', 'weight', 1, ['Biceps', 'Předloktí'], ['Jednoruční činky'], 'Neutrální úchop (palce nahoru). Zvedej k ramenům, lokty na místě.'],
	['Tricepsové stahování kladky', 'weight', 0, ['Triceps'], ['Kladka / kabel'], 'Lokty u těla. Tyč nebo lano stahuj dolů do plného propnutí, pomalu vrať.'],
	['Francouzský tlak s jednoručkou', 'weight', 0, ['Triceps'], ['Jednoruční činky'], 'Jednoručku drž oběma rukama nad hlavou, spouštěj za hlavu a lokty drž směrem nahoru.'],
	['Kliky na lavičce (tricepsové)', 'bodyweight', 0, ['Triceps'], ['Lavička'], 'Ruce za tělem na lavičce. Spouštěj se pokrčením loktů do 90° a vytlač zpět.'],
	['Farmářská chůze', 'weight', 1, ['Předloktí', 'Celé tělo'], ['Jednoruční činky'], 'Těžké činky v rukou, vzpřímený postoj. Chůze krátkými kroky na danou vzdálenost nebo čas.'],
	// Nohy
	['Dřep s velkou činkou', 'weight', 0, ['Kvadricepsy', 'Hýždě'], ['Velká činka (osa)', 'Kotouče', 'Stojany na dřep (rack)'], 'Osa na horních trapézech, chodidla na šíři ramen. Sed dozadu a dolů aspoň do paralely, kolena ve směru špiček, rovná záda.'],
	['Goblet dřep', 'weight', 0, ['Kvadricepsy', 'Hýždě'], ['Jednoruční činky'], 'Činku nebo kettlebell drž u hrudníku. Hluboký dřep se vzpřímeným trupem, lokty mezi koleny.'],
	['Leg press', 'weight', 0, ['Kvadricepsy', 'Hýždě'], ['Leg press'], 'Chodidla na šíři ramen. Spouštěj, dokud se bedra nezačnou odlepovat od opěry, a vytlač bez úplného zamčení kolen.'],
	['Výpady s jednoručkami', 'weight', 1, ['Kvadricepsy', 'Hýždě'], ['Jednoruční činky'], 'Krok vpřed, zadní koleno spouštěj těsně nad zem. Přední koleno nad kotníkem, vzpřímený trup.'],
	['Bulharský dřep', 'weight', 1, ['Kvadricepsy', 'Hýždě'], ['Jednoruční činky', 'Lavička'], 'Zadní noha na lavičce. Spouštěj se na přední noze, dokud stehno není rovnoběžně se zemí.'],
	['Předkopávání', 'weight', 0, ['Kvadricepsy'], ['Stroj na předkopávání / zakopávání'], 'Natahuj nohy do propnutí, nahoře krátce podrž a pomalu spouštěj.'],
	['Rumunský mrtvý tah', 'weight', 0, ['Hamstringy', 'Hýždě', 'Spodní záda'], ['Velká činka (osa)', 'Kotouče'], 'Mírně pokrčená kolena, pánev tlač dozadu, osa jede těsně podél nohou. Spouštěj, dokud cítíš protažení hamstringů, rovná záda.'],
	['Rumunský mrtvý tah s jednoručkami', 'weight', 1, ['Hamstringy', 'Hýždě'], ['Jednoruční činky'], 'Stejný pohyb jako s osou, činky jedou podél stehen.'],
	['Mrtvý tah', 'weight', 0, ['Hamstringy', 'Hýždě', 'Spodní záda', 'Celé tělo'], ['Velká činka (osa)', 'Kotouče'], 'Osa nad středem chodidla, rovná záda, ramena nad osou. Zvedej tlakem nohou do země, osa jede po nohách, nahoře propni boky.'],
	['Zakopávání', 'weight', 0, ['Hamstringy'], ['Stroj na předkopávání / zakopávání'], 'Paty přitahuj k hýždím, pánev drž přitisknutou k podložce, pomalu vracej.'],
	['Hip thrust', 'weight', 0, ['Hýždě', 'Hamstringy'], ['Velká činka (osa)', 'Kotouče', 'Lavička'], 'Lopatky opřené o lavičku, osa přes boky (s podložkou). Zvedej pánev do roviny s trupem, nahoře zatni hýždě.'],
	['Hýžďový most', 'bodyweight', 0, ['Hýždě'], ['Podložka'], 'Leh na zádech, nohy pokrčené. Zvedni pánev, nahoře zatni hýždě a vydrž 1–2 s.'],
	['Odtahování s gumou', 'weight', 0, ['Přitahovače / odtahovače', 'Hýždě'], ['Odporová guma'], 'Guma kolem kolen nebo kotníků. Odtahuj nohu do strany, trup drž stabilní.'],
	['Kettlebell swing', 'weight', 0, ['Hýždě', 'Hamstringy', 'Celé tělo'], ['Kettlebell'], 'Pohyb vychází z boků (hip hinge), ne z dřepu. Výbušné propnutí boků vyšvihne kettlebell do výšky hrudníku.'],
	['Výpony na lýtka ve stoje', 'weight', 0, ['Lýtka'], ['Stroj na lýtka'], 'Plný rozsah: dole protažení, nahoře výpon na špičky a krátká výdrž.'],
	['Výpony na lýtka s jednoručkou', 'weight', 1, ['Lýtka'], ['Jednoruční činky', 'Stepper / krabice'], 'Špička na schodu nebo krabici, v ruce činka. Výpon nahoru, pomalu dolů pod úroveň schodu.'],
	// Střed těla
	['Prkno', 'time', 0, ['Přímý břišní sval', 'Šikmé břišní svaly'], ['Podložka'], 'Opora na předloktích, tělo v jedné linii. Zatni břicho a hýždě, neprohýbej se v bedrech.'],
	['Boční prkno', 'time', 0, ['Šikmé břišní svaly'], ['Podložka'], 'Opora na jednom předloktí, boky nahoře, tělo v jedné linii.'],
	['Zkracovačky', 'bodyweight', 0, ['Přímý břišní sval'], ['Podložka'], 'Leh na zádech, kolena pokrčená. Odlepuj lopatky od země stažením břicha, bedra zůstávají na zemi.'],
	['Zvedání nohou ve visu', 'bodyweight', 0, ['Přímý břišní sval'], ['Hrazda'], 'Vis na hrazdě, zvedej nohy (pokrčené nebo propnuté) bez houpání, podsaď pánev.'],
	['Ruská rotace', 'weight', 0, ['Šikmé břišní svaly'], ['Podložka', 'Jednoruční činky'], 'Sed se zakloněným trupem a zvednutými nohama. Rotuj trup ze strany na stranu s činkou v rukou.'],
	['Kolečko na břicho', 'bodyweight', 0, ['Přímý břišní sval'], ['Ab roller (kolečko)', 'Podložka'], 'Z kleku roluj dopředu se zpevněným středem, bedra se nesmí prohnout. Vrať se stažením břicha.'],
	['Dead bug', 'bodyweight', 0, ['Přímý břišní sval'], ['Podložka'], 'Leh na zádech, ruce a nohy nahoře. Pomalu natahuj protilehlou ruku a nohu, bedra přitisknutá k zemi.'],
	['Superman', 'bodyweight', 0, ['Spodní záda'], ['Podložka'], 'Leh na břiše. Současně zvedni ruce a nohy, krátce vydrž a pomalu spusť.'],
	['Bird dog', 'bodyweight', 0, ['Spodní záda', 'Přímý břišní sval'], ['Podložka'], 'Ve vzporu klečmo natahuj protilehlou ruku a nohu, trup se nehýbe.'],
	// Celé tělo / kardio
	['Burpees', 'bodyweight', 0, ['Celé tělo', 'Kardio'], [], 'Dřep, odskok do vzporu, klik, přískok zpět a výskok nahoru.'],
	['Thruster s jednoručkami', 'weight', 1, ['Celé tělo', 'Kvadricepsy', 'Ramena – přední'], ['Jednoruční činky'], 'Dřep s činkami u ramen a při vstávání plynule tlak nad hlavu.'],
	['Švihadlo', 'time', 0, ['Kardio', 'Lýtka'], ['Švihadlo'], 'Lehké odrazy z přední části chodidel, švih vychází ze zápěstí.'],
	['Horolezec', 'time', 0, ['Kardio', 'Přímý břišní sval'], ['Podložka'], 'Ve vzporu ležmo střídavě přitahuj kolena k hrudníku v rychlém tempu.'],
	['Výstupy na krabici', 'weight', 1, ['Kvadricepsy', 'Hýždě', 'Kardio'], ['Stepper / krabice', 'Jednoruční činky'], 'Výstup jednou nohou na krabici, vytlač se celou plochou chodidla, kontrolovaně sestup.']
];

const TEMPLATES = [
	['Push (hrudník, ramena, triceps)', ['Hrudník', 'Ramena – přední', 'Triceps'], [['Bench press', 4, 6, 8], ['Tlaky s jednoručkami na šikmé lavičce', 3, 8, 12], ['Upažování s jednoručkami', 3, 12, 15], ['Tricepsové stahování kladky', 3, 10, 12]]],
	['Pull (záda, biceps)', ['Záda – široký sval zádový', 'Záda – trapézy a střed', 'Biceps'], [['Přítahy horní kladky', 4, 8, 10], ['Přítahy jednoručky v předklonu', 3, 8, 12], ['Face pulls', 3, 12, 15], ['Bicepsový zdvih s jednoručkami', 3, 10, 12]]],
	['Nohy', ['Kvadricepsy', 'Hamstringy', 'Hýždě', 'Lýtka'], [['Dřep s velkou činkou', 4, 6, 8], ['Rumunský mrtvý tah', 3, 8, 10], ['Výpady s jednoručkami', 3, 10, 12], ['Výpony na lýtka ve stoje', 3, 12, 15]]],
	['Doma – celé tělo', ['Celé tělo', 'Přímý břišní sval'], [['Goblet dřep', 3, 10, 15], ['Kliky', 3, 8, 15], ['Přítahy s gumou', 3, 12, 15], ['Hýžďový most', 3, 12, 15], ['Prkno', 3, null, null, 45]]]
];

export function seedDatabase(db) {
	const eqIds = {};
	const insEq = db.prepare('INSERT INTO equipment (name, at_home, at_gym) VALUES (?, ?, ?)');
	for (const [name, home, gym] of EQUIPMENT) eqIds[name] = insEq.run(name, home, gym).lastInsertRowid;

	const groupIds = {};
	const insArea = db.prepare('INSERT INTO body_areas (name, sort) VALUES (?, ?)');
	const insGroup = db.prepare('INSERT INTO muscle_groups (area_id, name, sort) VALUES (?, ?, ?)');
	Object.entries(AREAS).forEach(([area, groups], i) => {
		const areaId = insArea.run(area, i).lastInsertRowid;
		groups.forEach((g, j) => (groupIds[g] = insGroup.run(areaId, g, j).lastInsertRowid));
	});

	const exIds = {};
	const insEx = db.prepare('INSERT INTO exercises (name, kind, unilateral, description) VALUES (?, ?, ?, ?)');
	const insExG = db.prepare('INSERT INTO exercise_groups (exercise_id, group_id) VALUES (?, ?)');
	const insExE = db.prepare('INSERT INTO exercise_equipment (exercise_id, equipment_id) VALUES (?, ?)');
	for (const [name, kind, uni, groups, eq, desc] of EXERCISES) {
		const id = insEx.run(name, kind, uni, desc).lastInsertRowid;
		exIds[name] = id;
		for (const g of groups) insExG.run(id, groupIds[g]);
		for (const e of eq) insExE.run(id, eqIds[e]);
	}

	const insT = db.prepare('INSERT INTO templates (name) VALUES (?)');
	const insTG = db.prepare('INSERT INTO template_groups (template_id, group_id) VALUES (?, ?)');
	const insTE = db.prepare(
		'INSERT INTO template_exercises (template_id, exercise_id, sort, sets, reps_min, reps_max, duration) VALUES (?, ?, ?, ?, ?, ?, ?)'
	);
	for (const [name, groups, exs] of TEMPLATES) {
		const tid = insT.run(name).lastInsertRowid;
		for (const g of groups) insTG.run(tid, groupIds[g]);
		exs.forEach(([ex, sets, rmin, rmax, dur], i) => insTE.run(tid, exIds[ex], i, sets, rmin, rmax, dur ?? null));
	}
}
