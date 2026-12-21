import type { Notizy } from '../core/notizy';
import type { Response } from '../types/http';

export interface Tag {
  tag: string;
  /** Contacts that have it. */
  contacts: number;
}

export type TagChangeResponse = Response<{ tag: string; contacts: number }>;

const path = (tag: string) => `/v1/tags/${encodeURIComponent(tag)}`;

/** Tags live on contacts: add one with `contacts.updateTags`. */
export class Tags {
  constructor(private readonly notizy: Notizy) {}

  /** Every tag in use, A to Z. */
  async list(): Promise<Response<{ data: Tag[] }>> {
    return this.notizy.get<{ data: Tag[] }>('/v1/tags');
  }

  /** On every contact; renaming to an existing tag merges the two. */
  async rename(tag: string, name: string): Promise<TagChangeResponse> {
    return this.notizy.patch<{ tag: string; contacts: number }>(path(tag), {
      name,
    });
  }

  /** Removes the tag from every contact; the contacts stay. */
  async remove(tag: string): Promise<TagChangeResponse> {
    return this.notizy.delete<{ tag: string; contacts: number }>(path(tag));
  }
}
