import { toast } from 'sonner';
import { api } from './api.js';

/**
 * Files come from authenticated endpoints, so they are fetched as blobs. The tab is opened first
 * (synchronously, inside the click) so pop-up blockers allow it, then pointed at the file.
 */
export async function openFile(path) {
  const tab = window.open('', '_blank');
  try {
    const url = await api.blobUrl(`${path}${path.includes('?') ? '&' : '?'}inline=true`);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    toast.error(err.message ?? 'Couldn’t open the file');
  }
}

export async function downloadFile(path, filename) {
  try {
    const url = await api.blobUrl(path);
    const a = Object.assign(document.createElement('a'), { href: url, download: filename ?? '' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch (err) {
    toast.error(err.message ?? 'Couldn’t download the file');
  }
}
