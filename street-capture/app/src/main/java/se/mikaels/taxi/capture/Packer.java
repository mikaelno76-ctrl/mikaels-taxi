package se.mikaels.taxi.capture;

import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.provider.MediaStore;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/**
 * Packar färdiga bilder till zip-batchar och raderar originalen först när zip-filen är kontrollerad.
 * JPEG går inte att komprimera, så zip används bara som förpackning (STORED, snabbt).
 * Zip-filerna hamnar i Download/TaxiStreetCapture som bilder_001_..., bilder_002_...
 */
final class Packer {
    private static final String IMG_PATH = "Pictures/TaxiStreetCapture/";
    private static final String ZIP_PATH = "Download/TaxiStreetCapture/";
    private static final AtomicBoolean BUSY = new AtomicBoolean(false);
    private static final long RESERVE = 150L << 20;      // fritt utrymme som ska finnas utöver zip-filen

    private Packer() {}

    static final class Item {
        String name; long size; Uri uri; File file;
        InputStream open(Context c) throws IOException {
            if (file != null) return new FileInputStream(file);
            InputStream in = c.getContentResolver().openInputStream(uri);
            if (in == null) throw new IOException("Kunde inte öppna " + name);
            return in;
        }
    }

    static boolean busy() { return BUSY.get(); }

