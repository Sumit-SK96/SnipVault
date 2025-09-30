"use client";

import Footer from "@/components/landing/Footer";
import Header from "@/components/landing/Header";
import { useRouter } from "next/navigation";

const PageNotFound = () => {
  const router = useRouter();

  return (
    <>
      <Header />
      <main className="flex h-screen items-center justify-center bg-white text-center">
        <div className="p-8">
          <h1 className="text-primary mb-4 text-4xl font-bold">
            Oops! The page doesn&apos;t exist.
          </h1>
          <p className="mb-6 text-lg text-gray-600">
            It&apos;s possible that the page you&apos;re looking for
            doesn&apos;t exist anymore, or maybe it&apos;s just hiding from you.
            We apologize for the inconvenience.
          </p>
          <button
            onClick={() => router.push("/")}
            className="bg-primary hover:bg-primary-dark rounded px-4 py-2 text-white transition duration-300"
          >
            Go Back
          </button>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default PageNotFound;
