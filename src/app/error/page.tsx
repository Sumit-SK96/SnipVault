import Footer from "@/components/landing/Footer";
import Header from "@/components/landing/Header";

export default function ErrorPage() {
  return (
    <>
      <Header />
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <h1 className="text-4xl font-bold">Oops! Something went wrong.</h1>
          <p className="text-lg">
            Please try refreshing the page or contact support.
          </p>
        </div>
      </div>
      <Footer />
    </>
  );
}
