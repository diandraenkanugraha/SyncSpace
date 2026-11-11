/**
 * Halaman landing SyncSpace (M0).
 * PRD: judul, tagline, status pengembangan, tautan ke health check.
 */

import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 py-16">
      <div className="max-w-xl text-center">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
          SyncSpace
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
          One Space. Every Idea. Every Task.
        </p>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          Aplikasi sedang dikembangkan
        </p>
        <Link
          href="/api/health"
          className="inline-flex items-center gap-2 px-4 py-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium border border-blue-300 dark:border-blue-600 rounded-lg transition-colors"
        >
          Cek status koneksi
        </Link>
      </div>
    </main>
  );
}