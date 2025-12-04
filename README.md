# Workshop Management API

Backend RESTful API untuk sistem manajemen bengkel menggunakan ElysiaJS, TypeScript, SQLite, dan Drizzle ORM.

## 🚀 Fitur Utama

- **Autentikasi & Otorisasi**: Register, Login dengan JWT Token
- **Manajemen Kendaraan**: CRUD kendaraan dengan validasi
- **Manajemen Suku Cadang**: CRUD suku cadang dengan manajemen stok
- **Manajemen Layanan**: CRUD layanan bengkel
- **Manajemen Transaksi**: Pembuatan transaksi dengan perhitungan otomatis
- **Manajemen Stok**: Update stok otomatis saat transaksi
- **Filter & Pencarian**: Filter transaksi berdasarkan tanggal, teknisi, dll

## 🛠️ Teknologi

- **Framework**: ElysiaJS
- **Bahasa**: TypeScript
- **Database**: SQLite dengan Bun SQLite
- **ORM**: Drizzle ORM
- **Autentikasi**: JWT
- **Validasi**: Zod
- **Password Hashing**: Bcrypt

## 📦 Instalasi

1. Clone repository
```bash
git clone <repository-url>
cd workshop_backend
```

2. Install dependensi
```bash
bun install
```

3. Jalankan migrasi database
```bash
bun run db:migrate
```

4. Jalankan server
```bash
bun run dev
```

Server akan berjalan di `http://localhost:3000`
Dokumentasi API tersedia di `http://localhost:3000/docs`

## 📚 Dokumentasi API

### Autentikasi

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "username": "admin",
  "password": "password123",
  "role": "admin"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "password123"
}
```

### Kendaraan

#### Get All Vehicles
```http
GET /vehicles?page=1&limit=10&search=plate
Authorization: Bearer <token>
```

#### Create Vehicle
```http
POST /vehicles
Content-Type: application/json
Authorization: Bearer <token>

{
  "plateNumber": "B1234XYZ",
  "model": "Toyota Avanza",
  "ownerName": "John Doe",
  "phoneNumber": "08123456789"
}
```

### Suku Cadang

#### Get All Parts
```http
GET /parts?page=1&limit=10&search=filter&lowStock=true
Authorization: Bearer <token>
```

#### Create Part
```http
POST /parts
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Oil Filter",
  "price": 150000,
  "stockQuantity": 50,
  "partNumber": "OF-001",
  "description": "High quality oil filter"
}
```

### Layanan

#### Get All Services
```http
GET /services?page=1&limit=10&search=oil
Authorization: Bearer <token>
```

#### Create Service
```http
POST /services
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Oil Change",
  "basePrice": 100000,
  "duration": 30,
  "description": "Regular oil change service"
}
```

### Transaksi

#### Get All Transactions
```http
GET /transactions?page=1&limit=10
Authorization: Bearer <token>
```

#### Create Transaction
```http
POST /transactions
Content-Type: application/json
Authorization: Bearer <token>

{
  "vehicleId": 1,
  "technicianId": 2,
  "parts": [
    {
      "partId": 1,
      "quantity": 2
    }
  ],
  "services": [
    {
      "serviceId": 1
    }
  ],
  "notes": "Regular maintenance"
}
```

#### Update Transaction Status
```http
PUT /transactions/1/status
Content-Type: application/json
Authorization: Bearer <token>

{
  "status": "completed"
}
```

## 🔐 Otorisasi

- **Admin**: Akses penuh ke semua endpoint
- **Technician**: Akses ke kendaraan, suku cadang, layanan, dan transaksi
- **Cashier**: Akses terbatas ke transaksi dan pembacaan data

## 🧪 Testing

Gunakan Postman atau Insomnia untuk menguji API:

1. Register user baru
2. Login untuk mendapatkan token
3. Gunakan token untuk mengakses endpoint yang dilindungi
4. Test CRUD operations untuk setiap modul

## 📁 Struktur Proyek

```
src/
├── db/                 # Database configuration & schema
│   ├── schema/        # Database schemas
│   ├── migrations/    # Database migrations
│   └── index.ts       # Database connection
├── modules/           # API modules
│   ├── auth/         # Authentication module
│   ├── vehicles/     # Vehicle management
│   ├── parts/        # Parts inventory
│   ├── services/     # Services management
│   └── transactions/ # Transaction management
├── middleware/        # Custom middleware
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── index.ts          # Main application
```

## 🚀 Deployment

1. Set environment variables:
   ```bash
   JWT_SECRET=your-secret-key
   NODE_ENV=production
   ```

2. Build aplikasi:
   ```bash
   bun build
   ```

3. Jalankan migrasi database di production

4. Jalankan server:
   ```bash
   bun start
   ```

## 🤝 Kontribusi

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/amazing-feature`)
3. Commit perubahan (`git commit -m 'Add amazing feature'`)
4. Push ke branch (`git push origin feature/amazing-feature`)
5. Buat Pull Request

## 📄 Lisensi

Proyek ini dilisensikan under MIT License.