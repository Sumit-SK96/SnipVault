import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type {
  CreateBoardRequest,
  DeleteBoardRequest,
  UpdateBoardRequest,
} from "@/types";

export const dynamic = "force-dynamic";

// GET: Fetch all boards for a specific folder or all boards for the authenticated user
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const folderId = searchParams.get("folderId");

  console.log("folderId is:", folderId);

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = data.user.id;
  const userEmail = data.user.email;

  try {
    const user = await db.user.findUnique({
      where: {
        email: userEmail,
      },
      select: {
        id: true,
        disabled: true,
      },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }
    const query = {
      where: {
        folder: { userId },
        ...(folderId && { folderId }),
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
    };

    const boards = await db.board.findMany(query);

    return NextResponse.json(boards);
  } catch (error) {
    console.error("Error fetching boards:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// POST: Create a new board in a specific folder
export async function POST(request: Request) {
  const supabase = await createClient();
  const { name, folderId, visibility } =
    (await request.json()) as CreateBoardRequest;

  // Validate input
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return new Response("Invalid board name", { status: 400 });
  }
  if (!folderId || typeof folderId !== "string") {
    return new Response("Invalid folder ID", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = data.user.id;
  const userEmail = data.user.email;

  try {
    // Check if user exists in the database
    const user = await db.user.findUnique({
      where: {
        email: userEmail,
      },
      select: {
        id: true,
        disabled: true,
      },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }
    // Check if folder exists and belongs to the user
    const folder = await db.folder.findFirst({
      where: { id: folderId, userId },
    });

    if (!folder) {
      return new Response("Folder not found or unauthorized", { status: 404 });
    }

    const board = await db.board.create({
      data: {
        id: crypto.randomUUID(),
        folderId,
        name: name.trim(),
        visibility: visibility ?? "PRIVATE",
        createdAt: new Date(),
      },
    });

    return NextResponse.json(board);
  } catch (error) {
    console.error("Error creating board:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// PUT: Update an existing board (name, visibility, or folder)
export async function PUT(request: Request) {
  const supabase = await createClient();
  const { boardId, name, visibility, folderId } =
    (await request.json()) as UpdateBoardRequest;

  // Validate input
  if (!boardId || typeof boardId !== "string") {
    return new Response("Invalid board ID", { status: 400 });
  }
  if (
    name !== undefined &&
    (typeof name !== "string" || name.trim().length === 0)
  ) {
    return new Response("Invalid board name", { status: 400 });
  }
  if (folderId !== undefined && typeof folderId !== "string") {
    return new Response("Invalid folder ID", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = data.user.id;
  const userEmail = data.user.email;

  try {
    // Check if user exists in the database
    const user = await db.user.findUnique({
      where: {
        email: userEmail,
      },
      select: {
        id: true,
        disabled: true,
      },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }
    // Check if board exists and belongs to the user (through folder)
    const board = await db.board.findFirst({
      where: { id: boardId, folder: { userId } },
    });

    if (!board) {
      return new Response("Board not found or unauthorized", { status: 404 });
    }

    const updateData: {
      name?: string;
      visibility?: "PUBLIC" | "PRIVATE";
      folderId?: string;
    } = {};

    if (name !== undefined) {
      updateData.name = name.trim();
    }

    if (visibility === "PUBLIC" || visibility === "PRIVATE") {
      updateData.visibility = visibility;
    }

    // Handle folder relocation if folderId is provided
    if (folderId !== undefined) {
      // Verify the target folder exists and belongs to the user
      const targetFolder = await db.folder.findFirst({
        where: { id: folderId, userId },
      });

      if (!targetFolder) {
        return new Response("Target folder not found or unauthorized", {
          status: 404,
        });
      }

      updateData.folderId = folderId;
    }

    const updatedBoard = await db.board.update({
      where: { id: boardId },
      data: updateData,
      include: { folder: true }, // Include folder details in the response
    });

    return NextResponse.json(updatedBoard);
  } catch (error) {
    console.error("Error updating board:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// DELETE: Delete a board, its board items, and unreferenced content
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { boardId } = (await request.json()) as DeleteBoardRequest;

  // Validate input
  if (!boardId || typeof boardId !== "string") {
    return new Response("Invalid board ID", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = data.user.id;
  const userEmail = data.user.email;

  try {
    // Verify user exists and is not disabled
    const user = await db.user.findUnique({
      where: { email: userEmail },
      select: { id: true, disabled: true },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }

    // Check if board exists and belongs to the user (through folder)
    const board = await db.board.findFirst({
      where: { id: boardId, folder: { userId } },
    });

    if (!board) {
      return new Response("Board not found or unauthorized", { status: 404 });
    }

    // Perform deletion in a transaction
    await db.$transaction(async (tx) => {
      console.log(`Deleting Board with ID: ${boardId}`);

      // Find all BoardItem records associated with the Board
      const boardItems = await tx.boardItem.findMany({
        where: { boardId },
        select: { contentId: true },
      });
      console.log(`Found ${boardItems.length} BoardItems:`, boardItems);

      if (boardItems.length === 0) {
        // No BoardItems, delete the Board
        await tx.board.delete({
          where: { id: boardId },
        });
        console.log(`Deleted Board`);
        return;
      }

      // Extract content IDs
      const contentIds = boardItems.map((item) => item.contentId);

      // Delete BoardItem records
      await tx.boardItem.deleteMany({
        where: { boardId },
      });
      console.log(`Deleted ${boardItems.length} BoardItems`);

      // Find all BoardItem records that still reference the contentIds
      const remainingBoardItems = await tx.boardItem.findMany({
        where: { contentId: { in: contentIds } },
        select: { contentId: true, boardId: true, adminBoardId: true },
      });
      console.log(`Found ${remainingBoardItems.length} remaining BoardItems:`, remainingBoardItems);

      // Determine which contentIds are still referenced
      const referencedContentIds = new Set(remainingBoardItems.map((item) => item.contentId));

      // Delete Content records that are not referenced
      const contentIdsToDelete = contentIds.filter((id) => !referencedContentIds.has(id));
      if (contentIdsToDelete.length > 0) {
        await tx.content.deleteMany({
          where: { id: { in: contentIdsToDelete } },
        });
        console.log(`Deleted ${contentIdsToDelete.length} unreferenced Content records:`, contentIdsToDelete);
      } else {
        console.log(`No Content records deleted (all still referenced)`);
      }

      // Delete the Board
      await tx.board.delete({
        where: { id: boardId },
      });
      console.log(`Deleted Board`);
    }, {
      timeout: 15000,
      maxWait: 10000,
      isolationLevel: 'Serializable',
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting board:", error);
    return new Response("Internal server error", { status: 500 });
  }
}