# Taxi Street Capture 0.3

Android-app som fotar gatan medan du kör, som referensbilder till Mikaels Taxi.

**Ladda ner appen till telefonen:**
https://github.com/mikaelno76-ctrl/mikaels-taxi/releases/download/street-capture-senaste/Taxi-Street-Capture.apk

## Så funkar den
1. Sätt fast telefonen med **bakkameran ut genom vindrutan**. Appen använder aldrig framkameran, den skulle fota passagerarna.
2. Öppna appen när bilen står still, välj avstånd mellan bilderna (10–100 m, standard 25 m) och tryck **Starta kameraläget**. Ge kamera, exakt plats, aviseringar (frivilligt) och "Visa ovanpå andra appar". Appen fortsätter själv efter varje fråga.
3. Växla till Waze. Insamlingen är redan igång – du behöver inte röra telefonen under körning.
4. Den flytande knappen visar PÅ/AV, antal bilder, avstånd och läge. Tryck för att pausa, dra för att flytta.

## Vad den gör
- En bild var N:e meter. Står bilen still tas inga bilder; efter en minut stillastående vilar kameran (batteri och värme).
- Riktning: bilens färdriktning från GPS över ca 11 km/h, kompassen som reserv vid låg fart (kompassen störs av bilens metall).
- GPS sämre än 30 m hoppas över.
- JPEG ca 1280x720, kvalitet 75. EXIF: GPS-position, riktning mot sann nord, och i kommentaren utc_ms, riktningskälla (gps/kompass), noggrannhet, fart samt lat, lon, riktning_grader och lutning_grader (kamerans vinkel mot horisonten: plus = uppåt, minus = nedåt), hojd_gps_m (över ellipsoiden), hojd_hav_m (över havet, Android 14+), hojd_noggrannhet_m och tryck_hpa (barometer, för att skilja viadukt från väg under) (Android tömmer EXIF-platsfälten när en bild delas till en annan app, men kommentaren följer med).
- Android 10+: Bilder/TaxiStreetCapture. Android 8–9: appens egen bildmapp (Android/data/se.mikaels.taxi.capture/files/Pictures).
- Fungerar från Android 8.

Ingen nätverksåtkomst och ingen uppladdning. Granska och sudda ansikten och registreringsskyltar innan något publiceras. Lägg inte råbilder i det publika repot.

## Bygga
GitHub Actions bygger appen vid varje push till grenen `street-capture` och lägger den under releasen `street-capture-senaste`. Lokalt: Android Studio med JDK 17, SDK 35 och Gradle 8.9.

Nytt i 0.3: rättat bygget, fungerar på äldre Android, fastnar inte om man nekar aviseringar, bara bakkamera, GPS-riktning, en bild per sträcka i stället för per tid, startar insamlingen automatiskt, kameran vilar vid stillastående.
