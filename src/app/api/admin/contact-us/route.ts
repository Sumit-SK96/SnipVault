import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/server/db";
import { createClient } from "@/utils/supabase/server";
import type { ContactUs, UpdateContactMessageBody } from "@/types";

export const dynamic = "force-dynamic";

// GET route to fetch all contact messages
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: userData, error } = await supabase.auth.getUser();

    if (!userData?.user || error) {
      return new Response("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    const user = await db.user.findUnique({
      where: {
        id: userData.user.id,
      },
      select: {
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Fetch all contact messages, ordered by creation date (newest first)
    const contactMessages: ContactUs[] = await db.contactUs.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ messages: contactMessages }, { status: 200 });
  } catch (error) {
    console.error("Error fetching contact messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch contact messages" },
      { status: 500 }
    );
  }
}

// PUT route to update a contact message (mark as replied/unreplied)
export async function PUT(req: Request) {
  try {
    const supabase = await createClient();
    const { data: userData, error } = await supabase.auth.getUser();

    if (!userData?.user || error) {
      return new Response("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    const user = await db.user.findUnique({
      where: {
        id: userData.user.id,
      },
      select: {
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    const body: unknown = await req.json();

    // Validate the request body
    if (!isUpdateContactMessageBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid request data. Required fields: id (string) and isReplied (boolean)",
        },
        { status: 400 }
      );
    }

    const { id, isReplied } = body;

    // Check if the contact message exists
    const existingMessage: ContactUs | null = await db.contactUs.findUnique({
      where: { id },
    });

    if (!existingMessage) {
      return NextResponse.json(
        { error: "Contact message not found" },
        { status: 404 }
      );
    }

    // Update the contact message
    const updatedMessage: ContactUs = await db.contactUs.update({
      where: { id },
      data: { isReplied },
    });

    return NextResponse.json(
      { message: "Contact message updated successfully", data: updatedMessage },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating contact message:", error);
    return NextResponse.json(
      { error: "Failed to update contact message" },
      { status: 500 }
    );
  }
}

// Type guard to validate the request body
function isUpdateContactMessageBody(
  body: unknown
): body is UpdateContactMessageBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "id" in body &&
    typeof body.id === "string" &&
    "isReplied" in body &&
    typeof body.isReplied === "boolean"
  );
}

// DELETE route to delete a specific contact message
export async function DELETE(request: NextRequest) {
  try {
    // Get the contact message ID from the URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Contact message ID is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: userData, error } = await supabase.auth.getUser();

    if (!userData?.user || error) {
      return new Response("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    const user = await db.user.findUnique({
      where: {
        id: userData.user.id,
      },
      select: {
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Check if the contact message exists
    const existingMessage = await db.contactUs.findUnique({
      where: { id },
    });

    if (!existingMessage) {
      return NextResponse.json(
        { error: "Contact message not found" },
        { status: 404 }
      );
    }

    // Delete the contact message
    await db.contactUs.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Contact message deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting contact message:", error);
    return NextResponse.json(
      { error: "Failed to delete contact message" },
      { status: 500 }
    );
  }
}
