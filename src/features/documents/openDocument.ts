import { apiClient } from '../../api/apiClient';

interface FileLinkResponse {
  data: { url: string | null; fileName: string };
}

function clickLink(href: string, download?: string): void {
  const a = document.createElement('a');
  a.href = href;
  if (download) a.download = download;
  a.click();
}

/**
 * Opens a stored file. `id` may be a function (create the file first, then open it). The API checks ownership and answers with a short-lived SAS URL, opened in a new tab. With local
 * storage there is no URL, so the bytes are fetched with the bearer token and saved.
 */
export async function openDocument(id: string | (() => Promise<string>), fileName: string): Promise<void> {
  // Opened inside the click, before any await, so the browser does not block it.
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  try {
    const documentId = typeof id === 'string' ? id : await id();
    const link = (await apiClient.get<FileLinkResponse>(`/portal/documents/${documentId}/file-link`)).data.data;
    if (link.url) {
      if (tab) tab.location.href = link.url;
      else clickLink(link.url);
      return;
    }
    tab?.close();
    const res = await apiClient.get<Blob>(`/portal/documents/${documentId}/file`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    clickLink(url, fileName);
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
