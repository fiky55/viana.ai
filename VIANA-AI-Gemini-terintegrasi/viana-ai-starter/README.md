# VIANA AI — Gemini Chat API starter (kamera & galeri)

## Fitur yang tersedia pada build ini
- Dashboard VIANA AI bergaya gelap/neon ungu dan responsif untuk desktop maupun ponsel.
- Chat teks melalui route server `/api/chat` ke Gemini. API key hanya berada di server.
- **Pilih dari galeri** memakai pemilih file perangkat.
- **Ambil foto** memakai kamera perangkat (`capture="environment"`); browser akan meminta izin kamera bila diperlukan.
- Pratinjau foto lokal, hapus foto, ganti foto dari galeri, atau ambil ulang foto.
- Batas unggahan lokal 12 MB dan pemeriksaan tipe file gambar.

## Catatan penting untuk kamera dan foto
- Di Android, buka website melalui HTTPS (contohnya deployment Vercel) dan izinkan akses kamera jika browser memintanya.
- Tombol kamera bergantung pada dukungan browser/perangkat. Jika kamera tidak terbuka, gunakan **Pilih dari galeri**.
- Saat ini foto hanya dipilih dan ditampilkan sebagai pratinjau lokal di browser. Foto **belum dikirim ke Gemini/API**, jadi fitur analisis gambar dan Image-to-Video belum aktif.

## Mengaktifkan Gemini Chat
1. Buat API key di Google AI Studio: https://aistudio.google.com/api-keys
2. Di Vercel → Project → Settings → Environment Variables, tambahkan `GEMINI_API_KEY`.
3. Opsional: tambahkan `GEMINI_MODEL` (default `gemini-2.5-flash`).
4. Redeploy, lalu tes menu Chat AI.
5. Jangan masukkan API key ke kode frontend, GitHub, atau chat.

## Menjalankan lokal
Gunakan Node.js 20+:
1. `npm install`
2. Salin `.env.example` menjadi `.env.local`
3. Isi `GEMINI_API_KEY` dan kredensial akses pribadi bila fitur private access dipakai.
4. `npm run dev`

## Batasan build
- Gemini terhubung untuk chat teks saja.
- Image upload belum dikirim ke model.
- Generator gambar, generator video, dan image-to-video masih berupa antarmuka/persiapan, belum terhubung ke API generator.
- Kuota dan biaya API mengikuti ketentuan provider dan akun yang digunakan.


## Gemini multimodal integration

- Chat accepts a text prompt and an optional image. Images are sent to the server route `/api/chat` and passed to Gemini as inline image data.
- Text to Image uses `/api/image` and the `GEMINI_IMAGE_MODEL` model.
- Text to Video and Image to Video use the Gemini Interactions API through `/api/video`; generation runs in the background and the UI polls for completion.
- Keep `GEMINI_API_KEY` only in server-side environment variables (for Vercel, Project Settings → Environment Variables). Never use a `NEXT_PUBLIC_` prefix.

### Required Vercel variables

`GEMINI_API_KEY` is required. Optional: `GEMINI_MODEL`, `GEMINI_IMAGE_MODEL`, and `GEMINI_VIDEO_MODEL`. Video model access and billing are controlled by Google and may not be enabled on every API project. Image/video generation may incur charges.
