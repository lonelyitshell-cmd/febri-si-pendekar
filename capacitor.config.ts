import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wanayasa.febri',
  appName: 'Febri: Pendekar Wanayasa',
  webDir: 'dist',
  backgroundColor: '#090d16',
  android: {
    backgroundColor: '#090d16',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
