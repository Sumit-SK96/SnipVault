import { NextResponse } from "next/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

// GET: Fetch public board data by ID for sharing
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const boardId = searchParams.get("boardId");

  console.log("boardId", boardId);

  if (!boardId) {
    return NextResponse.json(
      { error: "Board ID is required" },
      { status: 400 }
    );
  }

  try {
    // First check if the board exists and is PUBLIC
    const board = await db.board.findUnique({
      where: {
        id: boardId,
      },
    });

    if (!board) {
      return NextResponse.json(
        { error: "Board not found" },
        { status: 404 }
      );
    }

    // Only allow PUBLIC boards to be shared
    if (board.visibility !== "PUBLIC") {
      return NextResponse.json(
        { error: "This board is not available for public viewing" },
        { status: 403 }
      );
    }

    // Fetch all board items for the board
    const boardItems = await db.boardItem.findMany({
      where: {
        boardId: boardId,
      },
      orderBy: {
        addedAt: "desc",
      },
    });

    if (boardItems.length === 0) {
      return NextResponse.json({
        board,
        items: [],
      });
    }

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

    return NextResponse.json({
      board,
      items: response,
    });
  } catch (error) {
    console.error("Error fetching shared board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 