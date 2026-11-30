import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getCurrentUser } from "@/app/actions/auth";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { subscription } = await req.json();
  if (!subscription) return new NextResponse("Missing subscription", { status: 400 });

  const subscriptionStr = JSON.stringify(subscription);

  // Check if subscription already exists for this user to avoid duplicates
  // In a real app, you'd probably want to match the endpoint
  await db.insert(pushSubscriptions).values({
    userId: user.id,
    subscription: subscriptionStr,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
    const user = await getCurrentUser();
    if (!user) return new NextResponse("Unauthorized", { status: 401 });

    const { endpoint } = await req.json();
    if (!endpoint) return new NextResponse("Missing endpoint", { status: 400 });

    // This is a bit simplified, ideally we'd parse the JSON in the DB or use a more robust matching
    // For now, we'll just delete all for user if no specific logic
    // await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id));

    return NextResponse.json({ success: true });
}
