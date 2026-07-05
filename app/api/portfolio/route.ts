import { NextResponse } from "next/server";
import { holdings } from "@/lib/holdings";
import { getMarketQuotes } from "@/lib/market-data";
import { buildPortfolio } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const quotes = await getMarketQuotes(holdings);
    const portfolio = buildPortfolio(holdings, quotes);

    return NextResponse.json(portfolio, {
      headers: {
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: "Unable to refresh portfolio data",
        detail: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
