package vn.chithanh.ghitoa;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApkUpdaterPlugin.class);   // cập nhật 1 chạm (xem ApkUpdaterPlugin.java)
        super.onCreate(savedInstanceState);
    }
}
