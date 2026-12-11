package se.mikaels.taxi.capture;

import android.Manifest;
import android.app.ActivityManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.camera.core.Camera;
import androidx.camera.core.Preview;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;

import com.google.common.util.concurrent.ListenableFuture;

import java.util.List;

/**
 * Huvudskärmen: välj lins, bildstorlek och avstånd mellan bilderna, titta genom
 * kameran och aktivera kameraläget. Bara bakkameran används. Den ska peka ut
 * genom vindrutan, aldrig in i bilen.
 */
public class MainActivity extends ComponentActivity {

    private static final int REQ_CAMERA_GPS = 1;
    private static final int REQ_NOTIFICATIONS = 2;
    private static final int REQ_PREVIEW = 3;

    private SharedPreferences prefs;
    private TextView distanceLabel;
    private TextView previewNote;
    private RadioGroup lensGroup;
    private PreviewView previewView;
    private Button previewButton;
    private TextView zipInfo;

    private void updateZipInfo() {
        if (zipInfo == null) return;
        new Thread(() -> {
            final int zips = Packer.zipCount(getApplicationContext());
            final long mb = Packer.pending(getApplicationContext()) / (1024 * 1024);
            runOnUiThread(() -> zipInfo.setText("Färdiga zip-filer: " + zips + " · bilder som väntar: " + mb + " MB"));
        }).start();
    }
    private ProcessCameraProvider provider;
    private List<Lenses.Lens> lenses;
    private boolean previewOn = false;
    private int meters = 25;
    private boolean waitingForOverlay = false;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("settings", MODE_PRIVATE);
        meters = CaptureService.clampMeters(prefs.getInt("meters", 25));

        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(32, 72, 32, 48);
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("Taxi Street Capture 0.7");
        title.setTextSize(24);
        root.addView(title);

        TextView intro = new TextView(this);
        intro.setText("Fotar gatan med bakkameran medan du kör, med GPS-position och riktning i varje bild. "
                + "Står bilen still tas inga bilder.");
        intro.setPadding(0, 12, 0, 24);
        root.addView(intro);

        // ---- lins ----
        root.addView(heading("Lins"));
        TextView lensHelp = small("Vidvinkeln får med mest av gatan och husen och är förvald. "
                + "Porträttläget i telefonens kameraapp använder huvudkameran eller telelinsen och ser alltså mindre, inte mer.");
        root.addView(lensHelp);
        lensGroup = new RadioGroup(this);
        root.addView(lensGroup);
        TextView loading = small("Letar efter kamerorna…");
        lensGroup.addView(loading);

