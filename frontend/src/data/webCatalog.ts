export type WebLabLevel = "Apprentice" | "Practitioner" | "Expert";

export type WebLab = {
  id: string;
  title: string;
  level: WebLabLevel;
  url: string;
  lessonUrl: string;
  contentKind: "writeup" | "brief";
};

export type WebTopic = {
  id: string;
  name: string;
  labs: WebLab[];
};

export type WebCoreTopic = {
  id: string;
  name: string;
  section: "Server-side" | "Client-side" | "Advanced";
  description: string;
  sourceUrl: string;
  lessonUrl: string;
};

export type BscpStage = {
  id: string;
  title: string;
  stage: string;
  summary: string;
  repoUrl: string;
  topicIds: string[];
};

export type WebSource = { label: string; url: string };

export type WebCatalogData = {
  coreTopics: WebCoreTopic[];
  topics: WebTopic[];
  stages: BscpStage[];
  sources: WebSource[];
};

let cachedCatalog: WebCatalogData | null = null;

export type WebCatalogMeta = {
  coreTopics: number;
  topics: number;
  labs: number;
};

let cachedMeta: WebCatalogMeta | null = null;

export async function loadWebCatalogMeta(): Promise<WebCatalogMeta> {
  if (cachedMeta) return cachedMeta;
  const response = await fetch("/writeups/portswigger/meta.json");
  if (!response.ok) throw new Error(`Failed to load Web catalog summary (${response.status})`);
  cachedMeta = (await response.json()) as WebCatalogMeta;
  return cachedMeta;
}

export async function loadWebCatalog(): Promise<WebCatalogData> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/writeups/portswigger/catalog.json");
  if (!response.ok) throw new Error(`Failed to load Web catalog (${response.status})`);
  cachedCatalog = (await response.json()) as WebCatalogData;
  return cachedCatalog;
}
