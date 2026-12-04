BinusSpace adalah aplikasi web untuk mencari ruangan kampus, melihat jadwal kelas mingguan, dan melakukan booking ruangan secara lokal di browser.

## Cara Install dan Menjalankan Project

1. Pastikan **Node.js** dan **npm** sudah terpasang.
2. Masuk ke folder project dan install seluruh dependencies:
   
   / npm install /
   
3. Jalankan server development:

  / npm run dev /

4. Untuk memeriksa type-checking TypeScript dan mem-build project production:
   
   / npm run build /
   

## Library yang Digunakan

- **`react` & `react-dom`**: Library utama untuk membangun antarmuka berbasis function component.
- **`react-router`**: Mengelola client-side routing (`/rooms`, `/rooms/:id`, `/my-bookings`, dan halaman 404 `*`) serta sinkronisasi parameter filter/search pada URL query string (`useSearchParams`).
- **`lucide-react`**: Menyediakan ikon antarmuka (ikon sidebar, kalender, arah navigasi, dan notifikasi toast).

## Keputusan Teknis

1. **Pengambilan Data (`public/data/db.json`)**:
   - Data ruangan dan jadwal kelas dimuat melalui `fetch('/data/db.json')` di dalam `AppProvider` (`src/context/appContexts.tsx`), bukan di-import langsung di kode, untuk mensimulasikan request API.
2. **Persistensi Data di Browser (`localStorage`)**:
   - Booking milik user disimpan pada `localStorage` dengan key `binusspace_bookings` dan divalidasi strukturnya saat dibaca ulang agar aman jika data korup.
   - Status sidebar (expanded / minimized) disimpan di `localStorage` dengan key `binusspace_sidebar_minimized`.
3. **Validasi Waktu & Aturan Booking Terpusat**:
   - Seluruh konversi jam (`HH:mm` ke menit), pengecekan overlap (`startA < endB && startB < endA`), dan penanganan tanggal lokal (tanpa pergeseran zona waktu UTC) ditempatkan di `src/utils/time.ts`.
   - Aturan validasi 1–7 dipisahkan ke `validateBookingTime` di `src/utils/bookingValidations.ts` sehingga dipakai bersama oleh **Form Booking**, **Drag & Drop**, dan **Edit Time**, sedangkan `validateBookingForm` menambahkan aturan 5 & 8 (kapasitas peserta dan panjang `purpose`).
4. **Sinkronisasi Filter dengan URL & Debounce**:
   - Search input pada halaman Rooms menggunakan debounce 300 ms sebelum memperbarui query parameter `q` di URL, sedangkan filter gedung, kapasitas minimal, fasilitas, dan pengurutan membaca serta menulis langsung ke `URLSearchParams` agar link hasil filter dapat dibagikan.
5. **Drag & Drop + Aksesibilitas Non-Mouse**:
   - Booking milik user yang belum lewat dapat dipindahkan pada timeline dengan drag-and-drop (kelipatan 30 menit dengan preview target slot dan revert + toast error jika bentrok), serta tersedia tombol **Edit time** sebagai alternatif tanpa mouse.

## Kekurangan / Batasan yang Diketahui

- **Penyimpanan Lokal per Browser**: Karena tidak ada backend server, data booking hanya tersimpan di `localStorage` pada browser dan perangkat yang sama.
- **Tampilan Desktop & Laptop**: Tata letak dioptimalkan untuk layar desktop/laptop dan belum dirancang khusus untuk layar ponsel/tablet.
- **Penanganan Waktu Berjalan (Live Clock)**: Pengecekan apakah sebuah slot/booking sudah lewat dihitung berdasarkan waktu lokal perangkat saat render/aksi dilakukan (tidak ada auto-refresh timer setiap menit jika halaman dibiarkan terbuka sangat lama).
