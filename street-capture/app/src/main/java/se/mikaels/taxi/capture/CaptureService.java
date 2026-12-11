package se.mikaels.taxi.capture;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.PixelFormat;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.CaptureResult;
import android.hardware.camera2.TotalCaptureResult;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Range;
import android.util.Size;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.camera.camera2.interop.Camera2CameraControl;
import androidx.camera.camera2.interop.Camera2CameraInfo;
import androidx.camera.camera2.interop.Camera2Interop;
import androidx.camera.camera2.interop.CaptureRequestOptions;
import androidx.camera.camera2.interop.ExperimentalCamera2Interop;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.resolutionselector.AspectRatioStrategy;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.exifinterface.media.ExifInterface;
import androidx.lifecycle.LifecycleService;

import com.google.common.util.concurrent.ListenableFuture;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.concurrent.Executor;

/**
 * Fotar gatan med bakkameran var N:e meter medan bilen rullar.
 *
 * - Startar insamlingen automatiskt när kameraläget aktiveras: ingen knapptryckning under körning.
 * - Står bilen still tas inga bilder (avståndet ändras inte), och efter en minut vilar kameran.
 * - Riktning: GPS-färdriktning när bilen rör sig, kompass som reserv vid låg fart. Om kameran inte pekar framåt
 *   (hållen ut genom sidofönstret) lär sig appen hur mycket kompassen avviker från färdriktningen plus sidan
 *   och rättar kompassen, så riktningen följer vart kameran faktiskt pekar även vid låg fart.
 * - Allt sparas lokalt. Ingen nätverksåtkomst.
 * - Fungerar från Android 8 (minSdk 26).
 */
public class CaptureService extends LifecycleService implements SensorEventListener, LocationListener {

    static final String ACTION_STOP = "STOP";
    static final String ACTION_TOGGLE = "TOGGLE";
    static final String ACTION_SETTINGS = "SETTINGS";
    static final String EXTRA_METERS = "meters";

    private static final long TICK_MS = 1000;
    private static final long MIN_GAP_MS = 2000;          // minst två sekunder mellan bilder
    private static final float MAX_ACCURACY_M = 30f;      // sämre GPS än så hoppas över
    private static final float GPS_HEADING_SPEED = 3f;    // m/s, ungefär 11 km/h
    private static final long SLEEP_AFTER_MS = 60000;     // kameran vilar efter en minut stillastående
    private static final long WARMUP_MS = 1500;           // kameran får vakna innan första bilden

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Executor main = handler::post;          // fungerar även före Android 9

    private WindowManager wm;
    private Button overlay;
    private WindowManager.LayoutParams params;
    private LocationManager lm;
    private SensorManager sm;
    private ProcessCameraProvider provider;
    private ImageCapture camera;
    private Lenses.Lens lens;           // vald lins (vidvinkel som standard)
    private Camera cam;                 // den bundna kameran, för manuell exponering och fokus
    private android.util.Size shotSize; // bildstorleken som faktiskt används

    // ---- fartkameraläget ----
    // Kameran mäter ljuset själv hela tiden (automatisk exponering). Strax före varje bild
    // räknar vi om samma ljusmängd till en kort slutartid och ett högre ISO-tal, så att husen
    // inte smetas ut av bilens fart. Efter bilden får automatiken ta över igen.
    private static final double BLUR_PX = 1.5;        // tillåten utsmetning i bildpunkter
    private static final double BLUR_DIST_M = 10;     // för ett hus på tio meters avstånd
    private static final double EV_BOOST = 1.41;      // en halv bländare ljusare: husen före himlen
    private static final int ISO_CAP = 3200;          // över det blir bruset för grovt
    private static final float FOCUS_DIOPTERS = 0.1f; // fast fokus på ungefär tio meter
    private boolean sharp;              // fartkameraläget påslaget och kameran klarar det
    private boolean afCapable;          // linsen kan ställa skärpa (annars är den fast)
    private Range<Integer> isoRange;
    private Range<Long> expRange;
    private volatile long aeExp;        // kamerans egen mätning: exponeringstid i nanosekunder
    private volatile int aeIso;         // och ISO-tal
    private String shotInfo = "";       // exponeringen som användes, till kommentaren

