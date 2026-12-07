// Reportes CSV generados por la funcion serverless (AWS Lambda).
export const useReports = () => {
  const { request } = useApi()

  const generate = async () => (await request<any>('/reports', { method: 'POST' })).data
  const list = (query: Record<string, any> = {}) => request<any>('/reports', { query })
  const downloadUrl = async (id: string) => (await request<any>(`/reports/${id}/download`)).data.url as string

  return { generate, list, downloadUrl }
}
