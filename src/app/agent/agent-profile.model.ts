export interface AgentListing {
  id: string;
  title: string;
  details: string;
  price: string;
}

export interface AgentProfile {
  ownerKey: string;
  ownerEmail?: string;
  slug: string;
  displayName: string;
  role: string;
  zone: string;
  specialty: string;
  bio: string;
  phone: string;
  photoUrl: string;
  coverUrl: string;
  listings: AgentListing[];
  updatedAt: string;
}

export function emptyAgentProfile(ownerKey: string, seedName = '', ownerEmail = ''): AgentProfile {
  const base = (seedName || 'mi-perfil')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'mi-perfil';

  return {
    ownerKey,
    ownerEmail,
    slug: base,
    displayName: seedName || '',
    role: 'Agente inmobiliario',
    zone: '',
    specialty: 'Residencial',
    bio: '',
    phone: '',
    photoUrl: '',
    coverUrl: '',
    listings: [],
    updatedAt: new Date().toISOString()
  };
}
