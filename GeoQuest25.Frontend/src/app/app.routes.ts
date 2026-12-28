import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', children: [] },
  { path: 'projekt', loadComponent: async () => (await import('./project/project-page.component')).ProjectPageComponent },
  { path: '**', redirectTo: '' },
];
