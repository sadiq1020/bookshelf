# Bookshelf

A beginner-friendly teaching project for CSE students learning **MongoDB CRUD** with Node.js, Express 5, and the official `mongodb` native driver (no Mongoose or ORM).

> **Note:** The `client/` folder is reserved for the frontend application, which will be built later.

---

## Project Structure

```text
bookshelf/
├── client/                         # Reserved for the future frontend
├── server/                         # Express + MongoDB backend
│   ├── src/
│   │   ├── server.js               # Connects to MongoDB, creates indexes, starts the server
│   │   ├── app.js                  # Express app, CORS, JSON middleware, 404 & error handlers
│   │   ├── db.js                   # Single MongoClient connection pool (connectDB, getDB, closeDB)
│   │   ├── seed.js                 # Resets the books collection and inserts 15 sample books
│   │   └── modules/
│   │       └── books/
│   │           ├── books.routes.js      # URL routes wired to controller functions
│   │           ├── books.controller.js  # Reads req, runs validation, calls service, sends res
│   │           ├── books.service.js     # All MongoDB driver calls and query logic
│   │           └── books.validation.js  # Plain if-statement input & query validation
│   ├── .env.example                # Placeholder environment variables
│   ├── requests.http               # VS Code REST Client test requests
│   └── package.json
└── README.md
```

---

## Setup Instructions

### 1. Set up MongoDB Atlas
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with a username and password.
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for class/dev testing).
4. Click **Connect** → **Drivers**, and copy your connection string (`mongodb+srv://...`).

### 2. Configure `server/.env`
1. Copy `server/.env.example` to `server/.env`:
   ```bash
   cp server/.env.example server/.env
   ```
2. Open `server/.env` and paste your Atlas connection string:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/
   DB_NAME=bookshelf
   PORT=5000
   ```

### 3. Install Dependencies, Seed, and Run
Run these commands inside the `server/` folder:

```bash
cd server
npm install
npm run seed    # Optional: inserts 15 sample books into MongoDB
npm run dev     # Starts the server with auto-reload on http://localhost:5000
```

For production (without `--watch`):
```bash
npm start
```

You can test all endpoints using **Postman** or by opening [server/requests.http](server/requests.http) with the **REST Client** extension in VS Code.

---

## API Endpoints & MongoDB Driver Reference

| Method & Endpoint | Purpose | MongoDB Driver Method(s) | Operators Used |
| :--- | :--- | :--- | :--- |
| `GET /health` | Check if the server is running | *(none)* | — |
| `POST /api/books` | Create a single book | `insertOne` | — |
| `POST /api/books/bulk` | Create multiple books at once | `insertMany` | — |
| `GET /api/books` | List, filter, search, sort, and paginate books | `countDocuments`, `find` (`.sort().skip().limit().toArray()`) | `$regex`, `$gte`, `$lte` |
| `GET /api/books/:id` | Get a single book by `_id` | `findOne` | — |
| `PATCH /api/books/:id` | Partially update specific fields | `updateOne`, `findOne` | `$set` |
| `PUT /api/books/:id` | Fully replace a book (keeps `_id` & `createdAt`) | `findOne`, `replaceOne` | — |
| `PATCH /api/books/:id/views` | Increase `views` by `1` | `updateOne`, `findOne` | `$inc`, `$set` |
| `POST /api/books/:id/tags` | Add a tag without duplicates | `updateOne`, `findOne` | `$addToSet`, `$set` |
| `DELETE /api/books/:id/tags/:tag` | Remove a tag from `tags` | `updateOne`, `findOne` | `$pull`, `$set` |
| `DELETE /api/books/:id` | Delete a single book by `_id` | `deleteOne` | — |
| `DELETE /api/books?genre=...&inStock=...` | Delete multiple books matching a required filter | `deleteMany` | — |

### Startup Indexes
When the server starts, `createBookIndexes()` runs `createIndex` to ensure:
- `{ title: 1, author: 1 }` (`unique: true`) — prevents duplicate books (returns `409 Conflict` on MongoDB error code `11000`).
- `{ genre: 1, price: 1 }` — speeds up filtering by genre and filtering/sorting by price.
