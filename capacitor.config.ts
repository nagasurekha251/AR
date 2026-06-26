import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arstudy.app',
  appName: 'AR Study Companion',
  webDir: 'dist',
  server: {
    url: 'https://ar-0rp8.onrender.com',
    cleartext: false
  }
};

export default config;
