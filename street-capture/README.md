# Taxi Street Capture 0.7

Android-app som fotar gatan medan du kör, som referensbilder till Mikaels Taxi.

**Ladda ner appen till telefonen:**
https://github.com/mikaelno76-ctrl/mikaels-taxi/releases/download/street-capture-senaste/Taxi-Street-Capture.apk

## Så funkar den
1. Sätt fast telefonen med **bakkameran ut genom vindrutan**. Appen använder aldrig framkameran, den skulle fota passagerarna.
2. Öppna appen när bilen står still, välj avstånd mellan bilderna (10–100 m, standard 25 m) och tryck **Starta kameraläget**. Ge kamera, exakt plats, aviseringar (frivilligt) och "Visa ovanpå andra appar". Appen fortsätter själv efter varje fråga.
3. Växla till Waze. Insamlingen är redan igång – du behöver inte röra telefonen under körning.
4. Den flytande knappen visar PÅ/AV, antal bilder, avstånd och läge. Tryck för att pausa, dra för att flytta.

## Zip-batchar (nytt i 0.7)

Vid långa fotoserier packar appen automatiskt bilderna till zip-filer, så att du slipper tusentals stora bildfiler. När de väntande bilderna når gränsen (förval 250 MB, valbart 150 eller 400 MB, eller av) packas de i bakgrunden till `Download/TaxiStreetCapture/bilder_001_<från>_<till>.zip`. Zip-filen läses sedan tillbaka och kontrolleras, och först därefter raderas originalbilderna. Går något fel ligger bilderna kvar. Knappen "Packa allt nu" packar även den sista, mindre omgången. Ladda upp zip-filerna i nummerordning.

## Kameran pekar åt sidan (nytt i 0.6)

Håller du telefonen ut genom sidofönstret pekar kameran 90° från färdriktningen, och GPS-riktningen blir fel. Välj **Åt höger** eller **Åt vänster** i appen. Då mäter appen kompassen (som vet vart kameran verkligen pekar) och jämför den med färdriktningen plus sidan medan du rullar. Det glidande felet dras av, så riktningen blir rätt även vid låg fart. Ostadig kompass faller tillbaka på färdriktning plus sida.

EXIF-kommentaren får fältet `kamera_sida` (fram, hoger, vanster, bak), och `riktning` kan nu vara `kompass_rattad` eller `gps_sida`.

## Fartkameraläge (nytt i 0.5)

Bilderna är till för att räkna fönster och läsa av fasader, inte för att vara vackra. Fartkameraläget är förvalt:

- Kort slutartid. Kameran mäter ljuset själv, men strax före varje bild räknas samma ljusmängd om till en kortare slutartid och ett högre ISO-tal. Ju fortare bilen kör, desto kortare tid, så att ett hus tio meter bort rör sig högst 1,5 bildpunkter under exponeringen (ca 1/1000 s i 50 km/h). Tidigare valde telefonen ofta 1/100 s vid ISO 50, vilket smetade ut fasaderna 5–6 bildpunkter i stadsfart.
- En halv bländare ljusare än automatiken: husen exponeras före himlen, som får bli vit.
- Fast fokus på ungefär tio meter, så att kameran inte ställer skärpan på smuts eller reflexer i vindrutan.
- JPEG-kvalitet 92 i stället för 75, så att fina linjer som fönsterspröjsar inte suddas bort.
- Kommentaren får skarpa, slutartid_ms, iso, auto_slutartid_ms och auto_iso.

Telefoner som inte tillåter manuell slutartid fotar som förut.

## Lins och bildstorlek (nytt i 0.4)
- Appen listar telefonens bakåtriktade linser med hur brett de ser, och väljer den bredaste (vidvinkeln) som standard. På till exempel Samsung Galaxy S22 Ultra nås vidvinkeln som egen kamera eller genom att zooma ut till 0,6×. Vidvinkeln får med mest av gatan och husen, och använder en annan lins än huvudkameran.
- Porträttläget i telefonens vanliga kameraapp använder huvudkameran eller telelinsen och ser mindre, inte mer.
- **Titta genom kameran** visar exakt det som hamnar på bild, så att man kan rikta in telefonen innan man kör.
- Bildstorlek: Liten 1280 × 960, Mellan 1920 × 1440, Stor 2560 × 1920 (förval från 0.5) eller Full 4000 × 3000. Större bilder visar fönster och detaljer bättre.
- Kommentaren i varje bild får också `kamera`, `zoom`, `synfalt_staende_grader` och `synfalt_liggande_grader`, så att spelet vet hur brett bilden ser.

## Vad den gör
- En bild var N:e meter. Står bilen still tas inga bilder; efter en minut stillastående vilar kameran (batteri och värme).
- Riktning: bilens färdriktning från GPS över ca 11 km/h, kompassen som reserv vid låg fart (kompassen störs av bilens metall).
- GPS sämre än 30 m hoppas över.
- JPEG i vald storlek (4:3), kvalitet 92. EXIF: GPS-position, riktning mot sann nord, och i kommentaren utc_ms, riktningskälla (gps/kompass), noggrannhet, fart samt lat, lon, riktning_grader och lutning_grader (kamerans vinkel mot horisonten: plus = uppåt, minus = nedåt), hojd_gps_m (över ellipsoiden), hojd_hav_m (över havet, Android 14+), hojd_noggrannhet_m och tryck_hpa (barometer, för att skilja viadukt från väg under) (Android tömmer EXIF-platsfälten när en bild delas till en annan app, men kommentaren följer med).
- Android 10+: Bilder/TaxiStreetCapture. Android 8–9: appens egen bildmapp (Android/data/se.mikaels.taxi.capture/files/Pictures).
- Fungerar från Android 8.

Ingen nätverksåtkomst och ingen uppladdning. Granska och sudda ansikten och registreringsskyltar innan något publiceras. Lägg inte råbilder i det publika repot.

## Bygga
GitHub Actions bygger appen vid varje push till grenen `street-capture` och lägger den under releasen `street-capture-senaste`. Lokalt: Android Studio med JDK 17, SDK 35 och Gradle 8.9.

Nytt i 0.3: rättat bygget, fungerar på äldre Android, fastnar inte om man nekar aviseringar, bara bakkamera, GPS-riktning, en bild per sträcka i stället för per tid, startar insamlingen automatiskt, kameran vilar vid stillastående.
