# 💞 RyLis — Ryan & Lisa Family OS

Productivity, relationship, and shared resources untuk keluarga RyLis.

## 4 Pillars
- 🙏 **Spiritual** — saat teduh, mezbah keluarga, rencana baca Alkitab, refleksi pribadi, dan rekomendasi pertumbuhan rohani
- 🧠 **Mental** — journaling harian (mood, emosi, refleksi, gratitude)
- 💪 **Fisik** — log latihan, jadwal olahraga, milestone & goal
- 💰 **Finansial** — income/expense, budget bulanan, aset, financial planning

## Fitur Pendukung
- 📆 **Kalender Bersama** (day/week/month + mini month; Spiritual, Mental, Fisik, Finansial, Lainnya dapat ditampilkan bersamaan dan difilter)
- 🔗 **Important Links** — bookmark bersama dengan kategori
- 🔐 **Account Vault** — username/password akun bersama, dibuka pakai passcode (15 menit)
- 🎲 **Board Games** — koleksi/wishlist Ryan

## Cara jalanin (Windows)

```cmd
cd D:\Projects\Claude\RyLis
npm install
npx prisma db push
npm run db:seed
npm run db:import-bible
npm run dev
```

Impor bacaan Alkitab v2 bersifat idempoten. Jadwal mempertahankan jam pengingat dari file ICS (05.30 dan 21.00 WIB), dan setiap orang memiliki status baca serta catatan refleksi pribadi.

Buka http://localhost:4747

**Login default:**
- Ryan: `ryan` / `ryan123`
- Lisa: `lisa` / `lisa123`

Login ID Ryan adalah `ryan` dan Lisa `lisa`. Ubah password awal setelah login lewat menu **Akun → Keamanan Akun**. Untuk pemulihan saat terkunci, atur `RYLIS_PASSWORD_RESET_CODE` di `.env` dan environment hosting dengan secret acak minimal 32 karakter (contoh PowerShell: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`). Simpan secret itu di password manager, jangan commit ke repo. Halaman **Lupa kata sandi?** meminta secret tersebut dan ID akun; reset akan mengeluarkan semua sesi aktif.

**Vault passcode:** `123456` (ubah di `.env` → `VAULT_PASSCODE`)

## Stack
- Next.js 15 (App Router) + React 19
- Prisma + PostgreSQL (`DATABASE_URL`; kompatibel dengan Neon)
- TailwindCSS
- Session: JWT (jose) di httpOnly cookie

## Catatan
- Kalender siap untuk ditambahkan integrasi Google Calendar — field `googleEventId` sudah ada di schema.
- Vault menyimpan password plaintext (sudah diproteksi passcode). Untuk produksi, sebaiknya enkripsi at-rest pakai key dari env.
- Aplikasi private — host sendiri di Vercel/Railway lalu lindungi dengan login screen yang sudah disediakan.
