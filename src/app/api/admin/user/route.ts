import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { UpdateUserRequest } from "@/types";
export const dynamic = "force-dynamic";
// GET: Fetch all users (name, email, role, createdAt)
export async function GET() {
  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  // Authenticate user
  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Check if user is admin and get their ID
    const user = await db.user.findUnique({
      where: {
        email: userData.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Fetch all users, excluding the authenticated admin
    const users = await db.user.findMany({
      where: {
        NOT: {
          id: user.id,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        disabled: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(users, { status: 200 });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update a user's role
export async function PUT(request: Request) {
  const supabase = await createClient();
  const { userId, role, disabled } =
    (await request.json()) as UpdateUserRequest;

  // Validate input
  if (!userId || typeof userId !== "string") {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }
  if (role && role !== "USER" && role !== "ADMIN") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  if (disabled !== undefined && typeof disabled !== "boolean") {
    return NextResponse.json(
      { error: "Invalid disabled value" },
      { status: 400 }
    );
  }
  if (!role && disabled === undefined) {
    return NextResponse.json(
      { error: "At least one of role or disabled must be provided" },
      { status: 400 }
    );
  }

  // Authenticate user
  const { data: userData, error } = await supabase.auth.getUser();
  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Check if user is admin
    const admin = await db.user.findUnique({
      where: {
        email: userData.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Prevent admin from modifying their own role or disabled status
    if (admin.id === userId) {
      return NextResponse.json(
        { error: "Cannot modify your own role or disabled status" },
        { status: 400 }
      );
    }

    // Check if target user exists
    const targetUser = await db.user.findUnique({
      where: { id: userId },
    });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update user's role and/or disabled status
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        ...(role && { role }),
        ...(disabled !== undefined && { disabled }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        disabled: true,
        createdAt: true,
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
