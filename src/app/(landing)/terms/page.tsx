import { type Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions - Narra AI",
  description:
    "Terms and conditions for using Narra AI's social content discovery and organization platform.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-8 text-4xl font-bold text-gray-900">
            Terms and Conditions
          </h1>

          <div className="prose prose-lg max-w-none">
            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                1. Acceptance of Terms
              </h2>
              <p className="mb-4 text-gray-600">
                By accessing and using Narra AI&apos;s platform, you agree to be
                bound by these Terms and Conditions. If you do not agree to
                these terms, please do not use our services.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                2. Service Description
              </h2>
              <p className="mb-4 text-gray-600">
                Narra AI provides a platform for social content discovery and
                organization, enabling users to:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Search and discover content from Instagram and TikTok</li>
                <li>Save and organize content in custom boards and folders</li>
                <li>Access analytics and insights for profiles and posts</li>
                <li>Share content via public links</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                3. User Responsibilities
              </h2>
              <p className="mb-4 text-gray-600">Users agree to:</p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Provide accurate account information</li>
                <li>Maintain the security of their account credentials</li>
                <li>Use the platform in compliance with all applicable laws</li>
                <li>
                  Respect intellectual property rights of content creators
                </li>
                <li>Not engage in unauthorized scraping or data collection</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                4. Subscription and Payment
              </h2>
              <p className="mb-4 text-gray-600">
                Our services are offered under various subscription tiers:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Free 7-day trial available for all plans</li>
                <li>Subscription fees are billed monthly</li>
                <li>Users can cancel their subscription at any time</li>
                <li>No refunds for partial months of service</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                5. Data Usage and Privacy
              </h2>
              <p className="mb-4 text-gray-600">
                We collect and process data in accordance with our Privacy
                Policy. By using our services, you consent to:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Collection of account information and usage data</li>
                <li>Storage of saved content and boards</li>
                <li>Processing of analytics data</li>
                <li>
                  Use of third-party services as described in our Privacy Policy
                </li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                6. Intellectual Property
              </h2>
              <p className="mb-4 text-gray-600">
                Narra AI retains all rights to its platform and services. Users
                maintain rights to their own content but grant Narra AI a
                license to:
              </p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Store and display saved content</li>
                <li>Process and analyze data for service provision</li>
                <li>Generate and share analytics</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                7. Limitation of Liability
              </h2>
              <p className="mb-4 text-gray-600">Narra AI is not liable for:</p>
              <ul className="mb-4 list-disc pl-6 text-gray-600">
                <li>Service interruptions or downtime</li>
                <li>Loss of data or content</li>
                <li>Third-party content or services</li>
                <li>Indirect or consequential damages</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold text-gray-900">
                8. Changes to Terms
              </h2>
              <p className="mb-4 text-gray-600">
                We reserve the right to modify these terms at any time. Users
                will be notified of significant changes, and continued use of
                the service constitutes acceptance of the modified terms.
              </p>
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
