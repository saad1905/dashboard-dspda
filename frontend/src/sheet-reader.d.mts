import type { Data } from './data'

interface SheetRequest {
  url: string
  method: 'GET'
  timeout: number
}
export function readPortfolio(
  client: { request: (request: SheetRequest) => Promise<{data:unknown}> },
  spreadsheetId: string
): Promise<Data>
