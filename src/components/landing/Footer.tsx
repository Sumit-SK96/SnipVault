import Link from "next/link";
import { Instagram, Twitter, Linkedin, Github } from "lucide-react";
import Image from "next/image";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-gray-50 px-4 sm:px-6 md:px-8 lg:px-12">
      <div className="container py-8 sm:py-12 md:py-16">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Logo & Description */}
          <div className="text-center sm:text-left">
            <div className="mb-4 flex items-center justify-center sm:justify-start">
              <Image
                src="/narra-logo-full.svg"
                alt="Narra Logo"
                width={100}
                height={100}
                className="h-auto w-32 sm:w-36"
              />
            </div>
            <p className="mx-auto mb-4 max-w-xs text-sm text-gray-600 sm:mx-0 sm:text-base">
              AI-powered social content discovery and organization for brands
              and creators.
            </p>
          </div>

          {/* Product Links */}
          <div className="text-center sm:text-left">
            <h3 className="mb-4 font-medium text-purple-400">Product</h3>
            <ul className="space-y-3">
              {[
                { name: "Features", href: "/#features" },
                { name: "Pricing", href: "/#pricing" },
              ].map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-sm text-gray-600 transition-colors hover:text-purple-400 sm:text-base"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div className="text-center sm:text-left">
            <h3 className="mb-4 font-medium text-purple-400">Company</h3>
            <ul className="space-y-3">
              {[
                { name: "About", href: "/about" },
                { name: "Privacy Policy", href: "/privacy" },
                { name: "Terms of Service", href: "/terms" },
                { name: "Contact", href: "/contact" },
              ].map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-sm text-gray-600 transition-colors hover:text-purple-400 sm:text-base"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="mt-8 flex flex-col items-center justify-between space-y-4 border-t pt-6 text-center sm:mt-12 sm:flex-row sm:space-y-0 sm:text-left">
          <p className="text-xs text-gray-500 sm:text-sm">
            © {currentYear} Narra. All rights reserved.
          </p>
          <div className="flex space-x-4 sm:space-x-6">
            <Link
              href="/privacy"
              className="text-xs text-gray-500 transition-colors hover:text-purple-400 sm:text-sm"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="text-xs text-gray-500 transition-colors hover:text-purple-400 sm:text-sm"
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
