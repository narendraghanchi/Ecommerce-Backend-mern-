# 🛒 E-Commerce Backend API

Node.js + Express + MongoDB se bana hua production-ready REST API.

## 🚀 Features

- ✅ JWT Authentication (Register/Login)
- ✅ Products — CRUD, Search, Filter, Sort, Pagination
- ✅ Categories — Nested (Parent/Child)
- ✅ Cart — Add/Remove/Update/Coupon
- ✅ Orders — Place/Track/Cancel + Admin Status Update
- ✅ Reviews & Ratings
- ✅ Wishlist
- ✅ Coupon System (% aur Fixed)
- ✅ Admin Dashboard Stats
- ✅ Role-based Access (user/admin)
- ✅ Error Handling (Global)

---

## ⚙️ Setup

```bash
git clone <repo>
cd ecommerce-backend
npm install
cp .env.example .env   # apni values daalo
npm run dev
```

---

## 🔑 Environment Variables (.env)

```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/ecommerce_db
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:3000
```

---

## 📡 API Endpoints

### AUTH `/api/v1/auth`
| Method | Endpoint            | Description         | Auth |
|--------|---------------------|---------------------|------|
| POST   | /register           | Register karo       | ❌   |
| POST   | /login              | Login karo          | ❌   |
| GET    | /me                 | Apna profile dekho  | ✅   |
| PUT    | /update-profile     | Profile update karo | ✅   |
| PUT    | /change-password    | Password badlo      | ✅   |
| POST   | /address            | Address add karo    | ✅   |
| POST   | /logout             | Logout karo         | ✅   |

### PRODUCTS `/api/v1/products`
| Method | Endpoint            | Description              | Auth  |
|--------|---------------------|--------------------------|-------|
| GET    | /                   | Sab products (filter/search/page) | ❌ |
| GET    | /featured           | Featured products        | ❌   |
| GET    | /:id                | Ek product               | ❌   |
| POST   | /                   | Product create karo      | Admin |
| PUT    | /:id                | Product update karo      | Admin |
| DELETE | /:id                | Product delete karo      | Admin |
| POST   | /:id/review         | Review do                | ✅   |
| POST   | /:id/wishlist       | Wishlist toggle          | ✅   |

**Query params for GET /**
```
?keyword=shirt&category=<id>&minPrice=100&maxPrice=500
&rating=4&sort=price_asc&page=1&limit=12
```

### CATEGORIES `/api/v1/categories`
| Method | Endpoint | Description    | Auth  |
|--------|----------|----------------|-------|
| GET    | /        | Sab categories | ❌    |
| GET    | /:slug   | Ek category    | ❌    |
| POST   | /        | Create karo    | Admin |
| PUT    | /:id     | Update karo    | Admin |
| DELETE | /:id     | Delete karo    | Admin |

### CART `/api/v1/cart`
| Method | Endpoint       | Description         | Auth |
|--------|----------------|---------------------|------|
| GET    | /              | Cart dekho          | ✅   |
| POST   | /              | Item add karo       | ✅   |
| POST   | /coupon        | Coupon lagao        | ✅   |
| PUT    | /:productId    | Quantity update karo| ✅   |
| DELETE | /:productId    | Item remove karo    | ✅   |
| DELETE | /              | Cart clear karo     | ✅   |

### ORDERS `/api/v1/orders`
| Method | Endpoint       | Description          | Auth  |
|--------|----------------|----------------------|-------|
| POST   | /              | Order place karo     | ✅    |
| GET    | /my            | Mere orders          | ✅    |
| GET    | /:id           | Ek order             | ✅    |
| PUT    | /:id/cancel    | Order cancel karo    | ✅    |
| GET    | /              | Sab orders           | Admin |
| PUT    | /:id/status    | Status update karo   | Admin |

### ADMIN `/api/v1/admin`
| Method | Endpoint          | Description        | Auth  |
|--------|-------------------|--------------------|-------|
| GET    | /dashboard        | Stats dekho        | Admin |
| GET    | /users            | Sab users          | Admin |
| PUT    | /users/:id/toggle | User block/unblock | Admin |

---

## 📦 Request/Response Examples

### Register
```json
POST /api/v1/auth/register
{
  "name": "Rahul Kumar",
  "email": "rahul@example.com",
  "password": "password123",
  "phone": "9876543210"
}
```

### Add to Cart
```json
POST /api/v1/cart
Authorization: Bearer <token>
{
  "productId": "64abc123...",
  "quantity": 2
}
```

### Place Order
```json
POST /api/v1/orders
Authorization: Bearer <token>
{
  "shippingAddress": {
    "street": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001"
  },
  "paymentMethod": "COD"
}
```

---

## 📁 Project Structure

```
ecommerce-backend/
├── src/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── User.js            # User model + JWT
│   │   ├── Product.js         # Product + Reviews
│   │   ├── Category.js        # Category (nested)
│   │   ├── Order.js           # Order model
│   │   ├── Cart.js            # Cart model
│   │   └── Coupon.js          # Coupon model
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── categoryController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   └── adminController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── productRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/
│   │   ├── auth.js            # JWT protect + authorize
│   │   └── errorHandler.js    # Global error handler
│   └── server.js              # Entry point
├── uploads/                   # Uploaded images
├── .env.example
├── package.json
└── README.md
```

---

## 🛡️ Security Features
- JWT-based authentication
- bcrypt password hashing (salt rounds: 12)
- Helmet.js for HTTP headers
- CORS configured
- Role-based authorization (user/admin)
- Input validation
