import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type {
  CreateBoardRequest,
  DeleteBoardRequest,
  UpdateBoardRequest,
} from "@/types";

export const dynamic = "force-dynamic";

// GET: Fetch all boards for a specific folder or all boards for the authenticated user
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  console.log("id is:", id);

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!id) {
    return new Response("ID is required", { status: 400 });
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

    const boards = await db.board.findFirst({
      where: {
        id: id,
      },
    });

    return NextResponse.json(boards);
  } catch (error) {
    console.error("Error fetching boards:", error);
    return new Response("Internal server error", { status: 500 });
  }
}