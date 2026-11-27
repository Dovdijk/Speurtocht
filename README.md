# Kerstspeurtocht Brussel

Kleine Node-app voor de speurtocht van zaterdag 28 november: kerstkaart, raadsels met hints, check-in op locatie, foto-uploads, rondjesteller en een beheerscherm.

- Spelers: `https://<jouw-app>.up.railway.app/`
- Beheer: `https://<jouw-app>.up.railway.app/admin` (live kaart met alle spelers, de huidige deur met adres en route, foto's en knoppen)

## Op Railway zetten

1. Zet deze map in een GitHub-repo (privé is prima).
2. In Railway: **New Project → Deploy from GitHub repo** en kies de repo. Railway herkent Node en start met `npm start`.
3. Bij **Variables** zet je:
   - `ADMIN_KEY` = een eigen geheime code voor het beheerscherm
   - `DATA_DIR` = `/data`
   - optioneel `DURATION_MIN` = standaard speelduur in minuten (zonder deze variabele: 150)
4. Voeg een **Volume** toe en koppel het aan `/data`. Zonder volume ben je bij een herstart de stand en de foto's kwijt.
5. Bij **Settings → Networking** klik je op **Generate Domain**. Locatie werkt alleen via https, en dat regelt Railway.

## Voor zaterdag

- Open `/admin`, log in met je `ADMIN_KEY` en klik bij elke locatie op de kaartlink. Ligt de punt niet goed? Plak de juiste coördinaten uit Google Maps.
- Speel het een keer door met de knop "Deur handmatig openen" en klik daarna op **Spel resetten**.
- Stuur de vrienden de link pas bij de start in Grand Canal. Laat ze locatietoegang toestaan als de browser erom vraagt.

## Starten

De speurtocht start pas als jij in /admin op **Start de speurtocht** drukt. Daarvoor zien de spelers een wachtscherm. Je kiest daar ook de speelduur; daarna kun je met +10 min / -10 min bijsturen. Na de eindtijd komt er automatisch 1 strafrondje bij.

## Live volgen

- Bij het openen vult elke speler zijn naam in. Daarna stuurt de telefoon elke 15 seconden de locatie door, zolang de app open is.
- In /admin zie je een kaart met alle spelers (rood; grijs als de laatste locatie ouder is dan 3 minuten), het gelopen spoor (groen), alle deurtjes en de huidige deur in goud met zijn check-in-straal.
- Naast de kaart: de deur die ze nu zoeken, met adres, links naar Google Maps en een looproute, en de afstand van de dichtstbijzijnde speler.
- Live locaties worden niet op schijf bewaard. Na een herstart van de server zijn ze weg; na de laatste deur stoppen de telefoons met delen.
- Een telefoon deelt alleen als de app open staat. Gaat het scherm op slot, dan pauzeert de browser het delen.

## Spelregels in de app

- Eén groep, alle telefoons zien dezelfde stand (ververst elke 8 seconden).
- Inchecken lukt binnen de straal van de locatie (60 tot 90 m, plus een marge voor GPS).
- Hint 1 en 2 kosten elk 1 rondje (iedereen 1 drankje), de noodknop met het adres kost 2 rondjes.
- Per rondje één groepsfoto. Rondjes mogen ook later, in de hotelbar.
- Na 16:30 binnen? Dan komt er automatisch 1 strafrondje bij.
- Na elke check-in volgt een kerstopdracht. Een foto of video is verplicht; pas daarna verschijnt het volgende raadsel. Een deur zonder `opdracht` in `doors.json` is een freebie.

## Teksten aanpassen

Raadsels, hints, opdrachten en coördinaten staan in `doors.json`. Die gaan nooit naar de telefoons; de spelers zien alleen het huidige raadsel.

## Lokaal testen

```
npm install
ADMIN_KEY=test npm start
```
Daarna http://localhost:3000 en http://localhost:3000/admin.
