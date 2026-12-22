import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { authenticated: false, message: "Not authenticated." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { authenticated: true, role: session.role },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { authenticated: false, message: "Unable to verify session." },
      { status: 500 }
    );
  }
}