    private Location fix;
    private Location lastShot;
    private long lastShotAt;
    private long lastMoveAt;
    private long cameraReadyAt;
    private float[] rotation;
    private long sensorTime;
    private float pressure = Float.NaN;   // lufttryck i hPa från barometern
    private long pressureTime;
    private String headingSource = "kompass";
    private int camSide;                     // 0 framåt, 1 höger, 2 vänster, 3 bakåt (relativt färdriktningen)
    private static final double[] SIDE_DEG = {0, 90, -90, 180};
    private double biasSin, biasCos;         // glidande medelvärde av kompassens fel, som vektor
    private int biasN;

    private boolean running;
    private boolean busy;
    private boolean alive = true;
    private boolean sensorsOn;
    private int count;
    private int meters = 25;
    private long generation;
    private String status = "Startar";

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (!alive) return;
            step();
            handler.postDelayed(this, TICK_MS);
        }
    };

    static int clampMeters(int m) {
        return Math.max(10, Math.min(100, m));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        sm = (SensorManager) getSystemService(SENSOR_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        super.onStartCommand(intent, flags, startId);
        String action = intent == null ? ACTION_STOP : intent.getAction();

        if (ACTION_STOP.equals(action)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_TOGGLE.equals(action)) {
            toggle();
            return START_NOT_STICKY;
        }
        if (ACTION_SETTINGS.equals(action)) {
            meters = clampMeters(intent.getIntExtra(EXTRA_METERS, meters));
            unbindCamera();                  // ny lins eller bildstorlek gäller från nästa bild
            refresh();
            return START_NOT_STICKY;
        }

        try {
            startForeground(42, notification());
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        meters = clampMeters(intent.getIntExtra(EXTRA_METERS, 25));
        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (overlay == null) {
            try {
                makeOverlay();
            } catch (Exception e) {
                stopSelf();
                return START_NOT_STICKY;
            }
        }
        if (!sensorsOn) startSensors();
        lastMoveAt = SystemClock.elapsedRealtime();
        if (provider == null) loadCamera();
        handler.removeCallbacks(tick);
        handler.post(tick);
        return START_NOT_STICKY;
    }

    // ------------------------------------------------------------------ uppstart

    private void startSensors() {
        sensorsOn = true;
        try {
            lm.removeUpdates(this);
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
                if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 2000, 0, this, Looper.getMainLooper());
                }
            }
        } catch (Exception e) {
            status = "GPS-fel";
        }
        sm.unregisterListener(this);
        Sensor sensor = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (sensor != null) sm.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
        Sensor baro = sm.getDefaultSensor(Sensor.TYPE_PRESSURE);
        if (baro != null) sm.registerListener(this, baro, SensorManager.SENSOR_DELAY_NORMAL);
    }

    private void loadCamera() {
        final ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            try {
                if (!alive) return;
                provider = future.get();
                running = true;              // insamlingen startar direkt
                generation++;
                status = "Insamling på";
            } catch (Exception e) {
                status = "Kamerafel";
            }
            refresh();
        }, main);
    }

    private Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("capture", "Taxi Street Capture", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 2, new Intent(this, CaptureService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, "capture")
                .setSmallIcon(android.R.drawable.ic_menu_camera)
                .setContentTitle("Taxi Street Capture")
                .setContentText("Fotar gatan medan du kör. Inget skickas någonstans.")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Avsluta", stop)
                .build();
    }

    private void makeOverlay() {
        overlay = new Button(this);
        overlay.setTextColor(0xffffffff);
        overlay.setAllCaps(false);
        overlay.setTextSize(13);
        params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.LEFT;
        params.x = 20;
        params.y = 240;
        wm.addView(overlay, params);
        overlay.setOnClickListener(v -> toggle());
        overlay.setOnTouchListener(new View.OnTouchListener() {
            float x, y;
            int sx, sy;
            boolean drag;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        x = e.getRawX();
                        y = e.getRawY();
                        sx = params.x;
                        sy = params.y;
                        drag = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - x, dy = e.getRawY() - y;
                        if (Math.abs(dx) + Math.abs(dy) > 12) drag = true;
                        if (drag) {
                            params.x = Math.max(0, sx + (int) dx);
                            params.y = Math.max(0, sy + (int) dy);
                            wm.updateViewLayout(overlay, params);
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!drag) v.performClick();
                        return true;
                    default:
                        return true;
                }
            }
        });
        refresh();
    }

    // ------------------------------------------------------------------ styrning

    private void toggle() {
        if (provider == null) {
            status = "Vänta på kameran";
            refresh();
            return;
        }
        running = !running;
        generation++;
        if (!running) {
            unbindCamera();
            status = "Pausad";
        } else {
            lastMoveAt = SystemClock.elapsedRealtime();
            status = "Insamling på";
        }
        refresh();
    }

    /** Körs varje sekund: avgör om det är dags för en bild. */
    private void step() {
        long now = SystemClock.elapsedRealtime();
        boolean gpsFresh = fresh();
        float speed = (gpsFresh && fix.hasSpeed()) ? fix.getSpeed() : 0f;
        if (speed > 1f) lastMoveAt = now;

        if (!running) {
            if (camera != null) unbindCamera();
            refresh();
            return;
        }

        // Står bilen still en stund får kameran vila (sparar batteri och värme).
        if (camera != null && !busy && now - lastMoveAt > SLEEP_AFTER_MS && now - lastShotAt > SLEEP_AFTER_MS) {
            unbindCamera();
            status = "Vilar, står still";
        }

        if (!gpsFresh) {
            status = "Väntar på GPS";
            refresh();
            return;
        }
        if (fix.getAccuracy() > MAX_ACCURACY_M) {
            status = "Väntar på bättre GPS";
            refresh();
            return;
        }

        float moved = lastShot == null ? Float.MAX_VALUE : fix.distanceTo(lastShot);
        if (moved < meters) {
            if (camera != null && !busy) status = "Insamling på";
            refresh();
            return;
        }

        if (camera == null) {
            if (bindCamera()) status = "Kameran vaknar";
            refresh();
            return;
        }
        if (busy || now < cameraReadyAt || now - lastShotAt < MIN_GAP_MS) {
            refresh();
            return;
        }

        Double dir = heading(fix);
        if (dir == null) {
            status = "Väntar på riktning";
            refresh();
            return;
        }
        capture(new Location(fix), dir, headingSource);
    }

    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    private boolean bindCamera() {
        if (provider == null) return false;
        try {
            if (!provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) {
                status = "Bakkamera saknas";
                return false;
            }
            android.content.SharedPreferences prefs = getSharedPreferences("settings", MODE_PRIVATE);
            lens = Lenses.chosen(provider, prefs);
            CameraSelector sel = Lenses.selector(provider, lens);
            shotSize = Lenses.size(prefs);
            int cs = prefs.getInt("camside", 0);
            if (cs != camSide) { camSide = cs; biasN = 0; }
            ResolutionSelector rs = new ResolutionSelector.Builder()
                    .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                    .setResolutionStrategy(new ResolutionStrategy(shotSize,
                            ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER))
                    .build();
            ImageCapture.Builder b = new ImageCapture.Builder()
                    .setResolutionSelector(rs)
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                    .setJpegQuality(92);             // 75 suddade bort fina detaljer som fönsterspröjsar
            aeExp = 0;
            aeIso = 0;
            // Läs kamerans egen ljusmätning från varje bildruta den tar i bakgrunden.
            new Camera2Interop.Extender<>(b).setSessionCaptureCallback(new CameraCaptureSession.CaptureCallback() {
                @Override
                public void onCaptureCompleted(@NonNull CameraCaptureSession session, @NonNull CaptureRequest request,
                                               @NonNull TotalCaptureResult r) {
                    Integer mode = r.get(CaptureResult.CONTROL_AE_MODE);
                    if (mode != null && mode == CameraMetadata.CONTROL_AE_MODE_OFF) return;   // vår egen inställning
                    Long e = r.get(CaptureResult.SENSOR_EXPOSURE_TIME);
                    Integer iso = r.get(CaptureResult.SENSOR_SENSITIVITY);
                    if (e != null && iso != null && e > 0 && iso > 0) {
                        aeExp = e;
                        aeIso = iso;
                    }
                }
            });
            ImageCapture ic = b.build();
            provider.unbindAll();
            cam = provider.bindToLifecycle(this, sel, ic);
            if (lens != null && lens.zoom < 0.99f) cam.getCameraControl().setZoomRatio(lens.zoom);
            readAbilities(prefs.getBoolean("sharp", true));
            applyBase();
            camera = ic;
            cameraReadyAt = SystemClock.elapsedRealtime() + WARMUP_MS;
            return true;
        } catch (Exception e) {
            camera = null;
            cam = null;
            status = "Kamerafel";
            return false;
        }
    }

    /** Vad kameran klarar: manuell slutartid och ISO, och om linsen kan ställa skärpa. */
    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    private void readAbilities(boolean wanted) {
        sharp = false;
        afCapable = false;
        if (!wanted || cam == null) return;
        try {
            Camera2CameraInfo info = Camera2CameraInfo.from(cam.getCameraInfo());
            int[] caps = info.getCameraCharacteristic(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES);
            boolean manual = false;
            if (caps != null) for (int c : caps) if (c == CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR) manual = true;
            isoRange = info.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_SENSITIVITY_RANGE);
            expRange = info.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_EXPOSURE_TIME_RANGE);
            sharp = manual && isoRange != null && expRange != null;
            Float minFocus = info.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE);
            afCapable = minFocus != null && minFocus > 0;
        } catch (Exception e) {
            sharp = false;
        }
    }

    /** Grundläget mellan bilderna: automatisk exponering, men fast fokus långt bort. */
    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    private CaptureRequestOptions.Builder base() {
        CaptureRequestOptions.Builder o = new CaptureRequestOptions.Builder();
        if (sharp && afCapable) {
            o.setCaptureRequestOption(CaptureRequest.CONTROL_AF_MODE, CameraMetadata.CONTROL_AF_MODE_OFF);
            o.setCaptureRequestOption(CaptureRequest.LENS_FOCUS_DISTANCE, FOCUS_DIOPTERS);
        }
        return o;
    }

    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    private void applyBase() {
        if (cam == null) return;
        try {
            Camera2CameraControl.from(cam.getCameraControl()).setCaptureRequestOptions(base().build());
        } catch (Exception ignored) {
        }
    }

    /**
     * Räknar om kamerans egen ljusmätning till en kort slutartid. Ju fortare bilen kör,
     * desto kortare tid, så att ett hus tio meter bort rör sig högst 1,5 bildpunkter under
     * exponeringen. Ljuset som fattas tas igen med högre ISO. Returnerar {tid i ns, ISO} eller null.
     */
    private long[] shortExposure(Location l) {
        if (!sharp || aeExp <= 0 || aeIso <= 0 || lens == null || shotSize == null) return null;
        double v = Math.max(l.hasSpeed() ? l.getSpeed() : 0, 2.0);                // m/s
        double px = Math.max(shotSize.getWidth(), shotSize.getHeight());
        double pxPerRad = px / Math.toRadians(lens.fovLandscape);
        double tMax = BLUR_PX * BLUR_DIST_M / (v * pxPerRad);                      // sekunder
        tMax = Math.max(1 / 4000.0, Math.min(1 / 125.0, tMax));
        double light = aeExp / 1e9 * aeIso * EV_BOOST;                             // sekunder × ISO
        int isoLo = isoRange.getLower(), isoHi = Math.min(isoRange.getUpper(), ISO_CAP);
        double t = Math.min(tMax, light / isoLo);
        double iso = light / t;
        if (iso > isoHi) {                     // mörkt: ISO i taket, då får tiden bli längre
            iso = isoHi;
            t = Math.min(light / iso, 1 / 30.0);
        }
        iso = Math.max(isoLo, iso);
        long ns = Math.max(expRange.getLower(), Math.min(expRange.getUpper(), Math.round(t * 1e9)));
        return new long[]{ns, Math.round(iso)};
    }

    private void unbindCamera() {
        try {
            if (provider != null) provider.unbindAll();
        } catch (Exception ignored) {
        }
        camera = null;
        cam = null;
    }

    // ------------------------------------------------------------------ riktning

    private boolean fresh() {
        return fix != null && SystemClock.elapsedRealtimeNanos() - fix.getElapsedRealtimeNanos() < 15_000_000_000L;
    }

    /**
     * Kamerans riktning i grader från sann nord.
     * Framåt: GPS-färdriktning när bilen rör sig, annars kompass.
     * Åt sidan eller bakåt: kompassen mäter vart kameran pekar, men bilens plåt stör den. När bilen rullar
     * jämförs kompassen med färdriktningen plus sidan, och felet (som ändras långsamt) dras av. Är felet
     * ostadigt, eller saknas kompass, används färdriktningen plus sidan när bilen rullar.
     */
    private Double heading(Location l) {
        boolean moving = l.hasBearing() && l.hasSpeed() && l.getSpeed() >= GPS_HEADING_SPEED;
        if (camSide == 0) {
            if (moving) {
                headingSource = "gps";
                return (double) l.getBearing();
            }
            headingSource = "kompass";
            return compass(l);
        }
        double side = SIDE_DEG[camSide];
        Double c = compass(l);
        if (moving && c != null) {
            double d = Math.toRadians(c - l.getBearing() - side);
            if (biasN == 0) { biasSin = Math.sin(d); biasCos = Math.cos(d); }
            else { biasSin = biasSin * 0.9 + Math.sin(d) * 0.1; biasCos = biasCos * 0.9 + Math.cos(d) * 0.1; }
            biasN++;
        }
        if (c != null && biasN >= 5 && Math.hypot(biasSin, biasCos) > 0.6) {
            double bias = Math.toDegrees(Math.atan2(biasSin, biasCos));
            headingSource = "kompass_rattad";
            return (c - bias + 720) % 360;
        }
        if (moving) {
            headingSource = "gps_sida";
            return (l.getBearing() + side + 720) % 360;
        }
        headingSource = "kompass";
        return c;
    }

    private Double compass(Location l) {
        if (rotation == null || SystemClock.elapsedRealtime() - sensorTime > 5000) return null;
        float[] r = new float[9];
        SensorManager.getRotationMatrixFromVector(r, rotation);
        // Bakkameran tittar längs telefonens negativa Z-axel.
        double east = -r[2];
        double north = -r[5];
        if (Math.hypot(east, north) < 0.15) return null;   // kameran pekar rakt upp eller ner
        double magnetic = Math.toDegrees(Math.atan2(east, north));
        GeomagneticField field = new GeomagneticField((float) l.getLatitude(), (float) l.getLongitude(),
                (float) l.getAltitude(), System.currentTimeMillis());
        return (magnetic + field.getDeclination() + 360) % 360;
    }

    /** Kamerans lutning mot horisonten i grader: plus = pekar uppåt, minus = pekar nedåt. */
    private Double pitch() {
        if (rotation == null || SystemClock.elapsedRealtime() - sensorTime > 5000) return null;
        float[] r = new float[9];
        SensorManager.getRotationMatrixFromVector(r, rotation);
        // Bakkameran tittar längs telefonens negativa Z-axel; r[8] är Z-axelns uppåtkomponent.
        double up = Math.max(-1.0, Math.min(1.0, -r[8]));
        return Math.toDegrees(Math.asin(up));
    }

    // ------------------------------------------------------------------ fotografering

    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    private void capture(final Location l, final double dir, final String source) {
        if (camera == null) return;
        busy = true;
        long[] exp = shortExposure(l);
        if (exp == null || cam == null) {
            shotInfo = ";skarpa=" + (sharp ? "ingen_matning" : "av");
            shoot(l, dir, source, false);
            return;
        }
        shotInfo = String.format(Locale.US, ";skarpa=pa;slutartid_ms=%.2f;iso=%d;auto_slutartid_ms=%.2f;auto_iso=%d",
                exp[0] / 1e6, exp[1], aeExp / 1e6, aeIso);
        CaptureRequestOptions.Builder o = base()
                .setCaptureRequestOption(CaptureRequest.CONTROL_AE_MODE, CameraMetadata.CONTROL_AE_MODE_OFF)
                .setCaptureRequestOption(CaptureRequest.SENSOR_EXPOSURE_TIME, exp[0])
                .setCaptureRequestOption(CaptureRequest.SENSOR_SENSITIVITY, (int) exp[1])
                .setCaptureRequestOption(CaptureRequest.SENSOR_FRAME_DURATION, Math.max(exp[0], 33_333_333L));
        try {
            Camera2CameraControl.from(cam.getCameraControl()).setCaptureRequestOptions(o.build())
                    .addListener(() -> shoot(l, dir, source, true), main);
        } catch (Exception e) {
            shotInfo = ";skarpa=fel";
            shoot(l, dir, source, false);
        }
    }

    private void shoot(final Location l, final double dir, final String source, final boolean manual) {
        final ImageCapture cam = camera;
        if (cam == null) {
            busy = false;
            return;
        }
        lastShotAt = SystemClock.elapsedRealtime();
        final long time = System.currentTimeMillis();
        final Double tilt = pitch();
        final boolean baroFresh = !Float.isNaN(pressure) && SystemClock.elapsedRealtime() - pressureTime < 10000;
        final Float hpa = baroFresh ? Float.valueOf(pressure) : null;
        final long token = generation;
        final String name = "taxi_" + time + ".jpg";
        final File tmp = new File(getCacheDir(), name);
        try {
            cam.setTargetRotation(wm.getDefaultDisplay().getRotation());
        } catch (Exception ignored) {
        }
        cam.takePicture(new ImageCapture.OutputFileOptions.Builder(tmp).build(), main,
                new ImageCapture.OnImageSavedCallback() {
                    @Override
                    public void onError(ImageCaptureException e) {
                        if (manual) applyBase();
                        busy = false;
                        tmp.delete();
                        unbindCamera();           // väcks igen vid nästa sträcka
                        status = "Fotofel, försöker igen";
                        refresh();
                    }

                    @Override
                    public void onImageSaved(ImageCapture.OutputFileResults result) {
                        if (manual) applyBase();      // automatiken mäter ljuset igen till nästa bild
                        try {
                            if (token != generation) return;
                            writeExif(tmp, l, dir, source, time, tilt, hpa);
                            publish(tmp, name);
                            lastShot = l;
                            count++;
                            status = "Bild sparad";
                            maybePack();
                        } catch (Exception e) {
                            status = "Sparfel";
                        } finally {
                            tmp.delete();
                            busy = false;
                            refresh();
                        }
                    }
                });
    }

    /**
     * Höjd från satellitpositioneringen. Telefonen blandar själv GPS, Galileo, GLONASS och BeiDou.
     * hojd_gps_m är höjd över WGS84-ellipsoiden (ligger ca 25 m över havsnivån i Sverige),
     * hojd_hav_m är höjd över havet (Android 14+), hojd_noggrannhet_m är uppskattat fel i höjd.
     */
    private String altitudeFields(Location l) {
        StringBuilder sb = new StringBuilder();
        if (l.hasAltitude()) sb.append(String.format(Locale.US, ";hojd_gps_m=%.1f", l.getAltitude()));
        if (Build.VERSION.SDK_INT >= 34 && l.hasMslAltitude()) {
            sb.append(String.format(Locale.US, ";hojd_hav_m=%.1f", l.getMslAltitudeMeters()));
        }
        if (l.hasVerticalAccuracy()) {
            sb.append(String.format(Locale.US, ";hojd_noggrannhet_m=%.1f", l.getVerticalAccuracyMeters()));
        }
        return sb.toString();
    }

    private void writeExif(File file, Location l, double dir, String source, long time, Double tilt, Float hpa) throws IOException {
        ExifInterface ex = new ExifInterface(file.getAbsolutePath());
        ex.setGpsInfo(l);
        ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION_REF, "T");
        ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION, Math.round(dir * 100) + "/100");
        long kmh = l.hasSpeed() ? Math.round(l.getSpeed() * 3.6) : -1;
        // Android nollställer EXIF-platsfälten när en bild delas till en annan app. Därför
        // ligger position och riktning också i kommentaren, som följer med vid delning.
        ex.setAttribute(ExifInterface.TAG_USER_COMMENT, "utc_ms=" + time + ";kamera_sida=" + new String[]{"fram", "hoger", "vanster", "bak"}[camSide] + ";riktning=" + source
                + ";noggrannhet_m=" + Math.round(l.getAccuracy()) + ";fart_kmh=" + kmh
                + String.format(Locale.US, ";lat=%.6f;lon=%.6f;riktning_grader=%.1f",
                        l.getLatitude(), l.getLongitude(), dir)
                + (tilt != null ? String.format(Locale.US, ";lutning_grader=%.1f", tilt) : "")
                + altitudeFields(l)
                + (hpa != null ? String.format(Locale.US, ";tryck_hpa=%.2f", hpa) : "")
                + (lens != null ? String.format(Locale.US, ";kamera=%s;zoom=%.2f;synfalt_staende_grader=%.1f;synfalt_liggande_grader=%.1f",
                        lens.id, lens.zoom, lens.fovPortrait, lens.fovLandscape) : "")
                + shotInfo);
        ex.saveAttributes();
    }

    private final java.util.concurrent.ExecutorService packExec = java.util.concurrent.Executors.newSingleThreadExecutor();
    private int sincePackCheck;

    /** Packar färdiga bilder till zip när de väntande bilderna når gränsen (inställning, förval 250 MB). */
    private void maybePack() {
        if (++sincePackCheck < 10) return;                  // räkna om bara var tionde bild
        sincePackCheck = 0;
        final long limit = getSharedPreferences("settings", MODE_PRIVATE).getInt("ziplimit", 250) * 1024L * 1024L;
        if (limit <= 0 || Packer.busy()) return;
        packExec.execute(() -> {
            if (Packer.pending(this) < limit) return;
            String r = Packer.run(this, limit, false);
            if (r != null) {
                status = r;
                if (r.contains("inte automatiskt")) getSharedPreferences("settings", MODE_PRIVATE).edit().putInt("ziplimit", 0).apply();
                handler.post(this::refresh);
            }
        });
    }

    private void publish(File tmp, String name) throws IOException {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            cv.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/TaxiStreetCapture");
            cv.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) throw new IOException("Kunde inte skapa bild");
            try (InputStream in = new FileInputStream(tmp);
                 OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IOException("Ingen utström");
                copy(in, out);
            } catch (IOException e) {
                getContentResolver().delete(uri, null, null);
                throw e;
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContentResolver().update(uri, done, null, null);
        } else {
            // Äldre Android: kopiera (inte flytta) till appens bildmapp, cache och lagring kan ligga på olika minnen.
            File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
            if (dir == null) throw new IOException("Ingen bildmapp");
            try (InputStream in = new FileInputStream(tmp);
                 OutputStream out = new FileOutputStream(new File(dir, name))) {
                copy(in, out);
            }
        }
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
    }

    // ------------------------------------------------------------------ knappen ovanpå Waze

    private void refresh() {
        if (overlay == null) return;
        String line1 = (running ? "PÅ" : "AV") + " · " + count + " bilder · " + meters + " m";
        overlay.setText(line1 + "\n" + status);
        int color = !running ? 0xff555e68 : ("Insamling på".equals(status) || "Bild sparad".equals(status) ? 0xff16743a : 0xff8a6d1a);
        overlay.setBackgroundTintList(ColorStateList.valueOf(color));
        overlay.setContentDescription(line1 + ", " + status);
    }

    // ------------------------------------------------------------------ sensorer

    @Override
    public void onLocationChanged(Location l) {
        boolean isGps = LocationManager.GPS_PROVIDER.equals(l.getProvider());
        boolean haveGps = fix != null && fresh() && LocationManager.GPS_PROVIDER.equals(fix.getProvider());
        if (isGps || !haveGps) fix = new Location(l);
    }

    // Krävs för att inte krascha på Android 10 och äldre.
    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {
    }

    @Override
    public void onProviderEnabled(String provider) {
    }

    @Override
    public void onProviderDisabled(String provider) {
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_PRESSURE) {
            pressure = e.values[0];
            pressureTime = SystemClock.elapsedRealtime();
            return;
        }
        rotation = e.values.clone();
        sensorTime = SystemClock.elapsedRealtime();
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) {
    }

    @Override
    public void onDestroy() {
        alive = false;
        running = false;
        handler.removeCallbacksAndMessages(null);
        unbindCamera();
        try {
            lm.removeUpdates(this);
        } catch (Exception ignored) {
        }
        sm.unregisterListener(this);
        if (overlay != null) {
            try {
                wm.removeView(overlay);
            } catch (Exception ignored) {
            }
            overlay = null;
        }
        stopForeground(true);
        super.onDestroy();
    }
}
