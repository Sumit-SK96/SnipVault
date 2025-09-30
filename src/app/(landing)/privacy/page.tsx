import { type Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy - Narra AI",
  description: "Learn about how Narra AI handles your data and privacy.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-8 text-4xl font-bold text-gray-900">
            Privacy Policy
          </h1>

          <div className="prose prose-lg max-w-none">
            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                1. Introduction
              </h2>
              <p className="mb-4 text-gray-600">
                At Narra AI, we take your privacy seriously. This Privacy Policy
                explains how we collect, use, and protect your personal
                information when you use our platform for social content
                discovery and organization.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                2. Data Collection
              </h2>
              <p className="mb-4 text-gray-600">
                We collect information to provide and improve our services:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Account information (email, password)</li>
                <li>Saved content and boards</li>
                <li>Search history and preferences</li>
                <li>Analytics data from Instagram and TikTok</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                3. Data Usage
              </h2>
              <p className="mb-4 text-gray-600">We use your data to:</p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Provide and maintain our services</li>
                <li>Improve content discovery and organization</li>
                <li>Generate analytics and insights</li>
                <li>Communicate with you about our services</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                4. Data Security
              </h2>
              <p className="mb-4 text-gray-600">
                We implement industry-standard security measures to protect your
                data:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Encrypted data storage</li>
                <li>Secure authentication</li>
                <li>Regular security audits</li>
                <li>Access controls and permissions</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                5. Third-Party Services
              </h2>
              <p className="mb-4 text-gray-600">
                We use third-party services to provide our platform:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Instagram and TikTok APIs</li>
                <li>Authentication providers</li>
                <li>Analytics tools</li>
                <li>Cloud storage services</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                6. Your Rights
              </h2>
              <p className="mb-4 text-gray-600">You have the right to:</p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Access your personal data</li>
                <li>Correct inaccurate data</li>
                <li>Request deletion of your data</li>
                <li>Export your data</li>
                <li>Opt-out of communications</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                7. Contact Us
              </h2>
              <p className="mb-4 text-gray-600">
                If you have any questions about this Privacy Policy, please
                contact us at:
              </p>
              <p className="text-gray-600">Email: privacy@narra.ai</p>
            </section>

            <section>
              <p className="text-sm text-gray-600">
                Last updated: {new Date().toLocaleDateString()}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
