package se.mikaels.taxi.capture;
import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.widget.*;

public class MainActivity extends Activity {
 private Switch front;private SeekBar slider;private TextView interval;private int seconds=10;
 @Override public void onCreate(Bundle b){super.onCreate(b);
 android.content.SharedPreferences prefs=getSharedPreferences("settings",0);seconds=prefs.getInt("seconds",10);
 LinearLayout root=new LinearLayout(this);root.setOrientation(1);root.setPadding(24,72,24,32);
 TextView title=new TextView(this);title.setText("Taxi Street Capture 0.2");title.setTextSize(24);root.addView(title);
 front=new Switch(this);front.setText("Använd framkamera");front.setChecked(prefs.getBoolean("front",false));root.addView(front);
 front.setOnCheckedChangeListener((v,c)->prefs.edit().putBoolean("front",c).apply());
 interval=new TextView(this);interval.setText("Fotointervall: "+seconds+" sekunder");root.addView(interval);
 slider=new SeekBar(this);slider.setMax(55);slider.setProgress(seconds-5);root.addView(slider);
 slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar s,int p,boolean u){seconds=p+5;interval.setText("Fotointervall: "+seconds+" sekunder");}public void onStartTrackingTouch(SeekBar s){}public void onStopTrackingTouch(SeekBar s){prefs.edit().putInt("seconds",seconds).apply();if(isServiceRunning())startService(new Intent(MainActivity.this,CaptureService.class).setAction("INTERVAL").putExtra("seconds",seconds));}});
 Button start=new Button(this);start.setText("Aktivera flytande kameraknapp");root.addView(start);start.setOnClickListener(v->activate());
 Button stop=new Button(this);stop.setText("Avsluta kameraläget");root.addView(stop);stop.setOnClickListener(v->stopService(new Intent(this,CaptureService.class)));
 TextView help=new TextView(this);help.setText("Aktivera medan appen är synlig. Växla sedan till Waze. Tryck på flytande knappen för att starta eller pausa fotograferingen. Dra knappen för att flytta den. Ändra intervall här. Kameraval tillämpas när kameraläget aktiveras igen. Montera och konfigurera när bilen står still.");root.addView(help);setContentView(root);}
 private boolean isServiceRunning(){android.app.ActivityManager am=(android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE);for(android.app.ActivityManager.RunningServiceInfo r:am.getRunningServices(Integer.MAX_VALUE))if(CaptureService.class.getName().equals(r.service.getClassName()))return true;return false;}
 private void activate(){if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA,Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},1);return;}
 if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},2);return;}
 if(!Settings.canDrawOverlays(this)){startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));return;}
 try{startForegroundService(new Intent(this,CaptureService.class).putExtra("seconds",seconds).putExtra("front",front.isChecked()));Toast.makeText(this,"Kameraläge aktiveras – tryck på flytande knappen",Toast.LENGTH_LONG).show();}catch(Exception e){Toast.makeText(this,"Kunde inte starta: "+e.getMessage(),Toast.LENGTH_LONG).show();}}
}
