import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <main className="flex flex-col items-center gap-8 text-center">
        <h1 className="text-4xl font-bold text-gray-900">x402 Payment Protocol Demo</h1>
        <p className="text-lg text-gray-600">HTTP 402 on Push Chain</p>
        <Link
          href="/demo"
          className="bg-gray-800 text-white px-6 py-3 rounded-lg hover:bg-gray-900 transition-colors"
        >
          Go to Demo →
        </Link>
      </main>
    </div>
  );
}
