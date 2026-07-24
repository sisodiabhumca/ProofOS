import { currentUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { createRun, listRuns } from "@/lib/repository";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createRunSchema } from "@/lib/schemas";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    return NextResponse.json({ runs: await listRuns(await currentUser()) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await currentUser();
    enforceRateLimit(owner, "create-run", 30);
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > 120_000) {
      return NextResponse.json({ error: { code: "payload_too_large", message: "Payload exceeds 120KB." } }, { status: 413 });
    }
    const input = createRunSchema.parse(await request.json());
    return NextResponse.json({ run: await createRun(owner, input) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
