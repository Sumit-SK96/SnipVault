"use client";

import { useState } from "react";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isReplied: boolean;
  createdAt: string;
}

export default function ContactPage() {

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage("");

    try {
      const response = await fetch("/api/contact-us", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setStatusMessage("Message sent successfully!");
        // Clear form
        setFormData({
          name: "",
          email: "",
          subject: "",
          message: "",
        });

      } else {
        setStatusMessage(`Error: ${data.error || "Failed to send message"}`);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setStatusMessage("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <h1 className="mb-6 text-4xl font-bold text-gray-900">Contact Us</h1>
          <p className="text-xl text-gray-600">
            Have questions about Narra AI? We&apos;re here to help!
          </p>
        </div>

        {/* Contact Form Section */}
        <div className="mx-auto max-w-2xl">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="w-full rounded-md border border-gray-300 px-4 py-2 focus:border-purple-500 focus:ring-purple-500"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="w-full rounded-md border border-gray-300 px-4 py-2 focus:border-purple-500 focus:ring-purple-500"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="subject"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Subject
              </label>
              <input
                type="text"
                id="subject"
                name="subject"
                className="w-full rounded-md border border-gray-300 px-4 py-2 focus:border-purple-500 focus:ring-purple-500"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              />
            </div>

            <div>
              <label
                htmlFor="message"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Message
              </label>
              <textarea
                id="message"
                name="message"
                rows={4}
                className="w-full rounded-md border border-gray-300 px-4 py-2 focus:border-purple-500 focus:ring-purple-500"
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              />
            </div>

            <div>
              <button
                type="submit"
                className="w-full rounded-md bg-purple-600 px-4 py-2 text-white transition-colors hover:bg-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:outline-none"
              >
                {loading ? "Sending..." : "Send Message"}
              </button>
            </div>
          </form>
          {statusMessage && (
            <div className="mt-4 rounded-md bg-green-50 p-4 text-sm text-green-700">
              {statusMessage}
            </div>
          )}

          {/* Contact Information */}
          <div className="mt-16 grid grid-cols-1 gap-8 text-center md:grid-cols-3">
            <div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">Email</h3>
              <p className="text-gray-600">
                <a
                  href="mailto:hello@narra.ai"
                  className="hover:text-purple-600"
                >
                  hello@narra.ai
                </a>
              </p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">Social</h3>
              <p className="text-gray-600">
                <a
                  href="https://twitter.com/narra"
                  className="hover:text-purple-600"
                >
                  @narra
                </a>
              </p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">
                Location
              </h3>
              <p className="text-gray-600">San Francisco, CA</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
