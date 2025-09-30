import { NextResponse } from "next/server";
import { db } from "@/server/db";
import type { ContactFormBody, ContactUs } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();

    // Validate the request body
    if (!isContactFormBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid form data. Required fields: name, email, subject, message",
        },
        { status: 400 }
      );
    }

    // Validate email format with a simple regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    // Validate message length
    if (body.message.length < 10) {
      return NextResponse.json(
        { error: "Message must be at least 10 characters" },
        { status: 400 }
      );
    }

    const { name, email, subject, message } = body;

    // Create a new contact message in the database
    const contactMessage: ContactUs = await db.contactUs.create({
      data: {
        name,
        email,
        subject,
        message,
        isReplied: false,
      },
    });

    return NextResponse.json(
      { message: "Contact message sent successfully", id: contactMessage.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return NextResponse.json(
      { error: "Failed to submit contact form" },
      { status: 500 }
    );
  }
}

// Type guard to validate the request body
function isContactFormBody(body: unknown): body is ContactFormBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "name" in body &&
    typeof body.name === "string" &&
    "email" in body &&
    typeof body.email === "string" &&
    "subject" in body &&
    typeof body.subject === "string" &&
    "message" in body &&
    typeof body.message === "string"
  );
}
