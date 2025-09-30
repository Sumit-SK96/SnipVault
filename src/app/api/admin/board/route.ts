import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type {
  CreateAdminBoardRequest,
  UpdateAdminBoardRequest,
  DeleteAdminBoardRequest,
} from "@/types";

export const dynamic = "force-dynamic";

// GET: Fetch all admin boards or a single board by ID
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const user = await db.user.findUnique({
      where: {
        email: userData.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Check if a specific board ID was requested
    const url = new URL(request.url);
    const boardId = url.searchParams.get("boardId");

    if (boardId) {
      // Return a single board
      const adminBoard = await db.adminBoard.findUnique({
        where: {
          id: boardId,
        },
      });

      if (!adminBoard) {
        return NextResponse.json(
          { error: "Admin board not found" },
          { status: 404 }
        );
      }

      return NextResponse.json(adminBoard, { status: 200 });
    } else {
      // Return all boards
      const adminBoards = await db.adminBoard.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });

      return NextResponse.json(adminBoards, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching admin boards:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Create a new admin board
export async function POST(request: Request) {
  const supabase = await createClient();
  const { name, description, visibility } =
    (await request.json()) as CreateAdminBoardRequest;

  // Validate input
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Invalid board name" }, { status: 400 });
  }
  if (
    description !== undefined &&
    (typeof description !== "string" || description.trim().length > 255)
  ) {
    return NextResponse.json(
      {
        error:
          "Invalid description: must be a string and at most 255 characters",
      },
      { status: 400 }
    );
  }
  if (
    visibility !== undefined &&
    visibility !== "PUBLIC" &&
    visibility !== "PRIVATE"
  ) {
    return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
  }

  // Authenticate user
  const { data: userData, error } = await supabase.auth.getUser();
  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Check if user is admin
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

    // Create admin board
    const newBoard = await db.adminBoard.create({
      data: {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: description?.trim(),
        userId: user.id,
        createdAt: new Date(),
        visibility: visibility ?? "PUBLIC",
      },
      include: {
        boardItems: {
          select: {
            id: true,
            contentId: true,
            addedAt: true,
          },
        },
      },
    });

    return NextResponse.json(newBoard, { status: 201 });
  } catch (error) {
    console.error("Error creating admin board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update any admin board (global)
export async function PUT(request: Request) {
  const supabase = await createClient();
  const { boardId, name, description, visibility } =
    (await request.json()) as UpdateAdminBoardRequest;

  if (!boardId || typeof boardId !== "string") {
    return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });
  }
  if (
    name !== undefined &&
    (typeof name !== "string" || name.trim().length === 0)
  ) {
    return NextResponse.json({ error: "Invalid board name" }, { status: 400 });
  }
  if (
    description !== undefined &&
    (typeof description !== "string" || description.trim().length > 255)
  ) {
    return NextResponse.json(
      {
        error:
          "Invalid description: must be a string and at most 255 characters",
      },
      { status: 400 }
    );
  }
  if (
    visibility !== undefined &&
    visibility !== "PUBLIC" &&
    visibility !== "PRIVATE"
  ) {
    return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
  }

  const { data: userData, error } = await supabase.auth.getUser();
  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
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

    const adminBoard = await db.adminBoard.findUnique({
      where: { id: boardId },
    });

    if (!adminBoard) {
      return NextResponse.json(
        { error: "Admin board not found" },
        { status: 404 }
      );
    }

    // Update the board
    const updatedAdminBoard = await db.adminBoard.update({
      where: { id: boardId },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description: description.trim() }),
        ...(visibility !== undefined && { visibility }),
      },
      include: {
        boardItems: {
          select: {
            id: true,
            contentId: true,
            addedAt: true,
          },
        },
      },
    });

    return NextResponse.json(updatedAdminBoard, { status: 200 });
  } catch (error) {
    console.error("Error updating admin board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { boardId } = (await request.json()) as DeleteAdminBoardRequest;

  if (!boardId || typeof boardId !== "string") {
    return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });
  }

  const { data: userData, error } = await supabase.auth.getUser();
  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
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

    // Check if the board exists
    const adminBoard = await db.adminBoard.findUnique({
      where: { id: boardId },
    });

    if (!adminBoard) {
      return NextResponse.json(
        { error: "Admin board not found" },
        { status: 404 }
      );
    }

    await db.$transaction(async (tx) => {
      // Find all BoardItem records associated with the AdminBoard
      const boardItems = await tx.boardItem.findMany({
        where: { adminBoardId: boardId },
        select: { contentId: true },
      });

      if (boardItems.length === 0) {
        await tx.adminBoard.delete({
          where: { id: boardId },
        });
        console.log(`Deleted AdminBoard (no BoardItems)`);
        return;
      }
      // Extract content IDs
      const contentIds = boardItems.map((item) => item.contentId);
      // Delete BoardItem records for this AdminBoard
      await tx.boardItem.deleteMany({
        where: { adminBoardId: boardId },
      });
      // Find all BoardItem records that reference the contentIds
      const remainingBoardItems = await tx.boardItem.findMany({
        where: {
          contentId: { in: contentIds },
        },
        select: { contentId: true },
      });
      // Determine which contentIds are still referenced
      const referencedContentIds = new Set(remainingBoardItems.map(item => item.contentId));
      // Delete Content records that are not referenced
      const contentIdsToDelete = contentIds.filter(id => !referencedContentIds.has(id));
      if (contentIdsToDelete.length > 0) {
        await tx.content.deleteMany({
          where: { id: { in: contentIdsToDelete } },
        });
      }
      // Delete the AdminBoard
      await tx.adminBoard.delete({
        where: { id: boardId },
      });
    }, {
      timeout: 15000,
      maxWait: 10000,
      isolationLevel: 'Serializable',
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting admin board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
