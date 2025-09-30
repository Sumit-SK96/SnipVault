import Link from "next/link";

export default async function Navbar() {
  return (
    <nav className="bg-black py-8 shadow-md">
      <div className="container mx-auto flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">MVP Name</h1>
        <ul className="flex space-x-6">
          <li>
            <Link
              href="/"
              className="text-white transition hover:text-gray-300"
            >
              Home
            </Link>
          </li>
          <li>
            <Link
              href="/sign-in"
              className="text-white transition hover:text-gray-300"
            >
              Sign In
            </Link>
          </li>
          <li>
            <Link
              href="/sign-up"
              className="text-white transition hover:text-gray-300"
            >
              Sign Up
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
