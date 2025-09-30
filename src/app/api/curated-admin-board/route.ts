import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

// GET: Fetch all public admin boards or board items for a specific public admin board
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const boardId = searchParams.get("boardId");

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error || !data.user.email) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userEmail = data.user.email;

  try {
    // Check if user exists and is not disabled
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

    if (boardId) {
      // Fetch specific public admin board and its board items
      if (typeof boardId !== "string") {
        return new Response("Invalid board ID", { status: 400 });
      }

      // Verify the admin board exists and is public
      const adminBoard = await db.adminBoard.findFirst({
        where: {
          id: boardId,
          visibility: "PUBLIC",
        },
      });

      if (!adminBoard) {
        return new Response("Admin board not found or not public", {
          status: 404,
        });
      }

      // Fetch board items for the admin board
      const boardItems = await db.boardItem.findMany({
        where: {
          adminBoardId: boardId,
        },
        orderBy: {
          addedAt: "desc",
        },
      });

      // Fetch content data for all contentIds from boardItems
      const contentIds = boardItems.map((item) => item.contentId);
      const contents = await db.content.findMany({
        where: {
          id: { in: contentIds },
        },
      });

      // Combine boardItems with their corresponding content
      const response = boardItems.map((item) => ({
        ...item,
        content: contents.find((content) => content.id === item.contentId),
      }));

      return NextResponse.json(response);
    } else {
      // Fetch all public admin boards
      const adminBoards = await db.adminBoard.findMany({
        where: {
          visibility: "PUBLIC",
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return NextResponse.json(adminBoards);
    }
  } catch (error) {
    console.error("Error fetching admin boards or board items:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
