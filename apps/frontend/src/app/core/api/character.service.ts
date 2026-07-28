import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Character, PaginatedResponse, PAGE_SIZE } from '../../shared/models';
import { CHARACTERS_API_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class CharacterService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(CHARACTERS_API_URL);

  search(query: string, offset = 0, limit = PAGE_SIZE) {
    const params = new HttpParams()
      .set('q', query)
      .set('offset', offset.toString())
      .set('limit', limit.toString());
    return this.http.get<PaginatedResponse<Character>>(
      `${this.baseUrl}/search`,
      { params },
    );
  }
}
