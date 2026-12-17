import { apiClient } from '../../api/apiClient';

interface FileLinkResponse {
  data: { url: string | null; fileName: string };
}

/** A URL a frame can load, and the call that frees it when the viewer closes. */
export interface DocumentSource {
  url: string;
  release: () => void;
}

/** How long a saved file's object URL lives: long enough for the browser to start the download. */
const SAVE_URL_LIFETIME_MS = 10_000;

function clickLink(href: string, download?: string): void {
  const a = document.createElement('a');
  a.href = href;
  if (download) a.download = download;
  document.body.append(a);
  a.click();
  a.remove();
}

/**
 * The URL to show a stored file (PDF or image) in a frame. The API checks ownership and answers with a short-lived SAS URL.
 * With local storage there is no URL, so the bytes are fetched with the bearer token and shown from an object URL.
 */
export async function documentViewUrl(documentId: string): Promise<DocumentSource> {
  const link = (await apiClient.get<FileLinkResponse>(`/portal/documents/${documentId}/file-link`)).data.data;
  if (link.url) return { url: link.url, release: () => undefined };
  const res = await apiClient.get<Blob>(`/portal/documents/${documentId}/file`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  return { url, release: () => URL.revokeObjectURL(url) };
}

/** Saves a stored file. The SAS URL is asked for as an attachment, so the browser downloads it instead of showing it. */
export async function downloadDocument(documentId: string, fileName: string): Promise<void> {
  const link = (await apiClient.get<FileLinkResponse>(`/portal/documents/${documentId}/file-link?download=true`)).data.data;
  if (link.url) {
    clickLink(link.url, fileName);
    return;
  }
  const res = await apiClient.get<Blob>(`/portal/documents/${documentId}/file`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  clickLink(url, fileName);
  setTimeout(() => URL.revokeObjectURL(url), SAVE_URL_LIFETIME_MS);
}
