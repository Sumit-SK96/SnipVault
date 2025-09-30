import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import {
  Platform,
  type AddContentRequest,
  type RemoveContentRequest,
} from "@/types";
import { scraper } from "@/lib/scraper-actions";
export const dynamic = "force-dynamic";

// GET: Fetch all board items for a specific board
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const boardId = searchParams.get("boardId");
  if (!boardId || typeof boardId !== "string") {
    return new Response("Invalid board ID", { status: 400 });
  }
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error || !data.user.email) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userId = data.user.id;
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
    // Verify board exists and belongs to the user (through folder)
    const board = await db.board.findFirst({
      where: {
        id: boardId,
        folder: { userId },
      },
    });
    if (!board) {
      return new Response("Board not found or unauthorized", { status: 404 });
    }

    // Fetch all board items for the board
    const boardItems = await db.boardItem.findMany({
      where: {
        boardId,
      },
      select: {
        id: true,
        boardId: true,
        contentId: true,
        addedAt: true,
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
      select: {
        id: true,
        url: true,
        type: true,
        thumbnail: true,
        platform: true,
        caption: true,
        likes: true,
        comments: true,
        createdAt: true,
      },
    });

    // Combine boardItems with their corresponding content
    const response = boardItems.map((item) => ({
      ...item,
      content: contents.find((content) => content.id === item.contentId),
    }));

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error fetching board items:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

// POST: Add content to a board (creates Content and BoardItem entries)
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    boardId,
    url,
    type,
    thumbnail,
    platform,
    caption,
    likes,
    comments,
    createdAt,
    userId,
  } = (await request.json()) as AddContentRequest;

  // Validate input
  if (!boardId || typeof boardId !== "string") {
    return new Response("Invalid board ID", { status: 400 });
  }
  if (!url || typeof url !== "string" || url.trim().length === 0) {
    return new Response("Invalid content URL", { status: 400 });
  }
  if (!type || (type !== "IMAGE" && type !== "VIDEO")) {
    return new Response("Invalid content type", { status: 400 });
  }
  if (
    !thumbnail ||
    typeof thumbnail !== "string" ||
    thumbnail.trim().length === 0
  ) {
    return new Response("Invalid thumbnail URL", { status: 400 });
  }
  if (!platform || (platform !== "instagram" && platform !== "tiktok")) {
    return new Response("Invalid platform", { status: 400 });
  }

  // Authenticate user

  try {
    // Check if user exists in the database
    const user = await db.user.findUnique({
      where: {
        id: userId,
      },

    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }

    // if (user.disabled) {
    //   return new Response("Account is disabled", { status: 403 });
    // }

    // Verify board exists and belongs to the user (through folder)
    const board = await db.board.findFirst({
      where: {
        id: boardId,
        folder: { userId },
      },
      include: { folder: true },
    });
    if (!board) {
      return new Response("Board not found or unauthorized", { status: 404 });
    }
    const normalizedUrl = url.trim();
    // Check if content already exists (based on URL)
    let content = await db.content.findUnique({
      where: { url: normalizedUrl },
    });

    // For TikTok content, fetch additional details if not provided
    let contentCaption = caption;
    let contentLikes = likes;
    let contentComments = comments;
    const contentCreatedAt = createdAt;

    // If platform is TikTok and we don't have all the details, fetch them
    if (
      platform === "tiktok" &&
      (!contentCaption ||
        contentLikes === undefined ||
        contentComments === undefined)
    ) {
      try {
        const tikTokScraper = new scraper(Platform.TIKTOK);

        // Fetch TikTok video details
        const videoDetails =
          await tikTokScraper.fetchTiktokProfileDetails(normalizedUrl);

        if (videoDetails) {
          contentCaption = contentCaption ?? videoDetails.description;
          contentLikes = contentLikes ?? videoDetails.likes;
          contentComments = contentComments ?? videoDetails.comments;
        }
      } catch (scrapingError) {
        console.error("Error fetching TikTok content details:", scrapingError);
      }
    }

    // If content doesn't exist, create it
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    if (!content) {
      content = await db.content.create({
        data: {
          id: crypto.randomUUID(),
          url: normalizedUrl,
          type,
          thumbnail: thumbnail.trim(),
          platform,
          caption: contentCaption?.trim(),
          likes: contentLikes || 0,
          comments: contentComments || 0,
          createdAt: contentCreatedAt ? String(contentCreatedAt) : "",
        },
      });
    }

    // Check if content is already added to the board
    const existingBoardItem = await db.boardItem.findUnique({
      where: {
        boardId_contentId: { boardId, contentId: content.id },
      },
    });
    if (existingBoardItem) {
      return new Response("Content already added to this board", {
        status: 409,
      });
    }

    // Create BoardItem to link content to the board
    const boardItem = await db.boardItem.create({
      data: {
        id: crypto.randomUUID(),
        boardId,
        contentId: content.id,
        addedAt: new Date(),
      },
    });

    return NextResponse.json({
      content,
      boardItem,
    });
  } catch (error) {
    console.error("Error adding content to board:", error);
    return new Response("Internal server error", { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { boardId, contentId } = (await request.json()) as RemoveContentRequest;

  // Validate input
  if (!boardId || typeof boardId !== "string") {
    return new Response("Invalid board ID", { status: 400 });
  }
  if (!contentId || typeof contentId !== "string") {
    return new Response("Invalid content ID", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error || !data.user.email) {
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

    // Verify board exists and belongs to the user (through folder)
    const board = await db.board.findFirst({
      where: { id: boardId, folder: { userId } },
    });
    if (!board) {
      return new Response("Board not found or unauthorized", { status: 404 });
    }

    // Verify BoardItem exists
    const boardItem = await db.boardItem.findUnique({
      where: {
        boardId_contentId: { boardId, contentId },
      },
    });
    if (!boardItem) {
      return new Response("Content not found in this board", { status: 404 });
    }

    await db.$transaction(
      async (tx) => {
        // Delete the BoardItem
        await tx.boardItem.delete({
          where: {
            boardId_contentId: { boardId, contentId },
          },
        });

        // Count remaining references to the content
        const remainingReferences = await tx.boardItem.count({
          where: {
            contentId,
          },
        });

        // Delete content if no references remain (orphaned)
        if (remainingReferences === 0) {
          await tx.content.delete({
            where: { id: contentId },
          });
        }
      },
      { timeout: 10000 }
    );

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error removing content from board:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
