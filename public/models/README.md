# Realistic & Open-Source 3D Character Models (`.glb` Drop-In Slot)

এই ফোল্ডারে নিচের নামে যেকোনো রিগ করা **`.glb`** 3D ক্যারেক্টার মডেল রাখলেই গেম **অটোমেটিক** সেগুলো লোড ও অ্যানিমেট করবে (`AnimationMixer`-এ `Idle` ক্লিপ থাকলে সাথে সাথে চালু হবে!):

- `ali.glb` — আলী চাচা (বয়স ৫৮, পাঞ্জাবি/লুঙ্গি/গামছা)
- `neela.glb` — নীলা (বয়স ২৪, সালোয়ার-কামিজ/শাল)
- `jabbar.glb` — জব্বার ভাই (বয়স ৩৮, শার্ট/মাস্তান লুক)
- `sohel.glb` — সোহেল (বয়স ৩৪, কালো হুডেড রেইনকোট) *(দ্রষ্টব্য: `src/scene/glbCharacterLoader.js` এখন সোহেলের জন্য আমাদের টেক্সচার্ড ফুল-বডি হুডি রিগ ব্যবহার করে, কারণ পুরোনো `sohel.glb`-এ কোনো টেক্সচার ছিল না।)*

## ১০০% ফ্রি / CC0 ওপেন-সোর্স সোর্স (কোনো পেইড ক্রেডিট লাগবে না!)
1. **Quaternius — Universal Base Characters & Universal Animation Library (CC0 Public Domain):**
   - ওয়েবসাইট: https://quaternius.com এবং https://quaternius.itch.io/
   - GitHub মিরর (`.gltf`/`.glb`): https://github.com/J-Ponzo/gltf-universal-animation-library (Idle, Walk, Talk সহ ১২০+ রিগড অ্যানিমেশন)
   - *নোট:* Quaternius মডেলগুলো পরিষ্কার স্টাইলাইজড লো-পলি ফুল-বডি হিউম্যান (হাঁটা ও কথা বলার পূর্ণ স্কেলেটন অ্যানিমেশনের জন্য দারুণ), তবে ফটোরিয়ালিস্টিক বাংলাদেশি মুখ নয়।
2. **Mixamo.com (Adobe ফ্রি অ্যাকাউন্ট):** ফ্রি `Idle`, `Walk`, `Talk` অ্যানিমেশন নিয়ে Blender-এ `.glb` এক্সপোর্ট করতে পারো।
3. **বর্তমান গেমের হাইব্রিড সেটআপ:** `ali.glb`, `neela.glb`, `jabbar.glb` (ওপেন-সোর্স InstantMesh থেকে তৈরি বাংলাদেশি মুখ) + আমাদের টেক্সচার্ড লুঙ্গি/সালোয়ার/প্যান্ট, নড়াচড়া করা হাত ও গল্পের প্রপস (চায়ের কাপ, পকেট ঘড়ি, লোহার রড, লাইটার)।
