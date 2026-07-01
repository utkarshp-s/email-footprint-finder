import axios from "axios";
import type { GitHubProfile } from "@/types/report";

interface GitHubSearchResponse {
  total_count: number;
  items: Array<{
    login: string;
    html_url: string;
  }>;
}

interface GitHubUserResponse {
  login: string;
  name?: string | null;
  avatar_url?: string;
  bio?: string | null;
  company?: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  html_url: string;
}

function githubHeaders() {
  return {
    Accept: "application/vnd.github+json",
    "User-Agent": "email-footprint-finder",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(process.env.GITHUB_TOKEN
      ? {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`
        }
      : {})
  };
}

export async function findGitHubProfile(email: string): Promise<GitHubProfile> {
  try {
    const search = await axios.get<GitHubSearchResponse>("https://api.github.com/search/users", {
      params: {
        q: `${email} in:email`,
        per_page: 1
      },
      headers: githubHeaders(),
      timeout: 7000,
      validateStatus: (status) => status < 500
    });

    if (search.status >= 400) {
      return {
        state: "unavailable",
        error: "GitHub API rate limit or search access prevented the lookup."
      };
    }

    const candidate = search.data.items[0];

    if (!candidate || search.data.total_count === 0) {
      return {
        state: "not_found"
      };
    }

    const user = await axios.get<GitHubUserResponse>(
      `https://api.github.com/users/${encodeURIComponent(candidate.login)}`,
      {
        headers: githubHeaders(),
        timeout: 7000,
        validateStatus: (status) => status < 500
      }
    );

    if (user.status >= 400) {
      return {
        state: "unavailable",
        error: "GitHub profile details were not available."
      };
    }

    return {
      state: "found",
      username: user.data.login,
      name: user.data.name ?? undefined,
      avatarUrl: user.data.avatar_url,
      bio: user.data.bio ?? undefined,
      company: user.data.company ?? undefined,
      publicRepos: user.data.public_repos,
      followers: user.data.followers,
      following: user.data.following,
      createdAt: user.data.created_at,
      profileUrl: user.data.html_url
    };
  } catch (error) {
    return {
      state: "unavailable",
      error: error instanceof Error ? error.message : "GitHub service unavailable."
    };
  }
}
