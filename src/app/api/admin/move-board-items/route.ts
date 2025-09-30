import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { MoveAdminBoardItemRequest } from "@/types";

export const dynamic = "force-dynamic";

// POST: Move a BoardItem from one AdminBoard to another
export async function POST(request: Request) {
  const supabase = await createClient();
  const { boardItemId, targetAdminBoardId } = (await request.json()) as MoveAdminBoardItemRequest;

  // Validate input
  if (!boardItemId || typeof boardItemId !== "string") {
    return new Response("Invalid board item ID", { status: 400 });
  }
  if (!targetAdminBoardId || typeof targetAdminBoardId !== "string") {
    return new Response("Invalid target AdminBoard ID", { status: 400 });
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

    // Check if the target AdminBoard exists
    const targetAdminBoard = await db.adminBoard.findUnique({
      where: { id: targetAdminBoardId },
    });

    if (!targetAdminBoard) {
      return new Response("Target AdminBoard not found", { status: 404 });
    }

    // Check if the BoardItem already exists in the target AdminBoard (to avoid duplicates)
    const existingBoardItem = await db.boardItem.findFirst({
      where: {
        adminBoardId: targetAdminBoardId,
        contentId: boardItem.contentId,
      },
    });

    if (existingBoardItem) {
      return new Response("Content already exists in the target AdminBoard", { status: 409 });
    }

    // Update the BoardItem to move it to the target AdminBoard
    const updatedBoardItem = await db.boardItem.update({
      where: { id: boardItemId },
      data: {
        adminBoardId: targetAdminBoardId,
        boardId: null, // Clear boardId to ensure no regular Board link
        addedAt: new Date(), // Optionally update the addedAt timestamp
      },
    });

    return NextResponse.json(updatedBoardItem);
  } catch (error) {
    console.error("Error moving AdminBoardItem:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
