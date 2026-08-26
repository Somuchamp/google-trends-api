module.exports = async (req, res) => {
  try {
    const { fetchTrendingNow } = await import("google-trends-now");
    // Allow GET requests only
    if (req.method !== "GET") {
      return res.status(405).json({
        success: false,
        error: "Method not allowed"
      });
    }

    // Read parameters from URL
    const geo = req.query.geo || "IN";
    const hours = Number(req.query.hours || 4);
    const limit = Number(req.query.limit || 100);

    // Fetch LIVE Google Trends data
    const result = await fetchTrendingNow({
      geo,
      hours,
      category: "all",
      status: "all",
      sort: "volume",
      limit
    });

    // Return clean JSON
    return res.status(200).json(result);

  } catch (error) {
    console.error("Google Trends API Error:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};