        // ---- titta genom kameran ----
        previewButton = new Button(this);
        previewButton.setText("Titta genom kameran");
        root.addView(previewButton);
        previewButton.setOnClickListener(v -> togglePreview());
        previewNote = small("");
        root.addView(previewNote);
        previewView = new PreviewView(this);
        previewView.setScaleType(PreviewView.ScaleType.FIT_CENTER);
        previewView.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                (int) (getResources().getDisplayMetrics().widthPixels * 4 / 3f * 0.85f)));
        previewView.setVisibility(PreviewView.GONE);
        root.addView(previewView);

        // ---- kamerans riktning ----
        root.addView(heading("Åt vilket håll pekar kameran?"));
        root.addView(small("Välj Åt höger eller Åt vänster om du håller telefonen ut genom sidofönstret. Då rättar appen "
                + "kompassen mot färdriktningen medan du kör, så bilderna hamnar rätt på kartan även när du kör sakta."));
        RadioGroup sides = new RadioGroup(this);
        String[] sideLabels = {"Framåt (telefonen sitter i hållare)", "Åt höger", "Åt vänster", "Bakåt"};
        int curSide = prefs.getInt("camside", 0);
        for (int i = 0; i < sideLabels.length; i++) {
            RadioButton r = new RadioButton(this);
            r.setText(sideLabels[i]);
            r.setId(2000 + i);
            sides.addView(r);
            if (i == curSide) r.setChecked(true);
        }
        sides.setOnCheckedChangeListener((g, id) -> {
            prefs.edit().putInt("camside", id - 2000).apply();
            settingsChanged();
        });
        root.addView(sides);

        // ---- zip-batchar ----
        root.addView(heading("Packa ihop bilderna"));
        root.addView(small("När bilderna väntar på att packas når gränsen packar appen dem till en zip-fil i Download/TaxiStreetCapture "
                + "och raderar bilderna först när zip-filen är kontrollerad. Sedan börjar nästa zip. Ladda upp zip-filerna i nummerordning."));
        RadioGroup zl = new RadioGroup(this);
        int[] zlMb = {250, 150, 400, 0};
        String[] zlLabels = {"250 MB per zip (förval)", "150 MB per zip", "400 MB per zip", "Av, packa aldrig automatiskt"};
        int curZl = prefs.getInt("ziplimit", 250);
        for (int i = 0; i < zlMb.length; i++) {
            RadioButton r = new RadioButton(this);
            r.setText(zlLabels[i]); r.setId(3000 + i);
            zl.addView(r);
            if (zlMb[i] == curZl) r.setChecked(true);
        }
        zl.setOnCheckedChangeListener((g, id) -> prefs.edit().putInt("ziplimit", zlMb[id - 3000]).apply());
        root.addView(zl);
        zipInfo = small("");
        root.addView(zipInfo);
        Button packNow = new Button(this);
        packNow.setText("Packa allt nu");
        packNow.setOnClickListener(v -> {
            if (Packer.busy()) { Toast.makeText(this, "Packar redan", Toast.LENGTH_SHORT).show(); return; }
            packNow.setEnabled(false);
            new Thread(() -> {
                String r = Packer.run(getApplicationContext(), 250L * 1024 * 1024, true);
                runOnUiThread(() -> {
                    packNow.setEnabled(true);
                    Toast.makeText(this, r == null ? "Inga bilder att packa" : r, Toast.LENGTH_LONG).show();
                    updateZipInfo();
                });
            }).start();
        });
        root.addView(packNow);

        // ---- bildstorlek ----
        root.addView(heading("Bildstorlek"));
        root.addView(small("Större bilder visar fönster och detaljer bättre men tar mer plats."));
        RadioGroup sizes = new RadioGroup(this);
        int cur = prefs.getInt("size", 2);
        for (int i = 0; i < Lenses.SIZE_LABELS.length; i++) {
            RadioButton r = new RadioButton(this);
            r.setText(Lenses.SIZE_LABELS[i]);
            r.setId(1000 + i);
            sizes.addView(r);
            if (i == cur) r.setChecked(true);
        }
        sizes.setOnCheckedChangeListener((g, id) -> {
            prefs.edit().putInt("size", id - 1000).apply();
            settingsChanged();
        });
        root.addView(sizes);

        // ---- skärpa ----
        root.addView(heading("Skärpa"));
        CheckBox sharp = new CheckBox(this);
        sharp.setText("Fartkameraläge");
        sharp.setChecked(prefs.getBoolean("sharp", true));
        sharp.setOnCheckedChangeListener((c, on) -> {
            prefs.edit().putBoolean("sharp", on).apply();
            settingsChanged();
        });
        root.addView(sharp);
        root.addView(small("Kort slutartid så att husen inte blir utsmetade när bilen rör sig, och fast fokus långt bort "
                + "så att kameran inte ställer skärpan på smuts eller reflexer i vindrutan. Bilderna blir lite brusigare "
                + "och ljusare, himlen kan bli vit, men fönster och kanter blir skarpa. Det är meningen."));

        // ---- avstånd ----
        root.addView(heading("Avstånd"));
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
                settingsChanged();
            }
        });

        Button start = new Button(this);
        start.setText("Starta kameraläget");
        root.addView(start);
        start.setOnClickListener(v -> {
            stopPreview();
            activate();
        });

        Button stop = new Button(this);
        stop.setText("Avsluta kameraläget");
        root.addView(stop);
        stop.setOnClickListener(v -> {
            stopService(new Intent(this, CaptureService.class));
            Toast.makeText(this, "Kameraläget avslutat", Toast.LENGTH_SHORT).show();
        });

        TextView help = small("Så här gör du:\n"
                + "1. Sätt fast telefonen med bakkameran ut genom vindrutan, gärna lite uppåtvinklad.\n"
                + "2. Tryck Titta genom kameran och kontrollera att gatan och husen syns.\n"
                + "3. Tryck Starta kameraläget medan bilen står still och ge de behörigheter som frågas efter.\n"
                + "4. Växla till Waze. Insamlingen är redan igång, du behöver inte röra telefonen under körning.\n"
                + "5. Den flytande knappen visar antal bilder och läge. Tryck för att pausa, dra för att flytta.\n\n"
                + "Bilderna hamnar i Bilder/TaxiStreetCapture. Inget skickas någonstans. "
                + "Granska och sudda ansikten och registreringsskyltar innan något publiceras.");
        help.setPadding(0, 24, 0, 0);
        root.addView(help);

        setContentView(scroll);
        loadCameras();
    }

    private TextView heading(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(19);
        t.setPadding(0, 28, 0, 4);
        return t;
    }

    private TextView small(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(14);
        t.setPadding(0, 4, 0, 8);
        return t;
    }

    // ------------------------------------------------------------------ linser

    private void loadCameras() {
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            lensGroup.removeAllViews();
            lensGroup.addView(small("Tryck Titta genom kameran och ge appen tillgång till kameran, så visas linserna här."));
            return;
        }
        final ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            try {
                provider = future.get();
                showLenses();
            } catch (Exception e) {
                lensGroup.removeAllViews();
                lensGroup.addView(small("Kunde inte läsa kamerorna: " + e.getMessage()));
            }
        }, ContextCompat.getMainExecutor(this));
    }

    private void showLenses() {
        lenses = Lenses.list(provider);
        lensGroup.removeAllViews();
        lensGroup.setOnCheckedChangeListener(null);
        if (lenses.isEmpty()) {
            lensGroup.addView(small("Hittade ingen bakkamera."));
            return;
        }
        Lenses.Lens chosen = Lenses.chosen(provider, prefs);
        for (int i = 0; i < lenses.size(); i++) {
            Lenses.Lens l = lenses.get(i);
            RadioButton r = new RadioButton(this);
            r.setText(l.label + (i == 0 ? " – rekommenderas" : ""));
            r.setId(2000 + i);
            lensGroup.addView(r);
            if (chosen != null && chosen.key().equals(l.key())) r.setChecked(true);
        }
        lensGroup.setOnCheckedChangeListener((g, id) -> {
            int i = id - 2000;
            if (i < 0 || i >= lenses.size()) return;
            prefs.edit().putString("lens", lenses.get(i).key()).apply();
            settingsChanged();
            if (previewOn) startPreview();
        });
    }

    // ------------------------------------------------------------------ förhandsvisning

    private void togglePreview() {
        if (previewOn) {
            stopPreview();
            return;
        }
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PREVIEW);
            return;
        }
        if (isServiceRunning()) {
            previewNote.setText("Kameraläget använder kameran just nu. Avsluta kameraläget för att titta genom linsen.");
            return;
        }
        startPreview();
    }

    private void startPreview() {
        if (provider == null) {
            loadCameras();
            previewNote.setText("Kameran startar, tryck igen om en sekund.");
            return;
        }
        try {
            Lenses.Lens lens = Lenses.chosen(provider, prefs);
            Preview p = new Preview.Builder().build();
            p.setSurfaceProvider(previewView.getSurfaceProvider());
            provider.unbindAll();
            Camera cam = provider.bindToLifecycle(this, Lenses.selector(provider, lens), p);
            if (lens != null && lens.zoom < 0.99f) cam.getCameraControl().setZoomRatio(lens.zoom);
            previewView.setVisibility(PreviewView.VISIBLE);
            previewOn = true;
            previewButton.setText("Stäng kameravyn");
            previewNote.setText(lens == null ? "" : "Så här mycket ser " + lens.label.toLowerCase() + ". Det är exakt det som hamnar på bild.");
        } catch (Exception e) {
            previewNote.setText("Kunde inte visa kameran: " + e.getMessage());
        }
    }

    private void stopPreview() {
        try {
            if (provider != null) provider.unbindAll();
        } catch (Exception ignored) {
        }
        previewOn = false;
        if (previewView != null) previewView.setVisibility(PreviewView.GONE);
        if (previewButton != null) previewButton.setText("Titta genom kameran");
    }

    @Override
    protected void onPause() {
        super.onPause();
        stopPreview();
    }

    @Override
    protected void onResume() {
        super.onResume();
        updateZipInfo();
        // Kom tillbaka från inställningen "Visa ovanpå andra appar": fortsätt automatiskt.
        if (waitingForOverlay && Settings.canDrawOverlays(this)) {
            waitingForOverlay = false;
            activate();
        }
    }

    // ------------------------------------------------------------------ övrigt

    private void settingsChanged() {
        if (isServiceRunning()) {
            startService(new Intent(MainActivity.this, CaptureService.class)
                    .setAction(CaptureService.ACTION_SETTINGS)
                    .putExtra(CaptureService.EXTRA_METERS, meters));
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
        if (requestCode == REQ_PREVIEW) {
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                loadCameras();
                previewNote.setText("Tryck Titta genom kameran igen.");
            }
            return;
        }
        if (requestCode == REQ_NOTIFICATIONS) {
            activate();                      // fortsätt oavsett svar
            return;
        }
        if (requestCode == REQ_CAMERA_GPS) {
            boolean ok = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                    && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (ok) {
                loadCameras();
                activate();
            } else {
                Toast.makeText(this, "Appen behöver kamera och exakt plats. Ge dem under Inställningar → Appar → Taxi Street Capture.",
                        Toast.LENGTH_LONG).show();
            }
        }
    }
}
