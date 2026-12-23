# আসল মানুষের বাংলা ভয়েস বসানোর গাইড (১০০% ফ্রি / ওপেন সোর্স — ৪৯টি ভয়েস)

এই গেমের **৪৯টি বাংলা ভয়েস ফাইল** `public/audio/` ফোল্ডারে আছে। বর্তমানে **Natural v4** ফ্রি নিউরাল ভয়েস ব্যবহার করা হয়েছে (`bn-BD-PradeepNeural`, `bn-IN-BashkarNeural`, `bn-BD-NabanitaNeural` + চরিত্র-ভিত্তিক আলাদা অ্যাকোস্টিক ও স্পিড টিউনিং)।

> **সতর্কতা:** ফ্রি Edge-TTS-এ বাংলায় মোট ৪টি বেস ভয়েস থাকায় (২ জন পুরুষ, ২ জন নারী), ৮টি চরিত্রকে আরও আলাদা ও জীবন্ত শোনাতে আমরা ২টি **১০০% ফ্রি ওপেন-সোর্স** উপায় রেখেছি:

## উপায় ১: নিজের বা বন্ধুদের আসল গলা (সবচেয়ে বাস্তব!)
কোনো কোড বদলাতে হবে না! ফোনে রেকর্ড করে নিচের একই নামে **`.mp3`** সেভ করে `public/audio/`-তে রিপ্লেস করো:

- **রাফসান (২৬, রিপোর্টার):** `rafsan_l1_wake`, `rafsan_l2_wake`, `rafsan_l2_flashback`, `rafsan_l3_wake`, `rafsan_l4_wake`, `rafsan_l4_ali`, `rafsan_l4_cctv`, `rafsan_l5_wake`, `rafsan_ctrl_ready`, `rafsan_news_clue`, `rafsan_fashion_01`, `rafsan_jilapi_01`, `rafsan_diary_01`, `rafsan_end_true`, `rec_old_03_voice`, `teaser_hook`, `teaser_end`
- **আলী চাচা (৫৮, চা স্টল):** `ali_l1_01`, `ali_l1_02`, `ali_l2_gas`, `ali_l2_shock`, `ali_l4_confess`, `ali_ded_imran`, `ali_l5_brave`
- **নীলা (২৪, N):** `neela_l1_01`, `neela_l2_sms`, `neela_l3_01`, `neela_l3_angry`, `neela_l3_lens`, `neela_ded_blast`, `neela_l4_call`, `neela_l5_brave`, `neela_end_secret`, `epilogue_401`
- **জব্বার ভাই (৩৮, মাস্তান):** `jabbar_l1_01`, `jabbar_l2_confront`, `jabbar_l3_raid`, `jabbar_l4_standoff`, `jabbar_l4_flip`
- **সোহেল (৩৪, ভিলেন):** `sohel_l1_kill`, `sohel_l5_reveal`, `sohel_bad_end`
- **রহমত মাঝি (৬১, বুড়িগঙ্গা):** `majhi_ghat_01`, `vendor_kebab_01`
- **দোকানদার ও গলির যুবক:** `vendor_noor_01`, `vendor_fuchka_01`, `vendor_mama_01`, `vendor_carrom_01`
- **কাদের মিয়া (৩৯, রিকশাচালক):** `kader_rickshaw_01`

## উপায় ২: ফ্রি AI ভয়েস ক্লোনিং (বাংলাদেশি অ্যাকসেন্ট — XTTS-v2)
১. যেকোনো ১ জন বাস্তব মানুষের মাত্র ৫–১০ সেকেন্ডের পরিষ্কার অডিও `scripts/voice_refs/<character>.wav` (যেমন: `ali.wav`, `rafsan.wav`) নামে রাখো।
২. টার্মিনালে চালাও:
   ```bash
   node scripts/xtts-clone-voices.mjs --char=ali
   ```
   এটি ফ্রি ওপেন-সোর্স Hugging Face Space **`EMTIAZZ/bangla-xtts-tts`** (CPML নন-কমার্শিয়াল লাইসেন্স) দিয়ে তোমার আসল কণ্ঠে বাংলা ডায়ালগ তৈরি করে সরাসরি `public/audio/`-তে `.mp3` হিসেবে বসিয়ে দেবে!
   *(দ্রষ্টব্য: অনেক লম্বা বাক্য XTTS-v2 কখনো ছেঁটে ফেলতে পারে, তাই তৈরি করার পর ফাইলগুলো একবার শুনে নিয়ো।)*
