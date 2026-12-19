package com.attendify.app;

import android.Manifest;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

public class MainActivity extends BridgeActivity {
    @CapacitorPlugin(name = "ShiftNotifications", permissions = {
        @Permission(alias = "display", strings = {Manifest.permission.POST_NOTIFICATIONS})
    })
    public static class ShiftNotifications extends Plugin {}

    @Override
    protected void onCreate(Bundle state) {
        if (Build.VERSION.SDK_INT >= 33) {
            registerPlugin(ShiftNotifications.class);
        }
        super.onCreate(state);
    }
}
