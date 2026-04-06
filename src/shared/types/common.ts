export interface Nachricht {
  id: string;
  von: string;
  text: string;
  zeit: string;
  ungelesen: boolean;
  typ: 'team' | 'warnung' | 'arzt' | 'system';
}

export interface KiRisiko {
  trigger: string;
  titel: string;
  massnahmen: string[];
  protokoll: string;
}

export interface KiMessage {
  rolle: 'user' | 'ki';
  text: string;
}

export interface Dienstplan {
  id: string;
  mitarbeiter_email: string;
  datum: string;
  schicht: string;
  tour?: string;
  status?: string;
}

export interface PushSettings {
  nachrichten: boolean;
  vitalwerte: boolean;
  medikamente: boolean;
  dienstplan: boolean;
}
