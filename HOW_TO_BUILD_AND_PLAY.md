# 🎬 পুরান ঢাকার ৪০০ নম্বর গলি *(Lane 400: Old Dhaka)*
## সবকিছু চালানোর ও বিল্ড করার সম্পূর্ণ গাইড

### ১. এখনই পিসি ও মোবাইলে খেলো (১ ক্লিক!)
- এই ফোল্ডারের **`PLAY_LANE_400.bat`** ফাইলে ডাবল-ক্লিক করলেই ব্রাউজারে গেম খুলে যাবে!
- Chrome-এ গিয়ে **“Install app” / “Add to Home screen”** দিলে এটা সরাসরি **অফলাইন PWA অ্যাপ** হিসেবে পিসি ও মোবাইলে ইনস্টল হয়ে যাবে (সব ২৩টি বাংলা ভয়েস ও ১০টি পোর্ট্রেটসহ)।

### ২. Android APK (`.apk`) বানানো (Capacitor প্রজেক্ট রেডি!)
এই প্রজেক্টে `android/` ফোল্ডার তৈরি করা হয়েছে।
- **Android Studio** দিয়ে `C:\Users\User\.gemini\antigravity\scratch\lane-400-game\android` ওপেন করো → `Build → Build Bundle(s) / APK(s) → Build APK(s)`!
- কোনো কোড বদলালে আগে চালাও:
  ```bash
  npm run build && npx cap sync android
  ```

### ৩. Windows Desktop App (`.exe`) বানানো (Electron রেডি!)
```bash
npm install --save-dev electron electron-builder
npm run build
npx electron .
```
ইনস্টলার `.exe` বানাতে: `npx electron-builder --win`

### ৪. আসল GTA / PUBG মানের `.glb` 3D ক্যারেক্টার বসানো
- `public/models/` ফোল্ডারে `ali.glb`, `neela.glb`, `jabbar.glb`, `sohel.glb` রাখলেই গেম **অটোমেটিক** সেগুলো লোড করে নেবে!

### ৫. Unity 3D প্রজেক্ট (PC / Android APK — Full AAA Pipeline)
- **`C:\Users\User\.gemini\antigravity\scratch\Lane400_Unity`** ফোল্ডারটি Unity Hub-এ ওপেন করো → **`Tools → Lane 400 → Build Complete Scene`**!
