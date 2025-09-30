import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { MoveBoardItemRequest } from "@/types";

export const dynamic = "force-dynamic";

// POST: Move a BoardItem from one Board to another
export async function POST(request: Request) {
  const supabase = await createClient();
  const { boardItemId, targetBoardId } = await request.json() as MoveBoardItemRequest;

  // Validate input
  if (!boardItemId || typeof boardItemId !== "string") {
    return new Response("Invalid board item ID", { status: 400 });
  }
  if (!targetBoardId || typeof targetBoardId !== "string") {
    return new Response("Invalid target board ID", { status: 400 });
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
        board: { folder: { userId } },
      },
      include: { board: true },
    });

    if (!boardItem) {
      return new Response("BoardItem not found or unauthorized", { status: 404 });
    }

    // Check if the target Board exists and belongs to the user
    const targetBoard = await db.board.findFirst({
      where: { id: targetBoardId, folder: { userId } },
    });

    if (!targetBoard) {
      return new Response("Target Board not found or unauthorized", { status: 404 });
    }

    // Check if the BoardItem already exists in the target Board (to avoid duplicates)
    const existingBoardItem = await db.boardItem.findFirst({
      where: {
        boardId: targetBoardId,
        contentId: boardItem.contentId,
      },
    });

    if (existingBoardItem) {
      return new Response("Content already exists in the target Board", { status: 409 });
    }

    // Update the BoardItem to move it to the target Board
    const updatedBoardItem = await db.boardItem.update({
      where: { id: boardItemId },
      data: {
        boardId: targetBoardId,
        adminBoardId: null, // Clear adminBoardId if it was previously linked to an AdminBoard
        addedAt: new Date(), // Optionally update the addedAt timestamp
      },
    });

    return NextResponse.json(updatedBoardItem);
  } catch (error) {
    console.error("Error moving BoardItem:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
