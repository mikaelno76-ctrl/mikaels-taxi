package se.mikaels.taxi.capture;

import android.Manifest;
import android.content.Context;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.location.*;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.widget.*;
import androidx.activity.ComponentActivity;
import androidx.camera.core.*;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.camera.core.resolutionselector.*;
import androidx.exifinterface.media.ExifInterface;
import com.google.common.util.concurrent.ListenableFuture;
import java.io.*;
import java.util.*;

public class MainActivity extends ComponentActivity implements SensorEventListener, LocationListener {
 private final Handler h=new Handler(Looper.getMainLooper());
 private PreviewView preview; private TextView status; private Button start, flip;
 private ImageCapture camera; private ProcessCameraProvider provider;
 private LocationManager lm; private SensorManager sm;
 private Location fix; private float[] rotation; private long sensorTime;
 private boolean running=false, busy=false, front=false, active=false, ready=false;
 private int count=0; private String message="Redo"; private long generation=0;
 private final Runnable tick=new Runnable(){public void run(){if(!running)return; capture(); h.postDelayed(this,10000);}};
 @Override public void onCreate(Bundle b){super.onCreate(b);
 getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
 LinearLayout root=new LinearLayout(this); root.setOrientation(1); root.setPadding(16,48,16,24);
 status=new TextView(this); status.setTextSize(17); root.addView(status);
 preview=new PreviewView(this); root.addView(preview,new LinearLayout.LayoutParams(-1,0,1));
 flip=new Button(this); flip.setText("Byt kamera"); root.addView(flip);
 start=new Button(this); start.setText("START"); root.addView(start); setContentView(root);
 lm=(LocationManager)getSystemService(LOCATION_SERVICE); sm=(SensorManager)getSystemService(SENSOR_SERVICE);
 flip.setOnClickListener(v->{if(!running&&!busy){front=!front; bindCamera();}});
 start.setOnClickListener(v->{if(running)stop();else if(!permissions())ask();else if(ready){running=true;generation++;message="Insamling aktiv";h.post(tick);refresh();}});
 refresh(); if(!permissions())ask();
 }
 private boolean permissions(){return checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED && (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED);}
 private void ask(){requestPermissions(new String[]{Manifest.permission.CAMERA,Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},1);}
 @Override public void onRequestPermissionsResult(int r,String[] p,int[] g){super.onRequestPermissionsResult(r,p,g);if(permissions()&&active)activate();else{message="Kamera och position krävs";refresh();}}
 @Override protected void onResume(){super.onResume();active=true;if(permissions())activate();}
 @Override protected void onPause(){active=false;stop();ready=false;camera=null;if(provider!=null)provider.unbindAll();lm.removeUpdates(this);sm.unregisterListener(this);fix=null;rotation=null;super.onPause();}
 private void activate(){
 try{lm.removeUpdates(this);if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED && lm.isProviderEnabled(LocationManager.GPS_PROVIDER))lm.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,0,this);if(lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER))lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,2000,0,this);}catch(Exception e){message="Positionsfel: "+e.getMessage();}
 Sensor s=sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);if(s!=null)sm.registerListener(this,s,SensorManager.SENSOR_DELAY_UI);
 ListenableFuture<ProcessCameraProvider> f=ProcessCameraProvider.getInstance(this);
 f.addListener(()->{try{provider=f.get();if(active)bindCamera();}catch(Exception e){message="Kamerafel: "+e.getMessage();refresh();}},getMainExecutor());
 }
 private void bindCamera(){if(provider==null||!active)return;ready=false;camera=null;
 try{CameraSelector selector=front?CameraSelector.DEFAULT_FRONT_CAMERA:CameraSelector.DEFAULT_BACK_CAMERA;
 if(!provider.hasCamera(selector)){front=!front;message="Vald kamera saknas";refresh();return;}
 provider.unbindAll();Preview p=new Preview.Builder().build();p.setSurfaceProvider(preview.getSurfaceProvider());
 ResolutionSelector rs=new ResolutionSelector.Builder().setResolutionStrategy(new ResolutionStrategy(new android.util.Size(1280,720),ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)).build();
 camera=new ImageCapture.Builder().setResolutionSelector(rs).setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).setJpegQuality(75).build();
 provider.bindToLifecycle(this,selector,p,camera);ready=true;message="Kamera redo";
 }catch(Exception e){message="Kamerafel: "+e.getMessage();}refresh();}
 private void stop(){running=false;generation++;h.removeCallbacks(tick);message="Stoppad";refresh();}
 private boolean fresh(){return fix!=null && SystemClock.elapsedRealtimeNanos()-fix.getElapsedRealtimeNanos()<15000000000L;}
 private Double heading(Location l){if(rotation==null||SystemClock.elapsedRealtime()-sensorTime>5000)return null;
 float[] r=new float[9];SensorManager.getRotationMatrixFromVector(r,rotation);
 double east=r[2]*(front?1:-1), north=r[5]*(front?1:-1);
 if(Math.hypot(east,north)<0.15)return null;
 double magnetic=Math.toDegrees(Math.atan2(east,north));
 GeomagneticField field=new GeomagneticField((float)l.getLatitude(),(float)l.getLongitude(),(float)l.getAltitude(),System.currentTimeMillis());
 return (magnetic+field.getDeclination()+360)%360;}
 private String direction(double d){return new String[]{"N","NO","O","SO","S","SV","V","NV"}[(int)Math.round(d/45)%8];}
 private void refresh(){if(status==null)return;Double d=fresh()?heading(fix):null;status.setText(message+"\nBilder: "+count+" • "+(front?"Framkamera":"Bakkamera")+"\n"+(fresh()?String.format(Locale.US,"GPS %.5f, %.5f ±%.0f m",fix.getLatitude(),fix.getLongitude(),fix.getAccuracy()):"Väntar på GPS")+"\n"+(d==null?"Riktning okänd":String.format(Locale.US,"%s %.0f° (sann nord)",direction(d),d)));start.setText(running?"STOPP":"START");start.setEnabled(running||ready||!permissions());flip.setEnabled(!running&&!busy);}
 @Override public void onLocationChanged(Location l){if(fix==null||l.getElapsedRealtimeNanos()>fix.getElapsedRealtimeNanos()&&(l.getAccuracy()<=fix.getAccuracy()*2||!fresh()))fix=new Location(l);refresh();}
 @Override public void onAccuracyChanged(Sensor s,int a){}
 @Override public void onSensorChanged(SensorEvent e){rotation=e.values.clone();sensorTime=SystemClock.elapsedRealtime();refresh();}
 private void capture(){if(busy||camera==null)return;if(!fresh()||heading(fix)==null){message="Hoppar över: GPS eller riktning saknas";refresh();return;}
 final Location l=new Location(fix);final double d=heading(l);final long time=System.currentTimeMillis(), token=generation;final boolean wasFront=front;
 final String name="taxi_"+time+".jpg"; final File tmp=new File(getCacheDir(),name);busy=true;
 camera.setTargetRotation(preview.getDisplay().getRotation());
 camera.takePicture(new ImageCapture.OutputFileOptions.Builder(tmp).build(),getMainExecutor(),new ImageCapture.OnImageSavedCallback(){
 public void onError(ImageCaptureException e){busy=false;tmp.delete();message="Fotofel: "+e.getMessage();refresh();}
 public void onImageSaved(ImageCapture.OutputFileResults result){try{if(token!=generation)return;
 ExifInterface ex=new ExifInterface(tmp);ex.setGpsInfo(l);ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION_REF,"T");ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION,Math.round(d*100)+"/100");ex.setAttribute(ExifInterface.TAG_USER_COMMENT,"utc_ms="+time+";camera="+(wasFront?"front":"back")+";accuracy_m="+l.getAccuracy());ex.saveAttributes();
 if(Build.VERSION.SDK_INT>=29){ContentValues cv=new ContentValues();cv.put(MediaStore.Images.Media.DISPLAY_NAME,name);cv.put(MediaStore.Images.Media.MIME_TYPE,"image/jpeg");cv.put(MediaStore.Images.Media.RELATIVE_PATH,"Pictures/TaxiStreetCapture");cv.put(MediaStore.Images.Media.IS_PENDING,1);
 android.net.Uri uri=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,cv);if(uri==null)throw new IOException("Kunde inte skapa bild");
 try{try(InputStream in=new FileInputStream(tmp);OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("Ingen utström");byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}cv.clear();cv.put(MediaStore.Images.Media.IS_PENDING,0);getContentResolver().update(uri,cv,null,null);}catch(Exception e){getContentResolver().delete(uri,null,null);throw e;}
 }else{File dir=getExternalFilesDir(Environment.DIRECTORY_PICTURES);if(dir==null||!tmp.renameTo(new File(dir,name)))throw new IOException("Kunde inte spara");}
 count++;message="Bild sparad";
 }catch(Exception e){message="Sparfel: "+e.getMessage();}finally{tmp.delete();busy=false;refresh();}}
 });}
}
