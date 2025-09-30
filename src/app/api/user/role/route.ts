import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";

export async function GET() {
  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const user = await db.user.findUnique({
      where: {
        email: userData.user.email,
      },
      select: {
        role: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ role: user.role }, { status: 200 });
  } catch (error) {
    console.error("Error fetching user role:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 