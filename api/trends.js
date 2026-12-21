module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const geo = String(req.query.geo || "IN").toUpperCase();
    const hours = Number(req.query.hours || 4);
    const limit = Number(req.query.limit || 100);
    const sourceUrl = `https://trends.google.com/trending?geo=${encodeURIComponent(geo)}&hl=en&hours=${encodeURIComponent(hours)}`;

    const response = await fetch(sourceUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!response.ok) {
      throw new Error(`Google Trends returned HTTP ${response.status}`);
    }

    const html = await response.text();
    const match = html.match(
      /AF_initDataCallback\(\{key:\s*'ds:0'.*?data:(.*?),\s*sideChannel:/s
    );
    if (!match) {
      throw new Error("Could not find ds:0 trends payload in Google Trends HTML");
    }

    const parsed = JSON.parse(match[1]);
    const rows = Array.isArray(parsed) && Array.isArray(parsed[1]) ? parsed[1] : [];

    const items = rows
      .map((row) => {
        const query = row?.[0] || "";
        const startTs = Array.isArray(row?.[3]) ? row[3][0] : null;
        const endTs = Array.isArray(row?.[4]) ? row[4][0] : null;
        const volume = Number(row?.[6] || 0);
        const catIds = Array.isArray(row?.[10]) ? row[10] : [];

        return {
          query,
          normalized_query: row?.[12] || query,
          search_volume: volume,
          search_volume_label: `${volume}+`,
          increase_percentage: Number(row?.[8] || 0),
          started_at: startTs ? new Date(startTs * 1000).toISOString() : new Date().toISOString(),
          ended_at: endTs ? new Date(endTs * 1000).toISOString() : null,
          active: !endTs,
          trend_breakdown: Array.isArray(row?.[9]) ? row[9] : [query],
          categories: catIds.map((id) => ({ id, name: String(id) })),
          source: "google_trending_now",
        };
      })
      .filter((it) => it.query)
      .sort((a, b) => b.search_volume - a.search_volume)
      .slice(0, limit);

    return res.status(200).json({
      observed_at: new Date().toISOString(),
      geo,
      hours,
      category: "all",
      status: "all",
      sort: "volume",
      source: "google_trending_now",
      fetch_status: "success",
      source_url: sourceUrl,
      error: null,
      items,
    });
  } catch (error) {
    console.error("Google Trends API Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
