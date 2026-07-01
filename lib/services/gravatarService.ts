import axios from "axios";
import type { GravatarProfile } from "@/types/report";
import { hashEmailSHA256 } from "@/lib/services/emailService";

interface GravatarV3Profile {
  display_name?: string;
  profile_url?: string;
  avatar_url?: string;
  description?: string;
  verified_accounts?: Array<{ service_label?: string; url?: string }>;
}

interface LegacyGravatarProfile {
  entry?: Array<{
    displayName?: string;
    profileUrl?: string;
    thumbnailUrl?: string;
    aboutMe?: string;
  }>;
}

function isLegacyProfile(
  data: GravatarV3Profile | LegacyGravatarProfile
): data is LegacyGravatarProfile {
  return Array.isArray((data as LegacyGravatarProfile).entry);
}

function mapProfileData(data: GravatarV3Profile | LegacyGravatarProfile) {
  if (isLegacyProfile(data)) {
    const entry = data.entry?.[0];
    return {
      displayName: entry?.displayName,
      profileUrl: entry?.profileUrl,
      avatarUrl: entry?.thumbnailUrl,
      bio: entry?.aboutMe
    };
  }

  return {
    displayName: data.display_name,
    profileUrl: data.profile_url,
    avatarUrl: data.avatar_url,
    bio: data.description
  };
}

async function findPublicProfile(hash: string) {
  const candidates = [
    `https://api.gravatar.com/v3/profiles/${hash}`,
    `https://www.gravatar.com/${hash}.json`
  ];

  for (const url of candidates) {
    try {
      const response = await axios.get<GravatarV3Profile | LegacyGravatarProfile>(url, {
        timeout: 5000,
        validateStatus: (status) => status < 500
      });

      if (response.status < 400) {
        return mapProfileData(response.data);
      }
    } catch {
      continue;
    }
  }

  return null;
}

async function avatarExists(url: string): Promise<boolean> {
  try {
    const response = await axios.head(url, {
      timeout: 5000,
      validateStatus: () => true
    });

    return response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
}

export async function getGravatarProfile(email: string): Promise<GravatarProfile> {
  const hash = hashEmailSHA256(email);
  const avatarUrl = `https://www.gravatar.com/avatar/${hash}?d=404&s=256`;

  try {
    const [hasAvatar, profile] = await Promise.all([avatarExists(avatarUrl), findPublicProfile(hash)]);

    if (!hasAvatar && !profile) {
      return {
        state: "not_found",
        hash
      };
    }

    return {
      state: "found",
      hash,
      avatarUrl: profile?.avatarUrl ?? (hasAvatar ? avatarUrl : undefined),
      profileUrl: profile?.profileUrl,
      displayName: profile?.displayName,
      bio: profile?.bio
    };
  } catch (error) {
    return {
      state: "unavailable",
      hash,
      error: error instanceof Error ? error.message : "Gravatar service unavailable."
    };
  }
}
