import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arstudy.app',
  appName: 'AR Study Companion',
  webDir: 'dist',
  server: {
    cleartext: true
  }
};

export default config;
