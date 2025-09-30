import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { CopyAdminBoardItemRequest } from "@/types";

export const dynamic = "force-dynamic";

// POST: Copy a BoardItem's Content to multiple AdminBoards
export async function POST(request: Request) {
  const supabase = await createClient();
  const { boardItemId, targetAdminBoardIds } = (await request.json()) as CopyAdminBoardItemRequest;

  // Validate input
  if (!boardItemId || typeof boardItemId !== "string") {
    return new Response("Invalid board item ID", { status: 400 });
  }
  if (!Array.isArray(targetAdminBoardIds) || targetAdminBoardIds.length === 0 || targetAdminBoardIds.some(id => typeof id !== "string")) {
    return new Response("Invalid or empty target AdminBoard IDs", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userEmail = data.user.email;

  try {
    // Check if user exists and is an admin
    const user = await db.user.findUnique({
      where: { email: userEmail },
      select: { id: true, disabled: true, role: true },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }
    if (user.role !== "ADMIN") {
      return new Response("Forbidden: Admin access required", { status: 403 });
    }

    // Check if the BoardItem exists and is linked to an AdminBoard
    const boardItem = await db.boardItem.findFirst({
      where: {
        id: boardItemId,
        adminBoardId: { not: null }, // Ensure it's linked to an AdminBoard
      },
      select: { contentId: true },
    });

    if (!boardItem) {
      return new Response("BoardItem not found or not linked to an AdminBoard", { status: 404 });
    }

    // Verify that all target AdminBoards exist
    const targetAdminBoards = await db.adminBoard.findMany({
      where: { id: { in: targetAdminBoardIds } },
      select: { id: true },
    });

    const validAdminBoardIds = targetAdminBoards.map(board => board.id);
    const invalidAdminBoardIds = targetAdminBoardIds.filter(id => !validAdminBoardIds.includes(id));

    if (invalidAdminBoardIds.length > 0) {
      return new Response(`Invalid AdminBoard IDs: ${invalidAdminBoardIds.join(", ")}`, { status: 404 });
    }

    // Check for existing BoardItems to avoid duplicates
    const existingBoardItems = await db.boardItem.findMany({
      where: {
        adminBoardId: { in: validAdminBoardIds },
        contentId: boardItem.contentId,
      },
      select: { adminBoardId: true },
    });

    const existingAdminBoardIds = existingBoardItems.map(item => item.adminBoardId);
    const adminBoardsToCopy = validAdminBoardIds.filter(id => !existingAdminBoardIds.includes(id));

    if (adminBoardsToCopy.length === 0) {
      return new Response("Content already exists in all target AdminBoards", { status: 409 });
    }

    // Create new BoardItems for each valid target AdminBoard
    const newBoardItems = await db.boardItem.createMany({
      data: adminBoardsToCopy.map(adminBoardId => ({
        id: crypto.randomUUID(),
        adminBoardId,
        contentId: boardItem.contentId,
        addedAt: new Date(),
      })),
    });

    return NextResponse.json({
      message: `Content copied to ${newBoardItems.count} AdminBoard(s)`,
      copiedToAdminBoards: adminBoardsToCopy,
    });
  } catch (error) {
    console.error("Error copying AdminBoardItem:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
