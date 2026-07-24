import { NextRequest, NextResponse } from "next/server";
import { isOrganizationEmail } from "@/lib/identity";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/health") return NextResponse.next();
  const identity = request.headers.get("x-forwarded-user");
  if (!identity || !isOrganizationEmail(identity)) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Valid organization identity required." } },
        { status: 401 }
      );
    }
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
