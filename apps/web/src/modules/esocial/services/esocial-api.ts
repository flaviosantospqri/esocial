import {
  CompanyOption,
  DashboardResponse,
  EventDetail,
  EventResponsePayload,
  EventXmlResponse,
  GroupedCompanyRow,
  PaginatedEventsResponse,
} from '../types/esocial';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Falha ao consultar a API do eSocial.');
  }

  return response.json() as Promise<T>;
}

export const esocialApi = {
  getCompanies: () => request<CompanyOption[]>('/esocial/companies'),
  getDashboard: (query: string) => request<DashboardResponse>(`/esocial/dashboard${query}`),
  getGroupedByCompany: (query: string) =>
    request<GroupedCompanyRow[]>(`/esocial/events/grouped-by-company${query}`),
  getEvents: (query: string) => request<PaginatedEventsResponse>(`/esocial/events${query}`),
  getEventById: (id: string) => request<EventDetail>(`/esocial/events/${id}`),
  getXml: (id: string) => request<EventXmlResponse>(`/esocial/events/${id}/xml`),
  getResponse: (id: string) => request<EventResponsePayload>(`/esocial/events/${id}/response`),
  rectifyEvent: (id: string, payload: Record<string, unknown>) =>
    request<EventDetail>(`/esocial/events/${id}/rectify`, {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }),
  deleteEvent: (id: string) =>
    request<EventDetail>(`/esocial/events/${id}/delete`, {
      method: 'POST',
    }),
  retryEvent: (id: string) =>
    request<EventDetail>(`/esocial/events/${id}/retry`, {
      method: 'POST',
    }),
};
