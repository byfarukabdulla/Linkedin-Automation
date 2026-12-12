import { getArticles } from "../lib/tavily";
import { chooseBestArticle, generateLinkedInPost } from "../lib/claude";
import { publishPost } from "../lib/linkedin";
import { loadLocalEnv } from "../lib/utils";
import fs from "fs";
import path from "path";

type HistoryEntry = {
  url: string;
  content?: string;
  timestamp: number;
};

type ChooserResult = {
  best_article_index: number;
  summary?: string;
  why_it_matters?: string;
  viral_score?: number;
};

function parseChooserJson(raw: string): ChooserResult {
  try {
    return JSON.parse(raw) as ChooserResult;
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as ChooserResult;
      } catch {
        // Fall through to error
      }
    }
    throw new Error("Claude Chooser failed to return valid JSON");
  }
}

function readHistory(historyPath: string): HistoryEntry[] {
  if (!fs.existsSync(historyPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(historyPath, "utf-8"));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item: unknown): HistoryEntry | null => {
        if (typeof item === "string") {
          return { url: item, timestamp: Date.now() };
        }
        if (item && typeof item === "object" && typeof (item as HistoryEntry).url === "string") {
          const entry = item as HistoryEntry;
          return {
            url: entry.url,
            content: entry.content,
            timestamp: typeof entry.timestamp === "number" ? entry.timestamp : Date.now(),
          };
        }
        return null;
      })
      .filter((entry): entry is HistoryEntry => entry !== null);
  } catch {
    return [];
  }
}

async function run() {
  loadLocalEnv();

  const log = (msg: string) => {
    console.log(`[${new Date().toISOString()}] ${msg}`);
  };

  try {
    log(`Fetching articles via Tavily (Query: "${process.env.SEARCH_QUERY || ""}")...`);
    const articles = await getArticles();
    log(`Fetched ${articles.length} articles.`);

    const historyPath = path.join(process.cwd(), "data", "history.json");
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    let history = readHistory(historyPath).filter((item) => Date.now() - item.timestamp < ONE_DAY_MS);

    if (history.length === 0 && fs.existsSync(historyPath)) {
      fs.unlinkSync(historyPath);
      log("Deleted old history.json completely to prevent project size from growing.");
    }

    const historyUrls = new Set(history.map((h) => h.url));
    const newArticles = articles.filter((a) => !historyUrls.has(a.url));
    log(`Filtered out ${articles.length - newArticles.length} previously posted articles. ${newArticles.length} new articles remaining.`);

    if (newArticles.length === 0) {
      log("No new articles to post right now.");
      process.exit(0);
    }

    log("Evaluating all articles via Claude (Chooser) to find the single best story...");

    const result = await chooseBestArticle(newArticles);
    const parsed = parseChooserJson(result);

    if (
      !Number.isInteger(parsed.best_article_index) ||
      parsed.best_article_index < 0 ||
      parsed.best_article_index >= newArticles.length
    ) {
      throw new Error("Claude Chooser returned an invalid article index");
    }

    const bestArticle = newArticles[parsed.best_article_index];
    const enhancedContext = `Summary: ${parsed.summary ?? ""}\nWhy it matters: ${parsed.why_it_matters ?? ""}`;

    log(`Selected article: "${bestArticle.title}" with score ${parsed.viral_score ?? "N/A"}`);

    log("Generating LinkedIn post via Claude (Writer)...");
    const postContent = await generateLinkedInPost(bestArticle, enhancedContext);
    if (!postContent.trim()) {
      throw new Error("Claude Writer returned empty post content");
    }
    log("Post content generated.");

    log("Publishing to LinkedIn...");
    const postId = await publishPost(postContent);

    log(`Successfully published to LinkedIn! Post ID: ${postId}`);

    if (!fs.existsSync(path.dirname(historyPath))) {
      fs.mkdirSync(path.dirname(historyPath), { recursive: true });
    }
    history.push({ url: bestArticle.url, content: postContent, timestamp: Date.now() });
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
    log("Saved article URL, post content, and timestamp to history.json to prevent duplicate posts within 24 hours.");
  } catch (error) {
    log(`Error: ${(error as Error).message}`);
    process.exit(1);
  }
}

run();
