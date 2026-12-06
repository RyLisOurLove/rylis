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
- 🔐 **Private areas** — Important Links and Account Vault are unlocked with a per-account PIN (15 minutes)
- 🎲 **Board Game Notes** — shared collection, wishlist, and play history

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

**Private access PIN:** set a 6–12 digit PIN from **Account settings**. The PIN is hashed per account, unlocks Important Links and Account Vault for 15 minutes, and locks after five incorrect attempts.

## Stack
- Next.js 15 (App Router) + React 19
- Prisma + PostgreSQL (`DATABASE_URL`; kompatibel dengan Neon)
- TailwindCSS
- Session: JWT (jose) di httpOnly cookie

## Catatan
- Kalender siap untuk ditambahkan integrasi Google Calendar — field `googleEventId` sudah ada di schema.
- Account Vault content is visible only after PIN unlock; credentials are still stored in the database and should be treated as private account data.
- Aplikasi private — host sendiri di Vercel/Railway lalu lindungi dengan login screen yang sudah disediakan.
