// Creates all tables and seeds them with the product data from products.js.
// Run once by calling GET /api/seed in the browser after starting the dev server.
import pool from "./db.js";
import { PRODUCTS } from "./products.js";
import bcrypt from "bcryptjs";

export async function seedDatabase() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // ── 1. USERS TABLE ─────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            SERIAL PRIMARY KEY,
        email         TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        first_name    TEXT NOT NULL,
        last_name     TEXT NOT NULL,
        role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        created_at    TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // ── 2. SESSIONS TABLE ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id         TEXT PRIMARY KEY,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // ── 3. PRODUCTS TABLE ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id              SERIAL PRIMARY KEY,
        slug            TEXT UNIQUE NOT NULL,
        brand           TEXT NOT NULL,
        name            TEXT NOT NULL,
        name_mn         TEXT NOT NULL,
        description     TEXT,
        price           INTEGER NOT NULL,
        original_price  INTEGER,
        image           TEXT,
        badge           TEXT,
        rating          NUMERIC(3,1) DEFAULT 0,
        reviews_count   INTEGER DEFAULT 0,
        category        TEXT NOT NULL,
        category_mn     TEXT,
        tags            TEXT[],
        in_stock        BOOLEAN DEFAULT true,
        created_at      TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // ── 4. REVIEWS TABLE ───────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id           SERIAL PRIMARY KEY,
        name         TEXT NOT NULL,
        product_name TEXT NOT NULL,
        product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
        user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
        rating       INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        text         TEXT NOT NULL,
        date         DATE DEFAULT CURRENT_DATE,
        created_at   TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // ── 5. ORDERS TABLE ────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id              SERIAL PRIMARY KEY,
        order_id        TEXT UNIQUE NOT NULL,
        user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
        customer_name   TEXT NOT NULL,
        customer_email  TEXT,
        customer_phone  TEXT,
        address         JSONB,
        items           JSONB NOT NULL,
        subtotal        INTEGER NOT NULL,
        shipping_fee    INTEGER DEFAULT 0,
        total           INTEGER NOT NULL,
        delivery_method TEXT DEFAULT 'standard',
        status          TEXT DEFAULT 'pending',
        created_at      TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // ── 6. SEED ADMIN USER (skip if already exists) ────────────────────────
    const { rows: userRows } = await client.query(
      "SELECT COUNT(*) FROM users WHERE role = 'admin'"
    );
    if (parseInt(userRows[0].count) === 0) {
      const adminHash = await bcrypt.hash("Admin@1234!", 12);
      await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role)
         VALUES ($1, $2, $3, $4, 'admin')`,
        ["admin@skincare.mn", adminHash, "Admin", "User"]
      );
    }

    // ── 7. SEED PRODUCTS (skip if already seeded) ──────────────────────────
    const { rows } = await client.query("SELECT COUNT(*) FROM products");
    if (parseInt(rows[0].count) === 0) {
      for (const p of PRODUCTS) {
        await client.query(
          `INSERT INTO products
            (slug, brand, name, name_mn, description, price, original_price,
             image, badge, rating, reviews_count, category, category_mn, tags, in_stock)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
          [
            p.slug, p.brand, p.name, p.nameMn, p.description,
            p.price, p.originalPrice ?? null, p.image, p.badge ?? null,
            p.rating, p.reviews, p.category, p.categoryMn,
            p.tags, p.inStock,
          ]
        );
      }

      // Seed a few demo reviews
      const demoReviews = [
        { name: "Болормаа Д.", product_name: "COSRX Snail 96 Mucin Эссенс", product_id: 1, rating: 5, text: "Маш сайн бүтээгдэхүүн! 2 долоо хоногийн дараа арьсны байдал мэдэгдэхүйц сайжирсан.", date: "2025-03-15" },
        { name: "Наранцэцэг Б.", product_name: "LANEIGE Water Sleeping Маск", product_id: 2, rating: 5, text: "Бүтээгдэхүүний чанар гайхалтай. Найзуудтайгаа хуваалцлаа.", date: "2025-02-28" },
        { name: "Оюунчимэг Г.", product_name: "CeraVe Чийгшүүлэгч Цэвэрлэгч", product_id: 3, rating: 4, text: "Арьс эмчийн хувьд санал болгохуйц бүтээгдэхүүн. Найрлага нь цэвэр, аюулгүй.", date: "2025-01-10" },
        { name: "Мөнхзул Э.", product_name: "Glow Recipe Тарвасны Тоник", product_id: 4, rating: 5, text: "Тоник нь маш зөөлөн мэт мэдрэмжтэй. Нүүрний толбо арай бага болсон шиг санагдаж байна.", date: "2025-01-05" },
        { name: "Нарантуул С.", product_name: "COSRX Snail 96 Mucin Эссенс", product_id: 1, rating: 5, text: "Арьс маш их гэрэлтсэн! Бүтэн улиралд хамгийн сайн худалдан авалт байлаа.", date: "2024-12-10" },
        { name: "Ундарма Б.", product_name: "innisfree Вулканик Шавар Маск", product_id: 6, rating: 3, text: "Дутагдалтай зүйл байхгүй боловч хүсэн хүлээсэн хурдтай үр дүн гарсангүй.", date: "2024-12-20" },
      ];
      for (const r of demoReviews) {
        await client.query(
          `INSERT INTO reviews (name, product_name, product_id, rating, text, date)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [r.name, r.product_name, r.product_id, r.rating, r.text, r.date]
        );
      }
    }

    await client.query("COMMIT");
    return { success: true, message: "Database seeded successfully" };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
