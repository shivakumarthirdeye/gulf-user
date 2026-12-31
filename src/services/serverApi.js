import { API_BASE_URL } from "@/config/env";

const DEFAULT_REVALIDATE_SECONDS = 60;

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );

const createUrl = (path, params = {}) => {
  const url = new URL(
    path.startsWith("http") ? path : `${API_BASE_URL}${path}`,
  );

  Object.entries(cleanParams(params)).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  return url;
};

export const getPublicServerData = async (
  path,
  {
    params = {},
    revalidate = DEFAULT_REVALIDATE_SECONDS,
    tags = [],
    cache,
  } = {},
) => {
  const fetchOptions = cache
    ? { cache }
    : {
        next: {
          revalidate,
          ...(tags.length ? { tags } : {}),
        },
      };

  const response = await fetch(createUrl(path, params), fetchOptions);

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  return payload?.data ?? null;
};