    /** Antal färdiga zip-filer. */
    static int zipCount(Context c) {
        int n = 0;
        if (Build.VERSION.SDK_INT >= 29) {
            try (Cursor q = c.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    new String[]{MediaStore.MediaColumns.DISPLAY_NAME},
                    MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?",
                    new String[]{ZIP_PATH + "%", "bilder_%"}, null)) {
                if (q != null) n = q.getCount();
            } catch (Exception ignored) { }
        } else {
            File[] fs = zipDir(c).listFiles();
            if (fs != null) for (File f : fs) if (f.getName().startsWith("bilder_")) n++;
        }
        return n;
    }

    private static File zipDir(Context c) {
        File d = c.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (d != null && !d.exists()) d.mkdirs();
        return d;
    }

    private static int nextNumber(Context c) {
        int max = 0;
        Pattern p = Pattern.compile("bilder_(\\d+)_");
        List<String> names = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 29) {
            try (Cursor q = c.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    new String[]{MediaStore.MediaColumns.DISPLAY_NAME},
                    MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?",
                    new String[]{ZIP_PATH + "%", "bilder_%"}, null)) {
                while (q != null && q.moveToNext()) names.add(q.getString(0));
            } catch (Exception ignored) { }
        } else {
            File[] fs = zipDir(c).listFiles();
            if (fs != null) for (File f : fs) names.add(f.getName());
        }
        for (String s : names) {
            Matcher m = p.matcher(s);
            if (m.find()) max = Math.max(max, Integer.parseInt(m.group(1)));
        }
        return max + 1;
    }

    private static List<Item> images(Context c) {
        List<Item> out = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 29) {
            try (Cursor q = c.getContentResolver().query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                    new String[]{MediaStore.Images.Media._ID, MediaStore.Images.Media.DISPLAY_NAME, MediaStore.Images.Media.SIZE},
                    MediaStore.Images.Media.RELATIVE_PATH + " LIKE ? AND " + MediaStore.Images.Media.DISPLAY_NAME + " LIKE ?",
                    new String[]{IMG_PATH + "%", "taxi_%"}, MediaStore.Images.Media.DISPLAY_NAME + " ASC")) {
                while (q != null && q.moveToNext()) {
                    Item it = new Item();
                    it.uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, q.getLong(0));
                    it.name = q.getString(1); it.size = q.getLong(2);
                    if (it.size > 0) out.add(it);
                }
            } catch (Exception ignored) { }
        } else {
            File dir = c.getExternalFilesDir(Environment.DIRECTORY_PICTURES);
            File[] fs = dir == null ? null : dir.listFiles();
            if (fs != null) {
                java.util.Arrays.sort(fs);
                for (File f : fs) if (f.getName().startsWith("taxi_") && f.getName().endsWith(".jpg") && f.length() > 0) {
                    Item it = new Item(); it.file = f; it.name = f.getName(); it.size = f.length(); out.add(it);
                }
            }
        }
        return out;
    }

    /** Total storlek på bilder som väntar på att packas, i byte. */
    static long pending(Context c) {
        long s = 0;
        for (Item it : images(c)) s += it.size;
        return s;
    }

    /**
     * Packar en eller flera batchar. limitBytes är största zip-storlek. Med all=true packas även en
     * sista, mindre batch. Returnerar en kort rad som visas för användaren, eller null om inget gjordes.
     */
    static String run(Context c, long limitBytes, boolean all) {
        if (!BUSY.compareAndSet(false, true)) return null;
        try {
            int made = 0;
            while (true) {
                List<Item> all_ = images(c);
                long total = 0;
                for (Item it : all_) total += it.size;
                if (all_.isEmpty() || (!all && total < limitBytes)) break;
                List<Item> batch = new ArrayList<>();
                long sum = 0;
                for (Item it : all_) {
                    if (!batch.isEmpty() && sum + it.size > limitBytes) break;
                    batch.add(it); sum += it.size;
                }
                if (freeBytes(c) < sum + RESERVE) return made > 0 ? made + " zip klara, sedan fullt minne" : "För lite ledigt minne för att packa";
                String err = packBatch(c, batch);
                if (err != null) return err;
                made++;
            }
            return made == 0 ? null : made + (made == 1 ? " zip klar" : " zip klara");
        } finally {
            BUSY.set(false);
        }
    }

    private static long freeBytes(Context c) {
        try { return new StatFs(Environment.getExternalStorageDirectory().getPath()).getAvailableBytes(); }
        catch (Exception e) { return Long.MAX_VALUE; }
    }

    private static String stamp(String name) {
        Matcher m = Pattern.compile("taxi_(\\d+)").matcher(name);
        if (!m.find()) return "x";
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyyMMdd-HHmm", java.util.Locale.US);
        return f.format(new java.util.Date(Long.parseLong(m.group(1))));
    }

    /** Returnerar null vid lyckat resultat, annars ett felmeddelande. Originalen finns kvar vid fel. */
    private static String packBatch(Context c, List<Item> batch) {
        String zname = String.format(java.util.Locale.US, "bilder_%03d_%s_%s.zip", nextNumber(c),
                stamp(batch.get(0).name), stamp(batch.get(batch.size() - 1).name));
        Uri zuri = null; File zfile = null;
        try {
            OutputStream raw;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, zname);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, "application/zip");
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/TaxiStreetCapture");
                cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
                zuri = c.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (zuri == null) return "Kunde inte skapa zip";
                raw = c.getContentResolver().openOutputStream(zuri);
                if (raw == null) throw new IOException("Ingen utström");
            } else {
                zfile = new File(zipDir(c), zname);
                raw = new FileOutputStream(zfile);
            }
            try (ZipOutputStream zo = new ZipOutputStream(new java.io.BufferedOutputStream(raw, 1 << 16))) {
                zo.setLevel(0);
                byte[] buf = new byte[1 << 16];
                for (Item it : batch) {
                    // STORED kräver storlek och CRC i förväg, så vi läser filen två gånger (första gången bara CRC).
                    CRC32 crc = new CRC32(); long n = 0;
                    try (InputStream in = it.open(c)) {
                        int r; while ((r = in.read(buf)) != -1) { crc.update(buf, 0, r); n += r; }
                    }
                    ZipEntry e = new ZipEntry(it.name);
                    e.setMethod(ZipEntry.STORED); e.setSize(n); e.setCompressedSize(n); e.setCrc(crc.getValue());
                    zo.putNextEntry(e);
                    try (InputStream in = it.open(c)) {
                        int r; while ((r = in.read(buf)) != -1) zo.write(buf, 0, r);
                    }
                    zo.closeEntry();
                }
            }
            if (zuri != null) {
                ContentValues done = new ContentValues();
                done.put(MediaStore.MediaColumns.IS_PENDING, 0);
                c.getContentResolver().update(zuri, done, null, null);
            }
            // kontroll: läs zip-filen på nytt, varje bild ska finnas och ha rätt storlek (ZipInputStream kontrollerar CRC)
            try (InputStream zin = zuri != null ? c.getContentResolver().openInputStream(zuri) : new FileInputStream(zfile);
                 ZipInputStream zi = new ZipInputStream(new java.io.BufferedInputStream(zin, 1 << 16))) {
                java.util.Map<String, Long> want = new java.util.HashMap<>();
                for (Item it : batch) want.put(it.name, it.size);
                byte[] buf = new byte[1 << 16];
                ZipEntry e;
                while ((e = zi.getNextEntry()) != null) {
                    long n = 0; int r;
                    while ((r = zi.read(buf)) != -1) n += r;
                    Long w = want.remove(e.getName());
                    if (w == null || w != n) throw new IOException("Kontrollen misslyckades för " + e.getName());
                }
                if (!want.isEmpty()) throw new IOException("Bilder saknas i zip-filen");
            }
        } catch (Exception e) {
            if (zuri != null) { try { c.getContentResolver().delete(zuri, null, null); } catch (Exception ignored) { } }
            if (zfile != null) zfile.delete();
            return "Packning misslyckades, bilderna ligger kvar: " + e.getMessage();
        }
        // zip-filen är kontrollerad, nu får originalen bort
        int failed = 0;
        for (Item it : batch) {
            try {
                boolean ok;
                if (it.file != null) ok = it.file.delete();
                else ok = c.getContentResolver().delete(it.uri, null, null) > 0;
                if (!ok) failed++;
            } catch (Exception e) { failed++; }
        }
        return failed == 0 ? null : "Zip klar men " + failed + " bilder gick inte att radera. Packar inte mer automatiskt.";
    }
}
