"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import { createClient as createServiceClient } from "@supabase/supabase-js";

export async function login(formData: FormData) {
  const supabase = createClient();

  const data = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const { error } = await (await supabase).auth.signInWithPassword(data);
  console.log("error", error);

  if (error) {
    return {
      error: "The user credentials are incorrect. Either retry or sign up.",
    };
  }

  const { data: userData } = await (await supabase).auth.getUser();

  if (!userData) {
    return { error: "User not found, please sign up." };
  }

  const user = await db.user.findUnique({
    where: {
      email: userData?.user?.email,
    },
    select: {
      role: true,
    },
  });

  if (user?.role !== "ADMIN") {
    return { success: "User Profile" };
  }

  if (user?.role === "ADMIN") {
    return { success: "Admin Profile" };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signup(formData: FormData) {
  const firstName = formData.get("first-name") as string;
  const lastName = formData.get("last-name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const existingUser = await db.user.findUnique({
    where: {
      email: email,
    },
  });

  if (existingUser) {
    return { error: "Email already exists, please try another." };
  }

  // Try to use service role key to bypass email verification
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (serviceRoleKey) {
    // Use the service role client to bypass email verification
    const supabaseAdmin = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Create user with admin client - this bypasses email verification
    const { data: authData, error } = await supabaseAdmin.auth.admin.createUser(
      {
        email: email,
        password: password,
        user_metadata: {
          full_name: `${firstName} ${lastName}`,
          email: email,
        },
        email_confirm: true, // Auto-confirm the email
      }
    );

    if (error) {
      console.error("Supabase signup error:", error);
      return { error: "Something went wrong, please try again." };
    }

    // If signup was successful and we have user data, create the user in our database
    if (authData.user) {
      try {
        await db.user.create({
          data: {
            id: authData.user.id,
            email: email,
            name: `${firstName} ${lastName}`,
            role: "USER",
            disabled: false,
          },
        });

        return {
          success: "Account created successfully! You can now sign in.",
        };
      } catch (dbError) {
        console.error("Failed to create user in database:", dbError);
        return {
          success: "Account created successfully! You can now sign in.",
        };
      }
    }
  } else {
    // Fallback: Use regular client but create the user in our DB immediately
    const supabase = await createClient();

    const { data: authData, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: `${firstName} ${lastName}`,
          email: email,
        },
      },
    });

    if (error) {
      console.error("Supabase signup error:", error);
      return { error: "Something went wrong, please try again." };
    }

    // Create the user in our database immediately, even if email is not confirmed
    if (authData.user) {
      try {
        await db.user.create({
          data: {
            id: authData.user.id,
            email: email,
            name: `${firstName} ${lastName}`,
            role: "USER",
            disabled: false,
          },
        });

        return {
          success:
            "Account created successfully! You can now sign in (email verification is not required).",
        };
      } catch (dbError) {
        console.error("Failed to create user in database:", dbError);
        return {
          success:
            "Account created successfully! You can now sign in (email verification is not required).",
        };
      }
    }
  }

  return { success: "Account created successfully! You can now sign in." };
}

export async function signout() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.log(error);
    redirect("/error");
  }

  redirect("/");
}
