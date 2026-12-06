# Taxi Street Capture (Android)
Fristående Android-app för att samla referensbilder till taxispelet.
Öppna denna katalog i Android Studio, använd JDK 17 och SDK 35, bygg debug APK. Alternativt kör Gradle 8.9: gradle :app:assembleDebug.
Starta appen, ge kamera- och exakt platsbehörighet, välj fram- eller bakkamera och tryck START när telefonen är monterad och du står still. Låt appen ligga synlig; insamlingen stoppas när den lämnar förgrunden. STOPP avslutar.
Första bild direkt, därefter försök var 10:e sekund. Bilder med saknad/för gammal GPS eller okänd riktning hoppas över. JPEG med mål 1280x720, kvalitet 75; faktisk upplösning kan variera. Android 10+: Pictures/TaxiStreetCapture. Äldre Android: appens externa Pictures-katalog.
EXIF: GPS, kamerans optiska riktning i grader relativt sann nord, GPS-tid samt kommentar med UTC-millisekunder, kameraval och positionsnoggrannhet. Kompass kan påverkas av bilens metall/magneter. Telefonen ska vara riktad ut genom rutan, inte platt.
Ingen nätverksåtkomst eller automatisk uppladdning. Bilder kan innehålla ansikten, registreringsskyltar och privata platser; granska och anonymisera före publicering. Lägg inte råbilder i det publika GitHub-repot.
Version 0.1: ännu inte bygg- eller enhetstestad.
