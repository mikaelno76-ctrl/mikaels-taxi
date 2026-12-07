package se.mikaels.taxi.capture;

import android.Manifest;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Huvudskärmen: välj avstånd mellan bilderna och aktivera kameraläget.
 * Bara bakkameran används. Den ska peka ut genom vindrutan, aldrig in i bilen.
 */
public class MainActivity extends Activity {

    private static final int REQ_CAMERA_GPS = 1;
    private static final int REQ_NOTIFICATIONS = 2;

    private SharedPreferences prefs;
    private TextView distanceLabel;
    private int meters = 25;
    private boolean waitingForOverlay = false;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("settings", MODE_PRIVATE);
        meters = CaptureService.clampMeters(prefs.getInt("meters", 25));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(32, 72, 32, 32);

        TextView title = new TextView(this);
        title.setText("Taxi Street Capture 0.3");
        title.setTextSize(24);
        root.addView(title);

        TextView intro = new TextView(this);
        intro.setText("Fotar gatan med bakkameran medan du kör, med GPS-position och riktning i varje bild. "
                + "Står bilen still tas inga bilder.");
        intro.setPadding(0, 12, 0, 24);
        root.addView(intro);

        distanceLabel = new TextView(this);
        distanceLabel.setTextSize(17);
        root.addView(distanceLabel);
        updateLabel();

        SeekBar slider = new SeekBar(this);
        slider.setMax(18);                       // 10–100 meter i steg om 5
        slider.setProgress((meters - 10) / 5);
        root.addView(slider);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar s, int p, boolean user) {
                meters = 10 + p * 5;
                updateLabel();
            }

            @Override
            public void onStartTrackingTouch(SeekBar s) {
            }

            @Override
            public void onStopTrackingTouch(SeekBar s) {
                prefs.edit().putInt("meters", meters).apply();
                if (isServiceRunning()) {
                    startService(new Intent(MainActivity.this, CaptureService.class)
                            .setAction(CaptureService.ACTION_SETTINGS)
                            .putExtra(CaptureService.EXTRA_METERS, meters));
                }
            }
        });

        Button start = new Button(this);
        start.setText("Starta kameraläget");
        root.addView(start);
        start.setOnClickListener(v -> activate());

        Button stop = new Button(this);
        stop.setText("Avsluta kameraläget");
        root.addView(stop);
        stop.setOnClickListener(v -> {
            stopService(new Intent(this, CaptureService.class));
            Toast.makeText(this, "Kameraläget avslutat", Toast.LENGTH_SHORT).show();
        });

        TextView help = new TextView(this);
        help.setPadding(0, 24, 0, 0);
        help.setText("Så här gör du:\n"
                + "1. Sätt fast telefonen med bakkameran ut genom vindrutan.\n"
                + "2. Tryck Starta kameraläget medan bilen står still och ge de behörigheter som frågas efter.\n"
                + "3. Växla till Waze. Insamlingen är redan igång, du behöver inte röra telefonen under körning.\n"
                + "4. Den flytande knappen visar antal bilder och läge. Tryck för att pausa, dra för att flytta.\n\n"
                + "Bilderna hamnar i Bilder/TaxiStreetCapture. Inget skickas någonstans. "
                + "Granska och sudda ansikten och registreringsskyltar innan något publiceras.");
        root.addView(help);

        setContentView(root);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Kom tillbaka från inställningen "Visa ovanpå andra appar": fortsätt automatiskt.
        if (waitingForOverlay && Settings.canDrawOverlays(this)) {
            waitingForOverlay = false;
            activate();
        }
    }

    private void updateLabel() {
        distanceLabel.setText("En bild var " + meters + ":e meter");
    }

    private boolean isServiceRunning() {
        ActivityManager am = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
        for (ActivityManager.RunningServiceInfo r : am.getRunningServices(Integer.MAX_VALUE)) {
            if (CaptureService.class.getName().equals(r.service.getClassName())) return true;
        }
        return false;
    }

    private void activate() {
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{
                    Manifest.permission.CAMERA,
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_CAMERA_GPS);
            return;
        }
        // Aviseringar frågas bara en gång. Säger man nej fungerar appen ändå.
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && !prefs.getBoolean("notif_asked", false)) {
            prefs.edit().putBoolean("notif_asked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
            return;
        }
        if (!Settings.canDrawOverlays(this)) {
            waitingForOverlay = true;
            Toast.makeText(this, "Slå på \"Visa ovanpå andra appar\" för Taxi Street Capture och gå sedan tillbaka", Toast.LENGTH_LONG).show();
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            return;
        }
        try {
            startForegroundService(new Intent(this, CaptureService.class).putExtra(CaptureService.EXTRA_METERS, meters));
            Toast.makeText(this, "Kameraläget är på. Växla till Waze och kör.", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "Kunde inte starta: " + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQ_NOTIFICATIONS) {
            activate();                      // fortsätt oavsett svar
            return;
        }
        if (requestCode == REQ_CAMERA_GPS) {
            boolean ok = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                    && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (ok) {
                activate();
            } else {
                Toast.makeText(this, "Appen behöver kamera och exakt plats. Ge dem under Inställningar → Appar → Taxi Street Capture.",
                        Toast.LENGTH_LONG).show();
            }
        }
    }
}
