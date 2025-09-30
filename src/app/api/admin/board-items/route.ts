import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import {
  Platform,
  type AdminAddContentRequest,
  type AdminRemoveContentRequest,
} from "@/types";
import { scraper } from "@/lib/scraper-actions";

export const dynamic = "force-dynamic";

// GET: Fetch all board items for a specific admin board
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const adminBoardId = searchParams.get("adminBoardId");

  // Validate input
  if (!adminBoardId || typeof adminBoardId !== "string") {
    return new Response("Invalid admin board ID", { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const user = await db.user.findUnique({
      where: {
        email: data.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Verify admin board exists
    const adminBoard = await db.adminBoard.findUnique({
      where: { id: adminBoardId },
    });
    if (!adminBoard) {
      return NextResponse.json(
        { error: "Admin board not found" },
        { status: 404 }
      );
    }

    // Fetch all board items for the admin board
    const boardItems = await db.boardItem.findMany({
      where: {
        adminBoardId,
      },
      select: {
        id: true,
        adminBoardId: true,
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

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error("Error fetching admin board items:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Add content to any admin board
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    adminBoardId,
    url,
    type,
    thumbnail,
    platform,
    caption,
    likes,
    comments,
    createdAt,
  } = (await request.json()) as AdminAddContentRequest;

  // Validate input
  if (!adminBoardId || typeof adminBoardId !== "string") {
    return NextResponse.json(
      { error: "Invalid admin board ID" },
      { status: 400 }
    );
  }
  if (!url || typeof url !== "string" || url.trim().length === 0) {
    return NextResponse.json({ error: "Invalid content URL" }, { status: 400 });
  }
  if (!type || (type !== "IMAGE" && type !== "VIDEO")) {
    return NextResponse.json(
      { error: "Invalid content type" },
      { status: 400 }
    );
  }
  if (
    !thumbnail ||
    typeof thumbnail !== "string" ||
    thumbnail.trim().length === 0
  ) {
    return NextResponse.json(
      { error: "Invalid thumbnail URL" },
      { status: 400 }
    );
  }
  if (!platform || (platform !== "instagram" && platform !== "tiktok")) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Verify user is admin
    const user = await db.user.findUnique({
      where: {
        email: data.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Verify admin board exists
    const adminBoard = await db.adminBoard.findUnique({
      where: { id: adminBoardId },
    });
    if (!adminBoard) {
      return NextResponse.json(
        { error: "Admin board not found" },
        { status: 404 }
      );
    }

    const normalizedUrl = url.trim();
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
        // Continue with available data even if scraping fails
      }
    }

    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    if (!content) {
      content = await db.content.create({
        data: {
          id: crypto.randomUUID(),
          url: normalizedUrl,
          type,
          thumbnail: thumbnail.trim(),
          platform,
          caption: contentCaption,
          likes: contentLikes ?? 0,
          comments: contentComments ?? 0,
          createdAt: contentCreatedAt ? String(contentCreatedAt) : "",
        },
      });
    }

    const existingBoardItem = await db.boardItem.findUnique({
      where: {
        adminBoardId_contentId: { adminBoardId, contentId: content.id },
      },
    });
    if (existingBoardItem) {
      return NextResponse.json(
        { error: "Content already added to this admin board" },
        { status: 409 }
      );
    }

    // Create BoardItem to link content to the admin board
    const boardItem = await db.boardItem.create({
      data: {
        id: crypto.randomUUID(),
        adminBoardId,
        contentId: content.id,
        addedAt: new Date(),
      },
    });

    return NextResponse.json({ content, boardItem }, { status: 201 });
  } catch (error) {
    console.error("Error adding content to admin board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { adminBoardId, contentId } =
    (await request.json()) as AdminRemoveContentRequest;

  // Validate input
  if (!adminBoardId || typeof adminBoardId !== "string") {
    return NextResponse.json(
      { error: "Invalid admin board ID" },
      { status: 400 }
    );
  }
  if (!contentId || typeof contentId !== "string") {
    return NextResponse.json({ error: "Invalid content ID" }, { status: 400 });
  }

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Verify user is admin
    const user = await db.user.findUnique({
      where: {
        email: data.user.email,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Verify admin board exists
    const adminBoard = await db.adminBoard.findUnique({
      where: { id: adminBoardId },
    });
    if (!adminBoard) {
      return NextResponse.json(
        { error: "Admin board not found" },
        { status: 404 }
      );
    }

    // Verify BoardItem exists
    const boardItem = await db.boardItem.findUnique({
      where: {
        adminBoardId_contentId: { adminBoardId, contentId },
      },
    });
    if (!boardItem) {
      return NextResponse.json(
        { error: "Content not found in this admin board" },
        { status: 404 }
      );
    }

    await db.$transaction(
      async (tx) => {
        // Delete the BoardItem
        await tx.boardItem.delete({
          where: {
            adminBoardId_contentId: { adminBoardId, contentId },
          },
        });

        const otherReferences = await tx.boardItem.count({
          where: {
            contentId,
          },
        });

        if (otherReferences === 0) {
          await tx.content.delete({
            where: { id: contentId },
          });
        }
      },
      { timeout: 10000 }
    );

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error removing content from admin board:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
