import { Route } from '@angular/router';
import { SearchPageComponent } from './features/search/components/search-page/search-page.component';

export const appRoutes: Route[] = [
  { path: '', component: SearchPageComponent },
  { path: '**', redirectTo: '' },
];
