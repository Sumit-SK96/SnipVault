// import Image from "next/image";
import Link from "next/link";
import { LinkedinIcon, TwitterIcon } from "lucide-react";

export default async function Footer() {
  return (
    <footer className="bg-black py-16 text-white">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Logo and About Section */}
          <div className="space-y-6">
            <div className="space-y-4">
              <p className="text-sm">
                As an AI-first company, DreamLaunch collaborates with industry
                leaders to uncover innovation opportunities by developing and
                disrupting products that drive significant business impact.
              </p>
            </div>
          </div>

          {/* Links Section */}
          <div>
            <h3 className="mb-4 text-sm text-gray-400 uppercase">Links</h3>
            <div className="space-y-2">
              <Link
                href="/careers"
                className="block text-sm hover:text-blue-500"
              >
                Careers
              </Link>
              <Link
                href="/contact-us"
                className="block text-sm hover:text-blue-500"
              >
                Contact us
              </Link>
              <Link
                href="/privacy-policy"
                className="block text-sm hover:text-blue-500"
              >
                Privacy Policy
              </Link>
            </div>
          </div>

          {/* Practices Section */}
          <div>
            <h3 className="mb-4 text-sm text-gray-400 uppercase">Practices</h3>
            <div className="space-y-2">
              <Link
                href="/consulting"
                className="block text-sm hover:text-blue-500"
              >
                Consulting
              </Link>
              <Link
                href="/research"
                className="block text-sm hover:text-blue-500"
              >
                Research
              </Link>
              <Link
                href="/design"
                className="block text-sm hover:text-blue-500"
              >
                Design
              </Link>
              <Link
                href="/engineering"
                className="block text-sm hover:text-blue-500"
              >
                Engineering
              </Link>
              <Link
                href="/analytics"
                className="block text-sm hover:text-blue-500"
              >
                Analytics
              </Link>
            </div>
          </div>

          {/* Our Presence Section */}
          <div>
            <h3 className="mb-4 text-sm text-gray-400 uppercase">
              Our Presence
            </h3>
            <div className="space-y-2">
              <p className="block text-sm hover:text-blue-500">USA</p>
              <p className="block text-sm hover:text-blue-500">Dubai</p>
              <p className="block text-sm hover:text-blue-500">India</p>
            </div>
            <div className="mt-8 gap-2">
              <p className="text-sm">Say hello</p>
              <a
                href="mailto:connect@dreamlaunch.studio"
                className="text-md mt-2 text-blue-500 hover:text-blue-400"
              >
                connect@dreamlaunch.studio
              </a>
            </div>
          </div>
        </div>

        {/* Newsletter Section */}
        <div className="mt-12">
          <h2 className="mb-4 text-xl font-semibold">
            To be updated with our latest insights join us
          </h2>
          <form className="flex max-w-md gap-2">
            <input
              type="email"
              placeholder="Your Email ID"
              className="flex-1 rounded border border-gray-600 bg-transparent px-4 py-2 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-white px-6 py-2 text-[#0A0F24] transition-colors hover:bg-gray-200"
            >
              →
            </button>
          </form>
        </div>

        {/* Copyright Section */}
        <div className="mt-12 flex w-full flex-row justify-between border-t border-gray-800 pt-8">
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()}. All Rights Reserved
          </p>
          <div className="flex gap-4">
            <Link href="https://www.x.com/dreamlaunchhq">
              <TwitterIcon className="h-6 w-6 text-gray-400" />
            </Link>
            <Link href="https://www.linkedin.com/company/dream-launch-studios">
              <LinkedinIcon className="h-6 w-6 text-gray-400" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
