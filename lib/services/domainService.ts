import dns from "node:dns/promises";
import axios from "axios";
import type { DomainInfo, HttpsStatus, MxRecord, RdapSummary } from "@/types/report";

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, unknown[]];
  entities?: RdapEntity[];
}

interface RdapResponse {
  ldhName?: string;
  handle?: string;
  status?: string[];
  events?: RdapEvent[];
  entities?: RdapEntity[];
}

function extractVcardValue(entity: RdapEntity | undefined, names: string[]): string | undefined {
  const entries = entity?.vcardArray?.[1];

  if (!Array.isArray(entries)) {
    return undefined;
  }

  for (const entry of entries) {
    if (!Array.isArray(entry) || entry.length < 4) {
      continue;
    }

    const [name, , , value] = entry;

    if (typeof name === "string" && names.includes(name) && typeof value === "string") {
      return value;
    }
  }

  return undefined;
}

function findEntityByRole(entities: RdapEntity[] | undefined, role: string): RdapEntity | undefined {
  if (!entities) {
    return undefined;
  }

  for (const entity of entities) {
    if (entity.roles?.includes(role)) {
      return entity;
    }

    const child = findEntityByRole(entity.entities, role);

    if (child) {
      return child;
    }
  }

  return undefined;
}

function findEventDate(events: RdapEvent[] | undefined, keywords: string[]): string | undefined {
  const event = events?.find((item) => {
    const action = item.eventAction?.toLowerCase() ?? "";
    return keywords.some((keyword) => action.includes(keyword));
  });

  return event?.eventDate;
}

async function getMxRecords(domain: string): Promise<MxRecord[]> {
  try {
    const records = await dns.resolveMx(domain);
    return records
      .map((record) => ({
        exchange: record.exchange,
        priority: record.priority
      }))
      .sort((a, b) => a.priority - b.priority);
  } catch {
    return [];
  }
}

async function checkHttps(domain: string): Promise<HttpsStatus> {
  const website = `https://${domain}`;

  try {
    const response = await axios.head(website, {
      timeout: 5000,
      maxRedirects: 4,
      validateStatus: (status) => status < 500
    });

    return {
      reachable: response.status < 500,
      statusCode: response.status,
      finalUrl: response.request?.res?.responseUrl ?? website
    };
  } catch (headError) {
    try {
      const response = await axios.get(website, {
        timeout: 5000,
        maxRedirects: 4,
        validateStatus: (status) => status < 500,
        headers: {
          Range: "bytes=0-256"
        }
      });

      return {
        reachable: response.status < 500,
        statusCode: response.status,
        finalUrl: response.request?.res?.responseUrl ?? website
      };
    } catch {
      const message =
        headError instanceof Error ? headError.message : "Website did not respond over HTTPS.";
      return {
        reachable: false,
        message
      };
    }
  }
}

async function getRdapSummary(domain: string): Promise<RdapSummary | undefined> {
  try {
    const sourceUrl = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
    const response = await axios.get<RdapResponse>(sourceUrl, {
      timeout: 7000,
      validateStatus: (status) => status < 500
    });

    if (response.status >= 400) {
      return undefined;
    }

    const data = response.data;
    const registrar = findEntityByRole(data.entities, "registrar");
    const registrant = findEntityByRole(data.entities, "registrant");
    const organization =
      extractVcardValue(registrant, ["org", "fn"]) ?? extractVcardValue(registrar, ["org", "fn"]);

    return {
      domainName: data.ldhName ?? domain,
      registrar: extractVcardValue(registrar, ["fn", "org"]),
      organization,
      registrationDate: findEventDate(data.events, ["registration", "registered"]),
      expirationDate: findEventDate(data.events, ["expiration", "expiry"]),
      statuses: data.status ?? [],
      publicSourceUrl: sourceUrl
    };
  } catch {
    return undefined;
  }
}

export async function getDomainInfo(domain: string): Promise<DomainInfo> {
  const website = `https://${domain}`;

  try {
    const [https, mxRecords, rdap] = await Promise.all([
      checkHttps(domain),
      getMxRecords(domain),
      getRdapSummary(domain)
    ]);

    const found = https.reachable || mxRecords.length > 0 || Boolean(rdap);

    return {
      domainName: domain,
      website,
      https,
      mxRecords,
      rdap,
      organization: rdap?.organization,
      state: found ? "found" : "not_found"
    };
  } catch (error) {
    return {
      domainName: domain,
      website,
      https: {
        reachable: false,
        message: "Domain information could not be retrieved."
      },
      mxRecords: [],
      state: "unavailable",
      error: error instanceof Error ? error.message : "Domain service unavailable."
    };
  }
}
