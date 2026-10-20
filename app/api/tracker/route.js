import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const trackerNumber = searchParams.get("trackerNumber") || "";

  if (!trackerNumber.trim()) {
    return NextResponse.json(
      { error: "Tracker number is required." },
      { status: 400 }
    );
  }

  const appsScriptUrl = process.env.APPS_SCRIPT_URL || process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;

  if (!appsScriptUrl) {
    return NextResponse.json(
      {
        error:
          "APPS_SCRIPT_URL is not configured. Please add it to your .env.local file.",
      },
      { status: 500 }
    );
  }

  try {
    const url = new URL(appsScriptUrl);
    url.searchParams.set("trackerNumber", trackerNumber.trim());

    const response = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Apps Script responded with status ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Tracker API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch tracker data from backend." },
      { status: 502 }
    );
  }
}
