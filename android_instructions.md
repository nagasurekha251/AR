# Deploying as an Android App

This project has been configured with **Capacitor** to allow you to compile it as a native Android mobile application.

Because this application uses a proprietary backend (Express) to securely handle communication with AI APIs, you need to follow a two-step deployment process:

## Step 1: Deploy the Backend
1. In AI Studio, click the **Deploy** menu in the top right.
2. Deploy this workspace to **Google Cloud Run**.
3. Once deployed, note down your live production URL (e.g., \`https://app-xxxxxx.run.app\`).

## Step 2: Configure the Android App locally
1. Click the **Export** menu in AI Studio and download the project via ZIP or GitHub.
2. Extract the codebase on your local computer.
3. Open \`capacitor.config.ts\` and update the configuration to point to your live hosted web application so the app can query its live AI backend. Change it to:

\`\`\`ts
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arstudy.app',
  appName: 'AR Study Companion',
  webDir: 'dist',
  server: {
    url: 'YOUR_LIVE_CLOUD_RUN_URL_HERE',
    cleartext: true
  }
};

export default config;
\`\`\`

## Step 3: Build the Android APK
1. Open terminal in the project directory natively.
2. Run \`npm install\`
3. Run \`npx cap add android\`
4. Run \`npm run build:android\`
5. Open the project in **Android Studio**:
   \`\`\`bash
   npx cap open android
   \`\`\`
6. Build and generate the signed APK from Android Studio!
