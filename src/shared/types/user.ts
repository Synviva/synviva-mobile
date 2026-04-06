export interface Mitarbeiter {
  id: string;
  name: string;
  email: string;
  rolle: 'admin' | 'pflegefachkraft' | 'pflegehelfer';
  kuerzel: string;
  pin: string;
  telefon?: string;
  qualifikationen?: string[];
}

export interface CurrentUser extends Mitarbeiter {
  loggedIn: boolean;
}

export interface Rolle {
  label: string;
  farbe: string;
  bereiche: string[];
}
