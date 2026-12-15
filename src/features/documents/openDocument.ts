import { apiClient } from '../../api/apiClient';

/** Open a file through the API client so the bearer token is sent (a plain link would not carry it). */
export async function openDocument(id: string, fileName: string): Promise<void> {
  const res = await apiClient.get<Blob>(`/portal/documents/${id}/file`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
