import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { CopyBoardItemRequest } from "@/types";

export const dynamic = "force-dynamic";

// POST: Copy a BoardItem's Content to multiple Boards
export async function POST(request: Request) {
  const supabase = await createClient();
  const { boardItemId, targetBoardIds } = (await request.json()) as CopyBoardItemRequest;

  // Validate input
  if (!boardItemId || typeof boardItemId !== "string") {
    return new Response("Invalid board item ID", { status: 400 });
  }
  if (!Array.isArray(targetBoardIds) || targetBoardIds.length === 0 || targetBoardIds.some(id => typeof id !== "string")) {
    return new Response("Invalid or empty target board IDs", { status: 400 });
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
      where: { email: userEmail },
      select: { id: true, disabled: true },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }

    // Check if the BoardItem exists and belongs to a Board owned by the user
    const boardItem = await db.boardItem.findFirst({
      where: {
        id: boardItemId,
        board: { folder: { userId } }, // Ensure BoardItem is in a user's Board
      },
      select: { contentId: true },
    });

    if (!boardItem) {
      return new Response("BoardItem not found or unauthorized", { status: 404 });
    }

    // Verify that all target Boards exist and belong to the user
    const targetBoards = await db.board.findMany({
      where: {
        id: { in: targetBoardIds },
        folder: { userId },
      },
      select: { id: true },
    });

    const validBoardIds = targetBoards.map(board => board.id);
    const invalidBoardIds = targetBoardIds.filter(id => !validBoardIds.includes(id));

    if (invalidBoardIds.length > 0) {
      return new Response(`Invalid or unauthorized Board IDs: ${invalidBoardIds.join(", ")}`, { status: 404 });
    }

    // Check for existing BoardItems to avoid duplicates
    const existingBoardItems = await db.boardItem.findMany({
      where: {
        boardId: { in: validBoardIds },
        contentId: boardItem.contentId,
      },
      select: { boardId: true },
    });

    const existingBoardIds = existingBoardItems.map(item => item.boardId);
    const boardsToCopy = validBoardIds.filter(id => !existingBoardIds.includes(id));

    if (boardsToCopy.length === 0) {
      return new Response("Content already exists in all target Boards", { status: 409 });
    }

    // Create new BoardItems for each valid target Board
    const newBoardItems = await db.boardItem.createMany({
      data: boardsToCopy.map(boardId => ({
        id: crypto.randomUUID(),
        boardId,
        contentId: boardItem.contentId,
        addedAt: new Date(),
      })),
    });

    return NextResponse.json({
      message: `Content copied to ${newBoardItems.count} Board(s)`,
      copiedToBoards: boardsToCopy,
    });
  } catch (error) {
    console.error("Error copying BoardItem:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
