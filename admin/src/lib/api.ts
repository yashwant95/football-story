export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ||
  'https://footballstorybackend.fanya.tech';

export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers || {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `API request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getStories: () => request<{ stories: import('./types').Story[] }>('/api/stories'),
  getStory: (id: string) =>
    request<{
      story: import('./types').Story;
      chapters: import('./types').Chapter[];
      characters: import('./types').Character[];
      backgrounds: import('./types').BackgroundAsset[];
    }>(`/api/stories/${id}`),
  createStory: (payload: Partial<import('./types').Story>) =>
    request<{ story: import('./types').Story }>('/api/stories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStory: (id: string, payload: Partial<import('./types').Story>) =>
    request<{ story: import('./types').Story }>(`/api/stories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteStory: (id: string) =>
    request<{ ok: boolean }>(`/api/stories/${id}`, { method: 'DELETE' }),
  reseedStories: (force = false) =>
    request<{ ok: boolean; skipped?: boolean; storiesCreated?: number }>('/api/stories/reseed', {
      method: 'POST',
      body: JSON.stringify({ force }),
    }),

  createCharacter: (payload: Partial<import('./types').Character>) =>
    request<{ character: import('./types').Character }>('/api/characters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCharacter: (id: string, payload: Partial<import('./types').Character>) =>
    request<{ character: import('./types').Character }>(`/api/characters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCharacter: (id: string) =>
    request<{ ok: boolean }>(`/api/characters/${id}`, { method: 'DELETE' }),

  createBackground: (payload: Partial<import('./types').BackgroundAsset>) =>
    request<{ background: import('./types').BackgroundAsset }>('/api/backgrounds', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteBackground: (id: string) =>
    request<{ ok: boolean }>(`/api/backgrounds/${id}`, { method: 'DELETE' }),

  createChapter: (storyId: string, payload: Partial<import('./types').Chapter>) =>
    request<{ chapter: import('./types').Chapter }>(`/api/stories/${storyId}/chapters`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateChapter: (id: string, payload: Partial<import('./types').Chapter>) =>
    request<{ chapter: import('./types').Chapter }>(`/api/chapters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteChapter: (id: string) =>
    request<{ ok: boolean }>(`/api/chapters/${id}`, { method: 'DELETE' }),

  getChapterPlay: (chapterId: string) =>
    request<{
      story: import('./types').Story;
      chapter: import('./types').Chapter;
      nodes: import('./types').SceneNode[];
      characters: import('./types').Character[];
      backgrounds: import('./types').BackgroundAsset[];
    }>(`/api/chapters/${chapterId}/play`),

  createNode: (chapterId: string, payload: Partial<import('./types').SceneNode>) =>
    request<{ node: import('./types').SceneNode }>(`/api/chapters/${chapterId}/nodes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNode: (nodeId: string, payload: Partial<import('./types').SceneNode>) =>
    request<{ node: import('./types').SceneNode }>(`/api/nodes/${nodeId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteNode: (nodeId: string) =>
    request<{ ok: boolean }>(`/api/nodes/${nodeId}`, { method: 'DELETE' }),
  bulkUpdateNodes: (
    chapterId: string,
    payload: { nodes: Partial<import('./types').SceneNode>[]; startNodeKey?: string }
  ) =>
    request<{ nodes: import('./types').SceneNode[]; chapter: import('./types').Chapter }>(
      `/api/chapters/${chapterId}/nodes/bulk`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  getMedia: () => request<{ files: import('./types').MediaFile[] }>('/api/uploads'),
  uploadFile: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string; filename: string }>('/api/uploads', {
      method: 'POST',
      body: form,
    });
  },
};
