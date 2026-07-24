import { currentUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { createProofPackage } from "@/lib/proof-package";
import { getRun } from "@/lib/repository";
import { z } from "zod";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const run = await getRun(await currentUser(), z.uuid().parse(id));
    if (run.status !== "completed") {
      return Response.json({ error: { code: "run_incomplete", message: "Complete the run before exporting." } }, { status: 409 });
    }
    const proof = createProofPackage(run);
    return new Response(JSON.stringify(proof, null, 2), {
      headers: {
        "Content-Type": "application/vnd.proofos.proof+json",
        "Content-Disposition": `attachment; filename="proof-${run.id}.json"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return apiError(error);
  }
}
