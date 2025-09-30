import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type {
  CreateFolderRequest,
  DeleteFolderRequest,
  UpdateFolderRequest,
} from "@/types";

export const dynamic = "force-dynamic";

// GET: Fetch all folders for the authenticated user
export async function GET(request: Request) {
  const supabase = await createClient();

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
    const folders = await db.folder.findMany({
      where: { userId },
      include: {
        boards: {
          select: {
            id: true,
            name: true,
            visibility: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json(folders);
  } catch (error) {
    console.error("Error fetching folders:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// POST: Create a new folder
export async function POST(request: Request) {
  const supabase = await createClient();
  const { name } = (await request.json()) as CreateFolderRequest;

  // Validate input
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return new Response("Invalid folder name", { status: 400 });
  }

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
    const folder = await db.folder.create({
      data: {
        id: crypto.randomUUID(),
        userId,
        name: name.trim(),
        createdAt: new Date(),
      },
    });

    return NextResponse.json(folder);
  } catch (error) {
    console.error("Error creating folder:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// PUT: Rename an existing folder
export async function PUT(request: Request) {
  const supabase = await createClient();
  const { folderId, name } = (await request.json()) as UpdateFolderRequest;

  // Validate input
  if (
    !folderId ||
    typeof folderId !== "string" ||
    !name ||
    typeof name !== "string" ||
    name.trim().length === 0
  ) {
    return new Response("Invalid folder ID or name", { status: 400 });
  }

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
    // Check if folder exists and belongs to the user
    const folder = await db.folder.findFirst({
      where: { id: folderId, userId },
    });

    if (!folder) {
      return new Response("Folder not found or unauthorized", { status: 404 });
    }

    const updatedFolder = await db.folder.update({
      where: { id: folderId },
      data: { name: name.trim() },
    });

    return NextResponse.json(updatedFolder);
  } catch (error) {
    console.error("Error renaming folder:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// DELETE: Delete a folder and its associated boards and board items
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { folderId } = (await request.json()) as DeleteFolderRequest;

  // Validate input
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

    // Check if folder exists and belongs to the user
    const folder = await db.folder.findFirst({
      where: { id: folderId, userId },
    });

    if (!folder) {
      return new Response("Folder not found or unauthorized", { status: 404 });
    }

    // Perform deletion in a transaction
    await db.$transaction(async (tx) => {
      console.log(`Deleting Folder with ID: ${folderId}`);

      // Find all BoardItem records associated with Boards in the Folder
      const boardItems = await tx.boardItem.findMany({
        where: {
          board: {
            folderId,
          },
        },
        select: { contentId: true },
      });
      console.log(`Found ${boardItems.length} BoardItems:`, boardItems);

      if (boardItems.length === 0) {
        // No BoardItems, delete Boards and Folder
        await tx.board.deleteMany({
          where: { folderId },
        });
        console.log(`Deleted Boards for Folder`);

        await tx.folder.delete({
          where: { id: folderId },
        });
        console.log(`Deleted Folder`);
        return;
      }

      // Extract content IDs
      const contentIds = boardItems.map((item) => item.contentId);

      // Delete BoardItem records
      await tx.boardItem.deleteMany({
        where: {
          board: {
            folderId,
          },
        },
      });
      console.log(`Deleted ${boardItems.length} BoardItems`);

      // Find all BoardItem records that still reference the contentIds
      const remainingBoardItems = await tx.boardItem.findMany({
        where: {
          contentId: { in: contentIds },
        },
        select: { contentId: true },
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

      // Delete Boards
      await tx.board.deleteMany({
        where: { folderId },
      });
      console.log(`Deleted Boards for Folder`);

      // Delete the Folder
      await tx.folder.delete({
        where: { id: folderId },
      });
      console.log(`Deleted Folder`);
    }, {
      timeout: 15000,
      maxWait: 10000,
      isolationLevel: 'Serializable',
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting folder:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
