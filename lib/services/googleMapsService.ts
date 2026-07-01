import axios from "axios";
import type {
  DomainInfo,
  GoogleMapsPlace,
  GoogleMapsReview,
  GoogleMapsSummary
} from "@/types/report";

interface LocalizedText {
  text?: string;
  languageCode?: string;
}

interface GoogleReviewResponse {
  name?: string;
  relativePublishTimeDescription?: string;
  rating?: number;
  text?: LocalizedText;
  originalText?: LocalizedText;
  publishTime?: string;
  authorAttribution?: {
    displayName?: string;
    uri?: string;
  };
}

interface GooglePlaceResponse {
  id?: string;
  displayName?: LocalizedText;
  formattedAddress?: string;
  googleMapsUri?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  types?: string[];
  reviews?: GoogleReviewResponse[];
}

interface GoogleTextSearchResponse {
  places?: GooglePlaceResponse[];
}

const consumerEmailDomains = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "icloud.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "pm.me"
]);

function organizationQuery(domain: DomainInfo): string | null {
  if (consumerEmailDomains.has(domain.domainName)) {
    return null;
  }

  const organization = domain.organization?.trim();
  const baseDomain = domain.domainName.split(".")[0];

  if (organization && organization.length >= 3) {
    return `${organization} ${domain.domainName}`;
  }

  return `${baseDomain} ${domain.domainName}`;
}

function mapReview(review: GoogleReviewResponse): GoogleMapsReview {
  return {
    authorName: review.authorAttribution?.displayName,
    authorUri: review.authorAttribution?.uri,
    rating: review.rating,
    text: review.text?.text ?? review.originalText?.text,
    relativePublishTime: review.relativePublishTimeDescription,
    publishTime: review.publishTime
  };
}

function mapPlace(place: GooglePlaceResponse): GoogleMapsPlace | null {
  if (!place.id || !place.displayName?.text) {
    return null;
  }

  return {
    placeId: place.id,
    displayName: place.displayName.text,
    formattedAddress: place.formattedAddress,
    googleMapsUri: place.googleMapsUri,
    websiteUri: place.websiteUri,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    businessStatus: place.businessStatus,
    types: place.types ?? [],
    reviews: place.reviews?.map(mapReview).slice(0, 5) ?? []
  };
}

export async function findGoogleMapsBusiness(domain: DomainInfo): Promise<GoogleMapsSummary> {
  const query = organizationQuery(domain);

  if (!query) {
    return {
      state: "not_found",
      provider: "google_places",
      places: [],
      error: "Google Maps lookup is skipped for consumer email domains such as gmail.com."
    };
  }

  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return {
      state: "unavailable",
      provider: "google_places",
      query,
      places: [],
      error: "GOOGLE_MAPS_API_KEY is not configured."
    };
  }

  try {
    const fieldMask = [
      "places.id",
      "places.displayName",
      "places.formattedAddress",
      "places.googleMapsUri",
      "places.websiteUri",
      "places.rating",
      "places.userRatingCount",
      "places.businessStatus",
      "places.types",
      "places.reviews"
    ].join(",");

    const response = await axios.post<GoogleTextSearchResponse>(
      "https://places.googleapis.com/v1/places:searchText",
      {
        textQuery: query,
        maxResultCount: 3
      },
      {
        timeout: 8000,
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY,
          "X-Goog-FieldMask": fieldMask
        },
        validateStatus: (status) => status < 500
      }
    );

    if (response.status >= 400) {
      return {
        state: "unavailable",
        provider: "google_places",
        query,
        places: [],
        error: "Google Places rejected the business lookup request."
      };
    }

    const places = response.data.places?.map(mapPlace).filter((place): place is GoogleMapsPlace => Boolean(place)) ?? [];

    return {
      state: places.length > 0 ? "found" : "not_found",
      provider: "google_places",
      query,
      places
    };
  } catch (error) {
    return {
      state: "unavailable",
      provider: "google_places",
      query,
      places: [],
      error: error instanceof Error ? error.message : "Google Places service unavailable."
    };
  }
}
