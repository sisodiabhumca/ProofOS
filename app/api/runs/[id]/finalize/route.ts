import { currentUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { finalizeRun } from "@/lib/repository";
import { enforceRateLimit } from "@/lib/rate-limit";
import { finalizeRunSchema } from "@/lib/schemas";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const input = finalizeRunSchema.parse(await request.json());
    const owner = await currentUser();
    enforceRateLimit(owner, "finalize-run", 30);
    const run = await finalizeRun(owner, z.uuid().parse(id), input.finalOutput, input.claims);
    return NextResponse.json({ run });
  } catch (error) {
    return apiError(error);
  }
}
