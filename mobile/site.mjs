/** The site the app opens. Set TRAVVY_URL to your own https address before a store build. */
export const siteUrl = (process.env.TRAVVY_URL || "https://travvy-test-zy82.onrender.com").replace(/\/+$/, "");
if (!/^https:\/\/[^/\s"'<>]+$/.test(siteUrl)) throw new Error(`TRAVVY_URL must be an https address without a path, got: ${siteUrl}`);
