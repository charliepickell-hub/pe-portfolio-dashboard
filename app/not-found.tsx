import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm font-semibold text-blue-600">404</p>
      <h1 className="text-2xl font-semibold text-slate-900">Company not found</h1>
      <Link href="/" className="text-sm font-medium text-blue-600 hover:text-blue-800">
        ← Back to portfolio
      </Link>
    </main>
  );
}
