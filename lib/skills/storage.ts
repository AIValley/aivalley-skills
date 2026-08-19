import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const BUCKET = process.env.STORAGE_BUCKET ?? "skill-files";

let client: SupabaseClient | null = null;

function getAdminClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase 未配置：缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export interface StorageBackend {
  put(path: string, data: Uint8Array, contentType?: string): Promise<void>;
  getSignedUrl(path: string, expiresIn?: number): Promise<string>;
  download(path: string): Promise<Uint8Array>;
  remove(path: string): Promise<void>;
}

export const storage: StorageBackend = {
  async put(path, data, contentType) {
    const { error } = await getAdminClient()
      .storage.from(BUCKET)
      .upload(path, data, { contentType, upsert: true });
    if (error) throw new Error(`Storage 上传失败 (${path}): ${error.message}`);
  },
  async getSignedUrl(path, expiresIn = 300) {
    const { data, error } = await getAdminClient()
      .storage.from(BUCKET)
      .createSignedUrl(path, expiresIn);
    if (error || !data) throw new Error(`Storage 签名失败 (${path}): ${error?.message}`);
    return data.signedUrl;
  },
  async download(path) {
    const { data, error } = await getAdminClient().storage.from(BUCKET).download(path);
    if (error || !data) throw new Error(`Storage 下载失败 (${path}): ${error?.message}`);
    return new Uint8Array(await data.arrayBuffer());
  },
  async remove(path) {
    const { error } = await getAdminClient().storage.from(BUCKET).remove([path]);
    if (error) throw new Error(`Storage 删除失败 (${path}): ${error.message}`);
  },
};

export function buildStorageKey(owner: string, name: string, version: string, filePath: string): string {
  return `skills/${owner}/${name}/${version}/${filePath}`;
}
