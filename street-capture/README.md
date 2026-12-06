# Taxi Street Capture 0.2
Android-app för geografiska referensbilder till taxispelet.
1. Öppna appen när bilen står still. Välj fram- eller bakkamera och intervall 5–60 sekunder (standard 10).
2. Tryck Aktivera flytande kameraknapp. Ge exakt plats, kamera, aviseringar och behörighet att visas ovanpå andra appar; tryck igen efter varje dialog.
3. När knappen visas, växla till Waze. Grå AV = paus, grön PÅ = insamling. Dra knappen för att flytta den. Bildräknaren visar sparade bilder under tjänstens session.
4. Ändra intervall i huvudappen; det nya intervallet gäller även under pågående insamling. Kameraval kräver ny aktivering. Avsluta kameraläget från huvudappen eller den permanenta aviseringen.
Första bild direkt när insamlingen startar, därefter försök enligt valt intervall. Bilder utan färsk GPS eller användbar kompass hoppas över. Kamerafel pausar insamlingen. Android kan stoppa tjänsten vid resursbrist; starta i så fall från appen igen.
JPEG: mål 1280x720, kvalitet 75. Android 10+: Pictures/TaxiStreetCapture. Äldre Android: appens externa Pictures-katalog. EXIF: GPS, kamerans optiska riktning relativt sann nord, GPS-tid, UTC-millisekunder, kameraval och positionsnoggrannhet. Kompass kan påverkas av bilens metall och magneter.
Ingen nätverksåtkomst eller automatisk uppladdning. Rikta kameran utåt, granska och anonymisera ansikten och registreringsskyltar innan publicering. Lägg inte råbilder i det publika repot. Hantera inställningar när bilen står still.
Bygg via GitHub Actions på grenen street-capture, eller Android Studio med JDK 17, SDK 35 och Gradle 8.9.
Version 0.2: källkod upplagd, ännu inte verifierad på fysisk telefon.
