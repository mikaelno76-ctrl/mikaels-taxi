package se.mikaels.taxi.capture;

import android.content.SharedPreferences;
import android.hardware.camera2.CameraCharacteristics;
import android.os.Build;
import android.util.Range;
import android.util.Size;
import android.util.SizeF;

import androidx.annotation.OptIn;
import androidx.camera.camera2.interop.Camera2CameraInfo;
import androidx.camera.camera2.interop.ExperimentalCamera2Interop;
import androidx.camera.core.CameraInfo;
import androidx.camera.core.CameraSelector;
import androidx.camera.lifecycle.ProcessCameraProvider;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Bakkamerans linser. Många telefoner (till exempel Samsung Galaxy S22 Ultra) har
 * en vidvinkellins som nås antingen som en egen kamera eller genom att zooma ut
 * till 0,6×. Vidvinkeln får med mest av gatan och husen per bild.
 */
final class Lenses {

    static final class Lens {
        final String id;          // kamerans id hos Android
        final float zoom;         // 1 = linsens eget läge, under 1 = utzoomat till vidvinkel
        final double fovPortrait; // synfält på bredden när telefonen står upp, i grader
        final double fovLandscape;
        final String label;

        Lens(String id, float zoom, double fovPortrait, double fovLandscape, String label) {
            this.id = id;
            this.zoom = zoom;
            this.fovPortrait = fovPortrait;
            this.fovLandscape = fovLandscape;
            this.label = label;
        }

        String key() {
            return id + "@" + zoom;
        }
    }

    /** Bildstorlekar (4:3). Index sparas i inställningarna. */
    static final Size[] SIZES = {new Size(1280, 960), new Size(1920, 1440), new Size(2560, 1920), new Size(4000, 3000)};
    static final String[] SIZE_LABELS = {
            "Liten 1280 × 960 (ca 0,4 MB per bild)",
            "Mellan 1920 × 1440 (ca 0,9 MB per bild)",
            "Stor 2560 × 1920 (ca 1,5 MB per bild), rekommenderas",
            "Full 4000 × 3000 (ca 3,5 MB per bild)"};

    private Lenses() {
    }

    private static double fov(float size, float focal) {
        return Math.toDegrees(2 * Math.atan(size / (2 * focal)));
    }

    private static double zoomed(double fov, float zoom) {
        return Math.toDegrees(2 * Math.atan(Math.tan(Math.toRadians(fov / 2)) / zoom));
    }

    /** Alla bakåtriktade linser, bredast först. */
    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    static List<Lens> list(ProcessCameraProvider provider) {
        List<Lens> out = new ArrayList<>();
        for (CameraInfo info : provider.getAvailableCameraInfos()) {
            try {
                if (info.getLensFacing() != CameraSelector.LENS_FACING_BACK) continue;
                Camera2CameraInfo c2 = Camera2CameraInfo.from(info);
                String id = c2.getCameraId();
                float[] fl = c2.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS);
                SizeF sensor = c2.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
                if (fl == null || fl.length == 0 || sensor == null) continue;
                double land = fov(Math.max(sensor.getWidth(), sensor.getHeight()), fl[0]);
                double port = fov(Math.min(sensor.getWidth(), sensor.getHeight()), fl[0]);
                out.add(new Lens(id, 1f, port, land, String.format(Locale.US,
                        "Kamera %s – %.0f° bred (%s)", id, port, port > 80 ? "vidvinkel" : port > 45 ? "huvudkamera" : "tele")));
                float min = 1f;
                if (Build.VERSION.SDK_INT >= 30) {
                    Range<Float> r = c2.getCameraCharacteristic(CameraCharacteristics.CONTROL_ZOOM_RATIO_RANGE);
                    if (r != null) min = r.getLower();
                }
                if (min < 0.95f) {
                    double p2 = zoomed(port, min), l2 = zoomed(land, min);
                    out.add(new Lens(id, min, p2, l2, String.format(Locale.US,
                            "Kamera %s utzoomad %.1f× – %.0f° bred (vidvinkel)", id, min, p2)));
                }
            } catch (Exception ignored) {
            }
        }
        out.sort((a, b) -> Double.compare(b.fovPortrait, a.fovPortrait));
        return out;
    }

    /** Den sparade linsen, annars den bredaste som finns. */
    static Lens chosen(ProcessCameraProvider provider, SharedPreferences prefs) {
        List<Lens> all = list(provider);
        if (all.isEmpty()) return null;
        String want = prefs.getString("lens", null);
        if (want != null) for (Lens l : all) if (l.key().equals(want)) return l;
        return all.get(0);
    }

    /** Väljare för en viss kamera. */
    @OptIn(markerClass = ExperimentalCamera2Interop.class)
    static CameraSelector selector(ProcessCameraProvider provider, Lens lens) {
        if (lens != null) {
            for (CameraInfo info : provider.getAvailableCameraInfos()) {
                try {
                    if (Camera2CameraInfo.from(info).getCameraId().equals(lens.id)) return info.getCameraSelector();
                } catch (Exception ignored) {
                }
            }
        }
        return CameraSelector.DEFAULT_BACK_CAMERA;
    }

    static Size size(SharedPreferences prefs) {
        int i = Math.max(0, Math.min(SIZES.length - 1, prefs.getInt("size", 2)));
        return SIZES[i];
    }
}
