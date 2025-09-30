import { NextResponse } from "next/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

// GET: Fetch public post data by ID for sharing
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const postId = searchParams.get("postId");

  if (!postId) {
    return NextResponse.json(
      { error: "Post ID is required" },
      { status: 400 }
    );
  }

  try {
    // Find the BoardItem (post) by ID
    const boardItem = await db.boardItem.findUnique({
      where: {
        id: postId,
      },
      select: {
        id: true,
        contentId: true,
        adminBoardId: true,
        addedAt: true,
      },
    });

    if (!boardItem) {
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    // Fetch the board to check if it's public
    const board = await db.adminBoard.findUnique({
      where: {
        //@ts-ignore
        id: boardItem.adminBoardId,
      },
      select: {
        id: true,
        name: true,
        visibility: true,
      },
    });

    if (!board) {
      return NextResponse.json(
        { error: "Board not found" },
        { status: 404 }
      );
    }

    // Only allow posts from PUBLIC boards to be shared
    if (board.visibility !== "PUBLIC") {
      return NextResponse.json(
        { error: "This post is not available for public viewing" },
        { status: 403 }
      );
    }

    // Fetch the content data for the post
    const content = await db.content.findUnique({
      where: {
        id: boardItem.contentId,
      },
      select: {
        id: true,
        url: true,
        type: true,
        thumbnail: true,
        platform: true,
      },
    });

    if (!content) {
      return NextResponse.json(
        { error: "Content not found" },
        { status: 404 }
      );
    }

    // Attempt to fetch additional metadata if available
    let profileData = null;
    try {
      // This is a placeholder - in a real implementation, you would
      // extract the username from the content URL and fetch profile data
      const urlParts = content.url.split('/');
      const username = urlParts.length > 3 ? urlParts[3] : undefined;
      
      if (username) {
        const profile = await db.profile.findFirst({
          where: {
            username,
            platform: content.platform,
          },
        });
        
        if (profile) {
          profileData = profile;
        }
      }
    } catch (profileError) {
      console.error("Error fetching profile data:", profileError);
      // Non-critical error, we'll continue without profile data
    }

    return NextResponse.json({
      post: {
        id: boardItem.id,
        addedAt: boardItem.addedAt,
        boardId: board.id,
        boardName: board.name,
        content,
        profile: profileData,
      },
    });
  } catch (error) {
    console.error("Error fetching shared post:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 