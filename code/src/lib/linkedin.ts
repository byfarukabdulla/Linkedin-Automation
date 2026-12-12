import { fetchWithRetry } from "./utils";

function resolveAuthorUrn(): string {
  const explicitUrn = process.env.LINKEDIN_AUTHOR_URN?.trim();
  if (explicitUrn) return explicitUrn;

  const orgId = process.env.LINKEDIN_ORGANIZATION_ID?.trim();
  if (orgId) return `urn:li:organization:${orgId}`;

  const personId = process.env.LINKEDIN_PERSON_ID?.trim();
  if (personId) return `urn:li:person:${personId}`;

  throw new Error(
    "LinkedIn author is not configured. Set LINKEDIN_ORGANIZATION_ID, LINKEDIN_PERSON_ID, or LINKEDIN_AUTHOR_URN."
  );
}

export async function publishPost(postContent: string): Promise<string> {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new Error("LINKEDIN_ACCESS_TOKEN is not set");
  }

  const author = resolveAuthorUrn();

  const publishRes = await fetchWithRetry("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author,
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: {
            text: postContent,
          },
          shareMediaCategory: "NONE",
        },
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
      },
    }),
  });

  if (!publishRes.ok) {
    throw new Error(`LinkedIn Publish error (${publishRes.status}): ${publishRes.statusText} - ${await publishRes.text()}`);
  }

  const restliId = publishRes.headers.get("x-restli-id");
  const rawBody = await publishRes.text();
  if (rawBody) {
    try {
      const publishData = JSON.parse(rawBody);
      if (publishData.id) return publishData.id;
    } catch {
      // Fall back to x-restli-id header if response body is non-JSON
    }
  }

  return restliId || "published";
}
