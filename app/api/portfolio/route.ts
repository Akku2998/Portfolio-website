import { NextRequest, NextResponse } from "next/server";
import { holdings } from "@/lib/holdings";
import { getMarketQuotes } from "@/lib/market-data";
import { buildPortfolio } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Check for forceFresh query parameter to bypass cache
    const forceFresh =
      request.nextUrl.searchParams.get("forceFresh") === "true";
    const quotes = await getMarketQuotes(holdings, forceFresh);
    const portfolio = buildPortfolio(holdings, quotes);

    return NextResponse.json(portfolio, {
      headers: {
        "Cache-Control":
          "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: "Unable to refresh portfolio data",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
