# Stíhačky nad základnou

Hra běží ve webovém prohlížeči. Hráč ovládá protiletadlový kanón na zemi.

## Spuštění

```bash
.venv/bin/python main.py
```
Poté otevřete adresu `http://localhost:8080`. Pokud používáte Codespaces,
otevřete port **8080** přes kartu **Ports** a použijte tlačítko **Open in Browser**.

## Ovládání

- Pohyb myši – zaměřování
- Levé tlačítko myši – střelba z kanónu

## Vylepšení

- Každý sestřelený bombardér přidá 100 coinů.
- Firerate, damage i počet kanónů lze vylepšit.
- První cena upgradu je 100 coinů, další cena se zdvojnásobí.
- Coiny a upgrady se ukládají i po prohře a obnovení stránky.
- Lehký bombardér: rychlý, slabší a menší.
- Střední bombardér: vyvážené životy a rychlost.
- Těžký bombardér: pomalý, velký a odolnější.
- Kanóny: Základní, Gatling, Těžký a Plazma lze koupit za coiny a vybavit.
- Základna má 1000 životů.
- Po zlepšení počtu kanónů lze do každého slotu přiřadit jiný typ kanónu.
- Základna má 1000 životů a bombardéry způsobují rozdílné poškození:
  - lehký 5,
  - střední 10,
  - těžký 15.
- Pravým tlačítkem myši odpalte radarově naváděnou raketu na vybraný cíl.
- Rakety mají omezený počet a obnovují se na začátku každého levelu.
- Rakety používají radarové předvídání pohybu, rychlé navádění a větší zónu zásahu.

## Obtížnost

- Bombardéry se pohybují rychleji a útočí agresivněji.
- Vyšší levely přidávají více života bombardérům.
- Úniky způsobují větší poškození základny.
- Lehká obtížnost: 300 sekund, menší životy, rychlost i škoda.
- Normální obtížnost: 240 sekund.
- Těžká obtížnost: 180 sekund, více životů, vyšší rychlost i škoda.
- Malé šedé bombardéry se objeví až od levelu 15.