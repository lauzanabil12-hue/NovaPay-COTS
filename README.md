# NovaPay

Aplikasi pembayaran NovaPay, dibuat dengan Vue 3, Vue Router, dan Vite.

## Menjalankan project

```sh
# Backend
cd backend
npm install
# buat file .env dulu (isi DATABASE_URL + JWT_SECRET)
npx prisma generate
npm run start:dev

# Frontend (terminal terpisah)
cd frontend
npm install
npm run dev
```

Backend jalan di `http://localhost:3000`, frontend di `http://localhost:5173`.

## Struktur folder

```
src/
├── assets/
│   └── styles/          CSS bersama (global, form auth, dashboard)
├── components/          Komponen kecil yang dipakai ulang
├── router/index.js      Daftar halaman (route)
├── views/               Satu file per halaman
├── App.vue
└── main.js
```

## Halaman

| Route           | File                         |
| --------------- | ---------------------------- |
| `/`             | `views/LandingView.vue`      |
| `/login`        | `views/LoginView.vue`        |
| `/register`     | `views/RegisterView.vue`     |
| `/dashboard`    | `views/DashboardView.vue`    |
| `/transactions` | `views/TransactionHistoryView.vue` |
| `/api-docs`     | `views/ApiDocumentationView.vue`   |
| `/kasir-cepat`  | `views/KasirCepatView.vue`   |

Halaman baru dibuat di `src/views/` dengan nama berakhiran `View`, lalu didaftarkan di `src/router/index.js`.
