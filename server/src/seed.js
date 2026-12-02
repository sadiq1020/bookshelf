import { connectDB, getDB, closeDB } from './db.js';
import { createBookIndexes } from './modules/books/books.service.js';

const now = new Date();

// 15 varied sample books across different genres, prices, ratings, tags, and stock statuses
const sampleBooks = [
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    genre: 'Programming',
    price: 32.5,
    rating: 4.8,
    tags: ['software', 'best-practices', 'clean-code'],
    inStock: true,
    views: 120,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'The Pragmatic Programmer',
    author: 'David Thomas',
    genre: 'Programming',
    price: 39.99,
    rating: 4.9,
    tags: ['software', 'craftsmanship'],
    inStock: true,
    views: 95,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    genre: 'Databases',
    price: 45.0,
    rating: 5.0,
    tags: ['databases', 'distributed-systems'],
    inStock: true,
    views: 210,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'MongoDB: The Definitive Guide',
    author: 'Shannon Bradshaw',
    genre: 'Databases',
    price: 42.0,
    rating: 4.5,
    tags: ['mongodb', 'nosql', 'databases'],
    inStock: true,
    views: 74,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'You Don\'t Know JS Yet: Get Started',
    author: 'Kyle Simpson',
    genre: 'JavaScript',
    price: 18.99,
    rating: 4.7,
    tags: ['javascript', 'fundamentals'],
    inStock: true,
    views: 150,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Eloquent JavaScript',
    author: 'Marijn Haverbeke',
    genre: 'JavaScript',
    price: 24.5,
    rating: 4.6,
    tags: ['javascript', 'beginner'],
    inStock: false,
    views: 88,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    genre: 'Computer Science',
    price: 68.0,
    rating: 4.7,
    tags: ['algorithms', 'data-structures', 'textbook'],
    inStock: true,
    views: 180,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Grokking Algorithms',
    author: 'Aditya Bhargava',
    genre: 'Computer Science',
    price: 29.99,
    rating: 4.8,
    tags: ['algorithms', 'illustrated', 'beginner'],
    inStock: true,
    views: 140,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    genre: 'Computer Science',
    price: 59.5,
    rating: 4.2,
    tags: ['os', 'systems', 'textbook'],
    inStock: false,
    views: 45,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Computer Networking: A Top-Down Approach',
    author: 'James F. Kurose',
    genre: 'Networking',
    price: 54.0,
    rating: 4.6,
    tags: ['networking', 'tcp-ip', 'textbook'],
    inStock: true,
    views: 63,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Node.js Design Patterns',
    author: 'Mario Casciaro',
    genre: 'Programming',
    price: 36.0,
    rating: 4.7,
    tags: ['nodejs', 'patterns', 'backend'],
    inStock: true,
    views: 82,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    genre: 'Sci-Fi',
    price: 14.99,
    rating: 4.9,
    tags: ['sci-fi', 'classic'],
    inStock: true,
    views: 310,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    genre: 'Sci-Fi',
    price: 16.5,
    rating: 4.9,
    tags: ['sci-fi', 'space'],
    inStock: false,
    views: 205,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    genre: 'Self-Help',
    price: 15.0,
    rating: 4.8,
    tags: ['habits', 'productivity'],
    inStock: true,
    views: 275,
    createdAt: now,
    updatedAt: now,
  },
  {
    title: 'Deep Work',
    author: 'Cal Newport',
    genre: 'Self-Help',
    price: 13.99,
    rating: 4.5,
    tags: ['focus', 'productivity'],
    inStock: false,
    views: 112,
    createdAt: now,
    updatedAt: now,
  },
];

async function seed() {
  try {
    await connectDB();
    await createBookIndexes();

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Note: Unlike our DELETE /api/books API route, a seed script intentionally uses
    // deleteMany({}) to reset the collection to a clean starting state before inserting.
    // Returns { acknowledged, deletedCount }.
    const deleteResult = await collection.deleteMany({});
    console.log(`Cleared ${deleteResult.deletedCount} existing book(s).`);

    // Inserts all 15 sample books in a single database round-trip.
    // Returns { acknowledged, insertedCount, insertedIds }.
    const insertResult = await collection.insertMany(sampleBooks);
    console.log(`Inserted ${insertResult.insertedCount} sample books.`);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
}

seed();
