import { type Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Narra AI",
  description:
    "Learn about Narra AI - AI-powered social content discovery and organization for brands and creators.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <h1 className="mb-6 text-4xl font-bold text-gray-900">
            About Narra AI
          </h1>
          <p className="text-xl text-gray-600">
            We&apos;re building the future of social content discovery and
            organization for brands and creators.
          </p>
        </div>

        {/* Mission Section */}
        <div className="mx-auto mb-16 max-w-4xl">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <h2 className="mb-4 text-2xl font-semibold text-purple-400">
                Our Mission
              </h2>
              <p className="mb-4 text-gray-600">
                At Narra AI, we believe that great content should be easy to
                find, organize, and leverage. Our mission is to empower brands
                and creators with AI-powered tools that make social content
                discovery and organization effortless.
              </p>
              <p className="text-gray-600">
                We&apos;re helping ecommerce brands, software companies, mobile
                apps, and content creators discover, save, and organize organic
                content from Instagram and TikTok.
              </p>
            </div>
            <div className="relative h-64 md:h-96">
              <Image
                src="/narra-logo.png"
                alt="Mission illustration"
                fill
                className="rounded-lg object-cover"
              />
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mx-auto mb-16 max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-semibold text-gray-900">
            What We Offer
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                title: "Content Discovery",
                description:
                  "Search and discover high-performing content from TikTok and Instagram with powerful filters and analytics.",
              },
              {
                title: "Organization",
                description:
                  "Save and organize content in custom boards and folders for easy access and sharing.",
              },
              {
                title: "Analytics",
                description:
                  "Get actionable insights on both profiles and individual posts to inform your content strategy.",
              },
            ].map((feature) => (
              <div key={feature.title} className="rounded-lg bg-gray-50 p-6">
                <h3 className="mb-2 text-lg font-medium text-purple-400">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Team Section */}
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-semibold text-purple-400">
            Our Team
          </h2>
          <p className="mb-8 text-center text-gray-600">
            We&apos;re a passionate team of developers, designers, and content
            experts dedicated to building the best tools for content discovery
            and organization.
          </p>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                name: "John Doe",
                role: "Founder & CEO",
                image: "/narra-logo.png",
              },
              {
                name: "Jane Smith",
                role: "Head of Product",
                image: "/narra-logo.png",
              },
              {
                name: "Mike Johnson",
                role: "Lead Developer",
                image: "/narra-logo.png",
              },
            ].map((member) => (
              <div key={member.name} className="text-center">
                <div className="relative mx-auto mb-4 h-32 w-32">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    className="rounded-full object-cover"
                  />
                </div>
                <h3 className="text-lg font-medium text-gray-900">
                  {member.name}
                </h3>
                <p className="text-gray-600">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
