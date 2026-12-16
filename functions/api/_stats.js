// Reader stats shared by three blogs: The Bookish Girl Blog (tbg), Half Decent Man (hdm) and Mangasekai (ms).
// The other two sites have no database of their own, so their pages send events here. Data lives in the D1 database bound as DB.
export const SITES = {
  tbg: { name: "The Bookish Girl Blog", origins: ["https://blog.thebookishgirl.in"] },
  hdm: { name: "Half Decent Man", origins: ["https://halfdecentman.com", "https://www.halfdecentman.com"] },
  ms: { name: "Mangasekai", origins: ["https://mangasekai.blog", "https://www.mangasekai.blog"] },
};
export async function ensureStats(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, day TEXT NOT NULL, t TEXT NOT NULL, p TEXT NOT NULL,
      ti TEXT, s TEXT, d TEXT, c TEXT, h TEXT, x TEXT, w TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS events_site_day ON events(site, day)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS glance (site TEXT PRIMARY KEY, updated TEXT NOT NULL, data TEXT NOT NULL)`),
  ]);
}
