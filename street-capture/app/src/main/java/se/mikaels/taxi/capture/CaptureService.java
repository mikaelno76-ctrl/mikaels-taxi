package se.mikaels.taxi.capture;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.location.*;
import android.os.*;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import androidx.lifecycle.LifecycleService;
import androidx.camera.core.*;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.core.resolutionselector.*;
import androidx.exifinterface.media.ExifInterface;
import com.google.common.util.concurrent.ListenableFuture;
import java.io.*;
import java.util.*;

public class CaptureService extends LifecycleService implements SensorEventListener,LocationListener {
 private final Handler h=new Handler(Looper.getMainLooper());
 private WindowManager wm; private Button overlay; private WindowManager.LayoutParams params;
 private ImageCapture camera; private ProcessCameraProvider provider;
 private LocationManager lm; private SensorManager sm;
 private Location fix; private float[] rotation; private long sensorTime;
 private boolean running=false,busy=false,front=false,ready=false,alive=true;
 private int count=0,interval=10; private String message="Redo"; private long generation=0;
 private final Runnable tick=new Runnable(){public void run(){if(!running)return;capture();h.postDelayed(this,interval*1000L);}};
 @Override public void onCreate(){super.onCreate();wm=(WindowManager)getSystemService(WINDOW_SERVICE);lm=(LocationManager)getSystemService(LOCATION_SERVICE);sm=(SensorManager)getSystemService(SENSOR_SERVICE);}
 @Override public int onStartCommand(Intent intent,int flags,int id){super.onStartCommand(intent,flags,id);
 if(intent==null||"STOP".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
 if("TOGGLE".equals(intent.getAction())){toggle();return START_NOT_STICKY;}
 if("INTERVAL".equals(intent.getAction())){interval=Math.max(5,Math.min(60,intent.getIntExtra("seconds",10)));if(running){h.removeCallbacks(tick);h.postDelayed(tick,interval*1000L);}refresh();return START_NOT_STICKY;}
 try{startForeground(42,notification());}catch(Exception e){stopSelf();return START_NOT_STICKY;}
 pause();front=intent.getBooleanExtra("front",false);interval=Math.max(5,Math.min(60,intent.getIntExtra("seconds",10)));
 if(!Settings.canDrawOverlays(this)){stopSelf();return START_NOT_STICKY;}
 try{if(overlay==null)makeOverlay();}catch(Exception e){stopSelf();return START_NOT_STICKY;}
 try{lm.removeUpdates(this);if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED)lm.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,0,this);if(lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER))lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,2000,0,this);}catch(Exception e){message="GPS-fel";}
 Sensor sensor=sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);if(sensor!=null)sm.registerListener(this,sensor,SensorManager.SENSOR_DELAY_UI);
 ListenableFuture<ProcessCameraProvider> f=ProcessCameraProvider.getInstance(this);
 f.addListener(()->{try{if(!alive)return;provider=f.get();ready=true;message="Redo";refresh();}catch(Exception e){message="Kamerafel";refresh();}},getMainExecutor());
 return START_NOT_STICKY;}
 private Notification notification(){NotificationManager n=getSystemService(NotificationManager.class);n.createNotificationChannel(new NotificationChannel("capture","Taxi Street Capture",NotificationManager.IMPORTANCE_LOW));
 PendingIntent open=PendingIntent.getActivity(this,1,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 PendingIntent stop=PendingIntent.getService(this,2,new Intent(this,CaptureService.class).setAction("STOP"),PendingIntent.FLAG_IMMUTABLE);
 return new Notification.Builder(this,"capture").setSmallIcon(android.R.drawable.ic_menu_camera).setContentTitle("Taxi Street Capture").setContentText("Kameraläge redo – använd flytande knapp").setContentIntent(open).setOngoing(true).addAction(android.R.drawable.ic_menu_close_clear_cancel,"Avsluta",stop).build();}
 private void makeOverlay(){overlay=new Button(this);overlay.setTextColor(0xffffffff);overlay.setAllCaps(false);overlay.setTextSize(14);
 params=new WindowManager.LayoutParams(-2,-2,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,android.graphics.PixelFormat.TRANSLUCENT);
 params.gravity=Gravity.TOP|Gravity.LEFT;params.x=20;params.y=240;wm.addView(overlay,params);
 overlay.setOnClickListener(v->toggle());
 overlay.setOnTouchListener(new View.OnTouchListener(){float x,y;int sx,sy;boolean drag;public boolean onTouch(View v,android.view.MotionEvent e){switch(e.getActionMasked()){case MotionEvent.ACTION_DOWN:x=e.getRawX();y=e.getRawY();sx=params.x;sy=params.y;drag=false;return true;case MotionEvent.ACTION_MOVE:float dx=e.getRawX()-x,dy=e.getRawY()-y;if(Math.abs(dx)+Math.abs(dy)>12)drag=true;if(drag){params.x=Math.max(0,sx+(int)dx);params.y=Math.max(0,sy+(int)dy);wm.updateViewLayout(overlay,params);}return true;case MotionEvent.ACTION_UP:if(!drag)v.performClick();return true;default:return true;}}});refresh();}
 private void toggle(){if(running){pause();return;}if(!ready||busy){message="Vänta på kamera";refresh();return;}
 try{CameraSelector selector=front?CameraSelector.DEFAULT_FRONT_CAMERA:CameraSelector.DEFAULT_BACK_CAMERA;
 if(!provider.hasCamera(selector))throw new IllegalStateException("Kamera saknas");
 ResolutionSelector rs=new ResolutionSelector.Builder().setResolutionStrategy(new ResolutionStrategy(new android.util.Size(1280,720),ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)).build();
 camera=new ImageCapture.Builder().setResolutionSelector(rs).setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).setJpegQuality(75).build();
 provider.bindToLifecycle(this,selector,camera);running=true;generation++;message="Insamling aktiv";h.post(tick);refresh();
 }catch(Exception e){pause();message="Kamerafel: "+e.getMessage();refresh();}}
 private void pause(){running=false;generation++;h.removeCallbacks(tick);if(provider!=null)provider.unbindAll();camera=null;message="Pausad";refresh();}
 @Override public void onDestroy(){alive=false;pause();lm.removeUpdates(this);sm.unregisterListener(this);if(overlay!=null){wm.removeView(overlay);overlay=null;}stopForeground(true);super.onDestroy();}
 private boolean fresh(){return fix!=null && SystemClock.elapsedRealtimeNanos()-fix.getElapsedRealtimeNanos()<15000000000L;}
 private Double heading(Location l){if(rotation==null||SystemClock.elapsedRealtime()-sensorTime>5000)return null;
 float[] r=new float[9];SensorManager.getRotationMatrixFromVector(r,rotation);
 double east=r[2]*(front?1:-1), north=r[5]*(front?1:-1);
 if(Math.hypot(east,north)<0.15)return null;
 double magnetic=Math.toDegrees(Math.atan2(east,north));
 GeomagneticField field=new GeomagneticField((float)l.getLatitude(),(float)l.getLongitude(),(float)l.getAltitude(),System.currentTimeMillis());
 return (magnetic+field.getDeclination()+360)%360;}
 private String direction(double d){return new String[]{"N","NO","O","SO","S","SV","V","NV"}[(int)Math.round(d/45)%8];}
 private void refresh(){if(overlay==null)return;Double d=fresh()?heading(fix):null;overlay.setText((running?"PÅ":"AV")+" · "+count+" · "+interval+"s"+(running&&d==null?" · GPS/kompass?":""));overlay.setBackgroundTintList(android.content.res.ColorStateList.valueOf(running?0xff16743a:0xff555e68));overlay.setContentDescription(message);}
 @Override public void onLocationChanged(Location l){if(fix==null||l.getElapsedRealtimeNanos()>fix.getElapsedRealtimeNanos()&&(l.getAccuracy()<=fix.getAccuracy()*2||!fresh()))fix=new Location(l);refresh();}
 @Override public void onAccuracyChanged(Sensor s,int a){}
 @Override public void onSensorChanged(SensorEvent e){rotation=e.values.clone();sensorTime=SystemClock.elapsedRealtime();}
 private void capture(){if(busy||camera==null)return;if(!fresh()||heading(fix)==null){message="Hoppar över: GPS eller riktning saknas";refresh();return;}
 final Location l=new Location(fix);final double d=heading(l);final long time=System.currentTimeMillis(), token=generation;final boolean wasFront=front;
 final String name="taxi_"+time+".jpg"; final File tmp=new File(getCacheDir(),name);busy=true;
 camera.setTargetRotation(wm.getDefaultDisplay().getRotation());
 camera.takePicture(new ImageCapture.OutputFileOptions.Builder(tmp).build(),getMainExecutor(),new ImageCapture.OnImageSavedCallback(){
 public void onError(ImageCaptureException e){busy=false;tmp.delete();pause();message="Fotofel: "+e.getMessage();refresh();}
 public void onImageSaved(ImageCapture.OutputFileResults result){try{if(token!=generation)return;
 ExifInterface ex=new ExifInterface(tmp);ex.setGpsInfo(l);ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION_REF,"T");ex.setAttribute(ExifInterface.TAG_GPS_IMG_DIRECTION,Math.round(d*100)+"/100");ex.setAttribute(ExifInterface.TAG_USER_COMMENT,"utc_ms="+time+";camera="+(wasFront?"front":"back")+";accuracy_m="+l.getAccuracy());ex.saveAttributes();
 if(Build.VERSION.SDK_INT>=29){ContentValues cv=new ContentValues();cv.put(MediaStore.Images.Media.DISPLAY_NAME,name);cv.put(MediaStore.Images.Media.MIME_TYPE,"image/jpeg");cv.put(MediaStore.Images.Media.RELATIVE_PATH,"Pictures/TaxiStreetCapture");cv.put(MediaStore.Images.Media.IS_PENDING,1);
 android.net.Uri uri=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,cv);if(uri==null)throw new IOException("Kunde inte skapa bild");
 try{try(InputStream in=new FileInputStream(tmp);OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("Ingen utström");byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}cv.clear();cv.put(MediaStore.Images.Media.IS_PENDING,0);getContentResolver().update(uri,cv,null,null);}catch(Exception e){getContentResolver().delete(uri,null,null);throw e;}
 }else{File dir=getExternalFilesDir(Environment.DIRECTORY_PICTURES);if(dir==null||!tmp.renameTo(new File(dir,name)))throw new IOException("Kunde inte spara");}
 count++;message="Bild sparad";
 }catch(Exception e){pause();message="Sparfel: "+e.getMessage();}finally{tmp.delete();busy=false;refresh();}}
 });}
}
